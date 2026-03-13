import { create } from 'zustand';

export const usePromptStore = create((set) => ({
  // AI Raw Data
  prompt: '',
  enhancedPrompt: null,
  skeleton: null,
  code: null,

  // Global UI / pipeline state
  error: null,
  buildSteps: [], // Structure: { id, status, text, files: [{path, status}], commands: [{content, status}] }
  shellCommands: [], // Queue for shell commands to execute
  rightPanel: 'code', // 'code' | 'preview'

  // Terminal State
  terminals: [{ id: 'shell', name: 'Shell', history: [] }],
  activeTerminalId: 'shell',

  // Processed File System
  files: {}, // Structure: { "app/page.tsx": "..." }
  activeFile: null, // Currently selected path in editor
  aiNarrative: "", // The conversational text from the AI

  // Basic Setters
  setPrompt: (prompt) => set({ prompt }),
  setEnhancedPrompt: (enhancedPrompt) => set({ enhancedPrompt }),
  setSkeleton: (skeleton) => set({ skeleton }),
  setCode: (code) => set({ code }),
  setError: (error) => set({ error }),
  setActivePanel: (panel) => set({ rightPanel: panel }),

  addTerminal: (id, name) => set((state) => {
    if (state.terminals.find(t => t.id === id)) return state;
    return { terminals: [...state.terminals, { id, name, history: [] }] };
  }),
  setActiveTerminal: (id) => set({ activeTerminalId: id }),
  appendTerminalHistory: (id, text) => set((state) => ({
    terminals: state.terminals.map(t => t.id === id ? { ...t, history: [...t.history, text] } : t)
  })),
  setBuildSteps: (updater) =>
    set((state) => ({
      buildSteps:
        typeof updater === 'function' ? updater(state.buildSteps) : updater,
    })),

  addShellCommand: (command) => set((state) => ({ shellCommands: [...state.shellCommands, command] })),
  clearShellCommands: () => set({ shellCommands: [] }),

  setStepFileStatus: (stepId, filePath, status) => set((state) => ({
    buildSteps: state.buildSteps.map(step => {
      if (step.id !== stepId) return step;
      return {
        ...step,
        files: step.files.map(f => f.path === filePath ? { ...f, status } : f)
      };
    })
  })),

  setStepCommandStatus: (stepId, commandContent, status) => set((state) => ({
    buildSteps: state.buildSteps.map(step => {
      if (step.id !== stepId) return step;
      return {
        ...step,
        commands: step.commands.map(c => c.content === commandContent ? { ...c, status } : c)
      };
    })
  })),

  // File System Actions
  setActiveFile: (path) => set({ activeFile: path }),
  setAiNarrative: (updater) =>
    set((state) => ({
      aiNarrative:
        typeof updater === 'function' ? updater(state.aiNarrative) : updater,
    })),

  // Update a single file's content
  updateFile: (path, content) => set((state) => ({
    files: {
      ...state.files,
      [path]: content
    }
  })),

  // Clear everything for a new build
  resetBuilder: () => set({
    skeleton: null,
    code: null,
    files: {},
    activeFile: null,
    aiNarrative: "",
    error: null,
    buildSteps: [],
    shellCommands: [],
    rightPanel: 'code',
    terminals: [{ id: 'shell', name: 'Shell', history: [] }],
    activeTerminalId: 'shell',
  }),
}));