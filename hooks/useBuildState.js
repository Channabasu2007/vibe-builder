'use client';

import { useMemo } from 'react';

/**
 * Extracts engineer narrative from the code stream.
 * Text that appears OUTSIDE <vibeaction> blocks is the AI's commentary.
 */
export function useLiveComment(codeStream, stage) {
  return useMemo(() => {
    if (!codeStream) return '';

    if (stage === 3) {
      const lines = codeStream.split('\n');
      return lines.slice(-5).join('\n');
    }

    let stripped = codeStream;

    stripped = stripped.replace(/<vibeaction[^>]*>[\s\S]*?<\/vibeaction>/g, '');

    const lastOpenTag = stripped.lastIndexOf('<vibeaction');
    if (lastOpenTag !== -1) {
      stripped = stripped.slice(0, lastOpenTag);
    }

    stripped = stripped
      .replace(/<vibestep[^>]*>[\s\S]*?<\/vibestep>/g, '')
      .replace(/<vibestep[^>]*>/g, '') 
      .replace(/<\/vibestep>/g, '')
      .replace(/<vibeartefact[^>]*>/g, '')
      .replace(/<\/vibeartefact>/g, '')
      .replace(/```[\s\S]*?```/g, '') 
      .replace(/```[a-z]*/g, '')      
      .trim();

    if (!stripped) return '';

    const lines = stripped
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 2);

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