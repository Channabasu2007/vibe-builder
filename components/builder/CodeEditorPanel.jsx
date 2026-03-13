'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, Code2, Copy, Check, ChevronRight, RefreshCw, CheckCircle2 } from 'lucide-react';
import MonacoEditor from '@monaco-editor/react';
import { usePromptStore } from '@/lib/store';

export default function CodeEditorPanel({
  activeFile,
  files = {},
  isStreaming = false,
  showTerminal,
  isHtml,
  onToggleTerminal
}) {
  const [copied, setCopied] = useState(false);
  const updateFile = usePromptStore((state) => state.updateFile);

  const fileExt = activeFile?.split('.').pop() || 'js';
  const getLanguage = (ext) => {
    switch (ext) {
      case 'js':
      case 'jsx':
        return 'javascript';
      case 'ts':
      case 'tsx':
        return 'typescript';
      case 'json':
        return 'json';
      case 'css':
        return 'css';
      case 'md':
        return 'markdown';
      case 'html':
        return 'html';
      default:
        return 'javascript';
    }
  };
  const language = getLanguage(fileExt);

  const handleCopy = () => {
    if (!activeFile || !files[activeFile]) return;
    navigator.clipboard.writeText(files[activeFile]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
const handleChange = useCallback((value) => {
  if (!activeFile) return;
  updateFile(activeFile, value ?? '');
}, [activeFile, updateFile]);

  if (!files || Object.keys(files).length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-zinc-500 bg-[#0a0a0c]">
        <span className="text-[11px] text-zinc-600 font-mono">No files available</span>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#0a0a0c]">
      {/* Header */}
      <div className="h-10 flex items-center justify-between px-3 border-b border-white/[0.04] shrink-0">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="flex items-center gap-1.5 text-zinc-400 min-w-0">
            {activeFile?.split('/').map((part, i, arr) => (
              <div key={i} className="flex items-center gap-1.5 min-w-0">
                {i > 0 && <ChevronRight size={12} className="text-zinc-600 shrink-0" />}
                <span className={`text-[11px] font-mono truncate ${i === arr.length - 1 ? 'text-zinc-200' : ''
                  }`}>
                  {part}
                </span>
              </div>
            ))}
          </div>

          <AnimatePresence>
            {isStreaming && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-violet-500/10 border border-violet-500/20 shrink-0"
              >
                <div className="flex gap-0.5">
                  {[0, 1, 2].map(i => (
                    <motion.div
                      key={i}
                      animate={{ height: [4, 8, 4] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                      className="w-1 bg-violet-400 rounded-full"
                    />
                  ))}
                </div>
                <span className="text-[9px] font-medium text-violet-300 tracking-wide uppercase">Writing</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-2">
          {activeFile && (
            <button
              onClick={handleCopy}
              className="px-2 py-1 rounded border border-white/[0.06] text-[10px] font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] transition-all flex items-center gap-1.5"
            >
              {copied ? <CheckCircle2 size={11} className="text-emerald-400" /> : <Copy size={11} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          )}

          {/* FIX #13: Hide Terminal button if HTML project */}
          {!isHtml && (
            <button
              onClick={onToggleTerminal}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded border transition-all overflow-auto ${showTerminal
                ? 'bg-violet-500/10 border-violet-500/20 text-violet-300'
                : 'border-white/[0.06] text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
                }`}
            >
              <Terminal size={12} />
              <span className="text-[10px] font-medium">Terminal</span>
            </button>
          )}
        </div>
      </div>

      {/* Editor */}
      <div className="flex-1 relative bg-[#0a0a0c]">
        {activeFile ? (
          <MonacoEditor
            height="100%"
            language={language}
            theme="vs-dark"
            value={files[activeFile] || ''}
            onChange={handleChange}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: '"Geist Mono", "Fira Code", monospace',
              lineHeight: 1.6,
              padding: { top: 16, bottom: 16 },
              scrollBeyondLastLine: false,
              smoothScrolling: true,
              cursorBlinking: "smooth",
              cursorSmoothCaretAnimation: "on",
              formatOnPaste: true,
              wordWrap: 'on',
              renderLineHighlight: "all",
              scrollbar: {
                verticalScrollbarSize: 8,
                horizontalScrollbarSize: 8,
              }
            }}
            loading={
              <div className="flex items-center justify-center h-full text-zinc-600 font-mono text-xs gap-2">
                <RefreshCw className="animate-spin" size={14} />
                Loading editor...
              </div>
            }
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-zinc-500 font-mono text-xs">
            Select a file to view code
          </div>
        )}
      </div>
    </div>
  );
}