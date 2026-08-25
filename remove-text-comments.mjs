import fs from 'fs';
import glob from 'glob';
import * as babelParser from '@babel/parser';

const directories = ['app', 'components', 'lib', 'hooks', 'prompts', 'functions'];

let allFiles = [];
directories.forEach(dir => {
    const files = glob.sync(`${dir}/**/*.{js,jsx,ts,tsx}`, {
        ignore: ['node_modules/**', '.next/**']
    });
    allFiles = allFiles.concat(files);
});

// Avoid the script editing itself if it was placed there
allFiles = allFiles.filter(f => !f.includes('remove-text-comments'));

const isCodeComment = (text) => {
    // basic heuristics to check if a comment is actually commented-out code
    const codeIndicators = [
        /^\s*(var|let|const|function|class|import|export)\b/,
        /=>/,
        /;\s*$/,
        /[\[\]\{\}]/, // contains brackets
        /===|!==|==|!=/,
        /\b(if|else|for|while|switch|return|await|async)\b\s*\(/,
        /<[A-Z][a-zA-Z0-9]*\s*\/?/, // React components like <Div, <App />
        /console\.(log|error|warn)/,
        /\b(React|useState|useEffect)\b/
    ];
    return codeIndicators.some(regex => regex.test(text));
};

let totalRemoved = 0;

allFiles.forEach(file => {
    let code = fs.readFileSync(file, 'utf-8');
    let ast;
    try {
        ast = babelParser.parse(code, {
            sourceType: 'module',
            plugins: ['jsx', 'typescript']
        });
    } catch (e) {
        console.error(`Error parsing ${file}:`, e.message);
        return;
    }

    const commentsToRemove = ast.comments.filter(comment => {
        // We only care about single line comments (//)
        if (comment.type !== 'CommentLine') return false;

        // Ignore eslint directives and TS directives
        if (comment.value.trim().startsWith('eslint-disable') || comment.value.trim().startsWith('@ts-')) return false;

        // Ignore if it looks like code
        return !isCodeComment(comment.value);
    });

    if (commentsToRemove.length === 0) return;

    // Sort by start index descending so deletions don't mess up offsets
    commentsToRemove.sort((a, b) => b.start - a.start);

    let newCode = code;
    let removedCount = 0;

    commentsToRemove.forEach(comment => {
        let startIdx = comment.start;
        let endIdx = comment.end;

        let prevNewLine = newCode.lastIndexOf('\n', startIdx - 1);
        let beforeComment = newCode.slice(prevNewLine + 1, startIdx);

        let nextNewLine = newCode.indexOf('\n', endIdx);
        if (nextNewLine === -1) nextNewLine = newCode.length;

        // Check if line before comment is only whitespace
        if (/^\s*$/.test(beforeComment)) {
            startIdx = prevNewLine === -1 ? 0 : prevNewLine + 1;
            endIdx = nextNewLine + 1; // remove the newline as well to not leave blank lines
        }

        newCode = newCode.slice(0, startIdx) + newCode.slice(endIdx);
        removedCount++;
    });

    if (removedCount > 0) {
        fs.writeFileSync(file, newCode, 'utf-8');
        console.log(`Removed ${removedCount} text comments from ${file}`);
        totalRemoved += removedCount;
    }
});

console.log(`\nComment removal complete. Total text comments removed: ${totalRemoved}`);
