'use client';

import { usePromptStore } from '@/lib/store';
import { codeWriter } from '@/functions/code-writer';

export const skeletonMaker = async (enriched, foundation) => {
  const { setSkeleton, setBuildSteps, setError, setAiNarrative, updateFile } =
    usePromptStore.getState();

  setAiNarrative((prev) =>
    prev ? `${prev}\n\nBuilding the skeleton...` : 'Building the skeleton...'
  );
  setError(null);
  setSkeleton('');
  setBuildSteps([]);

  try {
    const res = await fetch('/api/skeleton-maker', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enhancedPrompt: enriched, foundation }),
    });

    if (!res.body) throw new Error('Stream failed');

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let accumulated = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      accumulated += chunk;
      setSkeleton(accumulated);

      const stepRegex = /<vibestep id="([^"]+)" status="([^"]+)">([^<]+)<\/vibestep>/g;
      const steps = [];
      let match;
      while ((match = stepRegex.exec(accumulated)) !== null) {
        steps.push({
          id: match[1],
          status: match[2],
          text: match[3],
          files: [],
          commands: []
        });
      }

      // Now map actions to steps
      const actionTagRegex = /<vibeaction\s+([^>]+)>([\s\S]*?)(?:<\/vibeaction>|$)/g;
      let actionMatch;
      while ((actionMatch = actionTagRegex.exec(accumulated)) !== null) {
        const attributesStr = actionMatch[1];
        const content = actionMatch[2];

        // Safely extract attributes regardless of order
        const stepIdMatch = attributesStr.match(/stepId="([^"]+)"/);
        const typeMatch = attributesStr.match(/type="([^"]+)"/);

        if (!stepIdMatch || !typeMatch) continue;

        const stepId = stepIdMatch[1];
        const type = typeMatch[1];

        // Find the step
        const step = steps.find(s => s.id === stepId);
        if (step) {
          if (type === 'file') {
            // Extract filePath if it exists
            const fileMatch = attributesStr.match(/filePath="([^"]+)"/);
            if (fileMatch) {
              const filePath = fileMatch[1];
              if (!step.files.find(f => f.path === filePath)) {
                step.files.push({ path: filePath, status: 'pending' });
              }
            }
          } else if (type === 'shell') {
            const commandContent = content.trim();
            if (commandContent && !step.commands.find(c => c.content === commandContent)) {
              step.commands.push({ content: commandContent, status: 'pending' });
            }
          }
        }
      }
      setBuildSteps(steps);
    }

    // Build initial empty file tree for explorer from skeleton manifest
    const fileActionRegex =
      /<vibeaction[^>]*type="file"[^>]*filePath="([^"]+)"[^>]*>/g;
    let fileMatch;
    while ((fileMatch = fileActionRegex.exec(accumulated)) !== null) {
      const filePath = fileMatch[1];
      updateFile(filePath, ''); // empty file; code-writer will fill later
    }

    // After skeleton is fully built, trigger code creation (Stage 3)
    await codeWriter(enriched, accumulated);
  } catch (err) {
    setError(`Skeleton Error: ${String(err)}`);
  }
};