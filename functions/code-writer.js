'use client';

import { usePromptStore } from '@/lib/store';

export const codeWriter = async (blueprint, skeletonXml) => {
  const {
    setCode,
    setBuildSteps,
    setError,
    setAiNarrative,
    updateFile,
    setActiveFile,
    setStepFileStatus,
    setStepCommandStatus,
    addShellCommand,
  } = usePromptStore.getState();

  // Accumulate narrative, don't just reset it if we want history
  setAiNarrative((prev) =>
    prev ? `${prev}\n\nImplementing the code...` : 'Implementing the code...'
  );
  setError(null);
  setCode('');

  try {
    const res = await fetch('/api/code-writer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enhancedPrompt: blueprint, skeleton: skeletonXml }),
    });

    if (!res.body) throw new Error('Stream failed');

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let accumulated = '';
    const dispatchedCommands = new Set();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      accumulated += chunk;

      // 1. Update the raw code stream
      setCode(accumulated);

      // 2. EXTRACTION & STATUS TRACKING
      const actionTagRegex = /<vibeaction\s+([^>]+)>([\s\S]*?)(?:<\/vibeaction>|$)/g;

      let match;
      while ((match = actionTagRegex.exec(accumulated)) !== null) {
        const attributesStr = match[1];
        const rawContent = match[2];
        const content = rawContent.trim();
        const isComplete = match[0].endsWith('</vibeaction>');

        const stepIdMatch = attributesStr.match(/stepId="([^"]+)"/);
        const typeMatch = attributesStr.match(/type="([^"]+)"/);

        if (!stepIdMatch || !typeMatch) continue;

        const stepId = stepIdMatch[1];
        const type = typeMatch[1];

        // Set parent step to working if we are hitting an action for it
        setBuildSteps((prevSteps) =>
          prevSteps.map((s) =>
            s.id === stepId && s.status !== 'completed' ? { ...s, status: 'working' } : s
          )
        );

        if (type === 'file') {
          const fileMatch = attributesStr.match(/filePath="([^"]+)"/);
          if (fileMatch) {
            const filePath = fileMatch[1];
            updateFile(filePath, content);
            setActiveFile(filePath);
            setStepFileStatus(stepId, filePath, isComplete ? 'completed' : 'working');
          }
        } else if (type === 'shell') {
          if (content) {
            setStepCommandStatus(stepId, content, isComplete ? 'completed' : 'working');

            if (isComplete && !dispatchedCommands.has(content)) {
              dispatchedCommands.add(content);
              addShellCommand(content);
            }
          }
        }
      }

      // Check if all actions in a step are completed to mark the step as completed
      setBuildSteps((prevSteps) =>
        prevSteps.map((step) => {
          if (step.status === 'completed') return step;
          const allFilesDone = step.files.every((f) => f.status === 'completed');
          const allCommandsDone = step.commands.every((c) => c.status === 'completed');
          if (step.files.length > 0 || step.commands.length > 0) {
            if (allFilesDone && allCommandsDone) {
              return { ...step, status: 'completed' };
            }
          }
          return step;
        })
      );
    }
  } catch (err) {
    console.error('codeWriter error:', err);
    setError(`Engineer Error: ${String(err)}`);
  }
};