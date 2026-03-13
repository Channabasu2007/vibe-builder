'use client';

import { useMemo } from 'react';

/**
 * Extracts engineer narrative from the code stream.
 * Text that appears OUTSIDE <vibeaction> blocks is the AI's commentary.
 */
export function useLiveComment(codeStream, stage) {
  return useMemo(() => {
    if (!codeStream) return '';

    // If we are actively streaming code (stage 3), SHOW THE CODE instead of hiding it!
    if (stage === 3) {
      const lines = codeStream.split('\n');
      // Return the last 5 lines formatted as a snippet
      return lines.slice(-5).join('\n');
    }

    // Otherwise, Strategy: Remove any content within <vibeaction> tags, including partial ones at the end.
    let stripped = codeStream;

    // 1. Remove all fully closed vibeaction blocks
    stripped = stripped.replace(/<vibeaction[^>]*>[\s\S]*?<\/vibeaction>/g, '');

    // 2. Remove the currently open vibeaction block (from the last <vibeaction tag to the end)
    const lastOpenTag = stripped.lastIndexOf('<vibeaction');
    if (lastOpenTag !== -1) {
      stripped = stripped.slice(0, lastOpenTag);
    }

    // 3. Clean up other XML-like tags and markdown fences
    stripped = stripped
      .replace(/<vibestep[^>]*>[\s\S]*?<\/vibestep>/g, '')
      .replace(/<vibestep[^>]*>/g, '') // remove open tags if no closing
      .replace(/<\/vibestep>/g, '')
      .replace(/<vibeartefact[^>]*>/g, '')
      .replace(/<\/vibeartefact>/g, '')
      .replace(/```[\s\S]*?```/g, '') // remove full code blocks
      .replace(/```[a-z]*/g, '')      // remove partial blocks
      .trim();

    if (!stripped) return '';

    // 4. Extract meaningful commentary
    const lines = stripped
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 2);

    // Return the last 3-4 lines for a "live" feel
    return lines.slice(-4).join('\n');
  }, [codeStream, stage]);
}

/**
 * Current build stage:
 * 0 = idle, 1 = enhancing, 2 = architecting, 3 = engineering
 */
export function useBuildStage(enhancedPrompt, skeleton, code) {
  if (code) return 3;
  if (skeleton) return 2;
  if (enhancedPrompt) return 1;
  return 0;
}