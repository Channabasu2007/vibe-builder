'use client';

import { usePromptStore } from '@/lib/store';

export const enhancePrompt = async () => {
  const { prompt, setEnhancedPrompt, setError, setAiNarrative } = usePromptStore.getState();

  if (!prompt) return;

  try {
    setAiNarrative('Modeling the idea...');
    setError(null);

    const res = await fetch('/api/prompt-enhancer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });

    const data = await res.json();
    setEnhancedPrompt(JSON.stringify(data, null, 2));
  } catch (err) {
    setError(`Enhancer Error: ${String(err)}`);
  }
};
