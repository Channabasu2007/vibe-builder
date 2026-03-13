'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Code2, Globe, Play, PanelLeft, Terminal as TerminalIcon, X,
} from 'lucide-react';

// Store
import { usePromptStore } from '@/lib/store';

// Pipeline
import { enhancePrompt } from '@/functions/enhance-prompt';
import { skeletonMaker } from '@/functions/skeleton-maker';

// Components
import AIActivityPanel from '@/components/builder/AIActivityPanel';
import FileExplorer from '@/components/builder/FileExplorer';
import CodeEditorPanel from '@/components/builder/CodeEditorPanel';
import PreviewPanel from '@/components/builder/PreviewPanel';

// Hooks
import { useWebContainer } from '@/hooks/useWebContainer';
import { useHtmlPreview } from '@/hooks/useHtmlPreview';
import { useLiveComment, useBuildStage } from '@/hooks/useBuildState';

/* ───────────────────────────────────────────── */
/* JSON VALIDATOR                               */
/* ───────────────────────────────────────────── */

function isValidJson(str) {
  if (!str) return false;
  try {
    JSON.parse(str);
    return true;
  } catch {
    return false;
  }
}

/* ───────────────────────────────────────────── */
/* BUILDER PAGE                                 */
/* ───────────────────────────────────────────── */

export default function BuilderPage() {
  const {
    prompt,
    enhancedPrompt,
    skeleton,
    buildSteps,
    files,
    activeFile,
    setActiveFile,
    aiNarrative,
    code,
    error,
    rightPanel,
    setActivePanel,
    terminals,
    activeTerminalId,
    setActiveTerminal,
  } = usePromptStore();

  const {
    previewUrl,
    isBooting,
    bootError,
    bootStatus,
    bootLogs,
    initXterm,
    bootContainer,
    restartDevServer,
    focusTerminal, 
    hasBooted,
    onAiComplete,
  } = useWebContainer();

  const iframeRef = useRef(null);
  const xtermDomRef = useRef(null);

  const techTag = enhancedPrompt?.techTag || '';
  const { srcdoc, isHtml } = useHtmlPreview(files, techTag);

  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);

  const aiCompletedRef = useRef(false);

  /* ───────────────────────────────────────── */
  /* STREAM DETECTION                         */
  /* ───────────────────────────────────────── */

  const [isStreaming, setIsStreaming] = useState(false);
  const lastCodeLenRef = useRef(0);
  const streamTimerRef = useRef(null);

  useEffect(() => () => {
    if (streamTimerRef.current) clearTimeout(streamTimerRef.current);
  }, []);

  useEffect(() => {
    if (!code) return;

    if (code.length > lastCodeLenRef.current) {
      lastCodeLenRef.current = code.length;
      setIsStreaming(true);

      if (streamTimerRef.current) clearTimeout(streamTimerRef.current);
      streamTimerRef.current = setTimeout(() => {
        setIsStreaming(false);
      }, 1500);
    }
  }, [code]);

  useEffect(() => {
    if (!code) {
      setIsStreaming(false);
      lastCodeLenRef.current = 0;
      aiCompletedRef.current = false;
    }
  }, [code]);

  /* ───────────────────────────────────────── */
  /* RESET STATE WHEN FILES CLEARED           */
  /* ───────────────────────────────────────── */

  useEffect(() => {
    const unsubscribe = usePromptStore.subscribe((state, prevState) => {
      const wasPopulated = Object.keys(prevState.files ?? {}).length > 0;
      const nowEmpty = Object.keys(state.files ?? {}).length === 0;

      if (wasPopulated && nowEmpty) {
        aiCompletedRef.current = false;
        lastCodeLenRef.current = 0;
        setIsStreaming(false);
        setShowTerminal(false);
      }
    });

    return unsubscribe;
  }, []);

  /* ───────────────────────────────────────── */
  /* AUTO SWITCH TO PREVIEW FOR HTML          */
  /* ───────────────────────────────────────── */

  useEffect(() => {
    if (isHtml && srcdoc) setActivePanel('preview');
  }, [isHtml, srcdoc, setActivePanel]);

  /* ───────────────────────────────────────── */
  /* AI COMPLETE SIGNAL                       */
  /* ───────────────────────────────────────── */

  useEffect(() => {
    if (
      !isStreaming &&
      !isHtml &&
      code &&
      !aiCompletedRef.current &&
      Object.keys(files || {}).length > 0
    ) {
      aiCompletedRef.current = true;
      onAiComplete();
    }
  }, [isStreaming, isHtml, code, files, onAiComplete]);

  /* ───────────────────────────────────────── */
  /* AUTO SWITCH WHEN SERVER READY            */
  /* ───────────────────────────────────────── */

  useEffect(() => {
    if (previewUrl) setActivePanel('preview');
  }, [previewUrl, setActivePanel]);

  /* ───────────────────────────────────────── */
  /* PIPELINE                                 */
  /* ───────────────────────────────────────── */

  useEffect(() => {
    if (!prompt) return;
    enhancePrompt();
  }, [prompt]);

  useEffect(() => {
    if (!enhancedPrompt) return;
    skeletonMaker(enhancedPrompt, enhancedPrompt.techTag);
  }, [enhancedPrompt]);

  /* ───────────────────────────────────────── */
  /* XTERM INIT                               */
  /* ───────────────────────────────────────── */

  useEffect(() => {
    let cleanupFn;
    if (xtermDomRef.current) {
      initXterm(xtermDomRef.current, activeTerminalId).then((cleanup) => {
        cleanupFn = cleanup;
      });
    }
    return () => { if (cleanupFn) cleanupFn(); };
  }, [initXterm, activeTerminalId]);

  useEffect(() => {
    let cleanupFn;
    if (xtermDomRef.current && showTerminal) {
      initXterm(xtermDomRef.current, activeTerminalId).then((cleanup) => {
        cleanupFn = cleanup;
      });
    }
    return () => { if (cleanupFn) cleanupFn(); };
  }, [activeTerminalId, showTerminal, initXterm]);

  /* ───────────────────────────────────────── */
  /* AUTO BOOT                                */
  /* ───────────────────────────────────────── */

  useEffect(() => {
    if (hasBooted) return;
    if (isHtml) return;
    if (!files || Object.keys(files).length === 0) return;
    if (!files['package.json']) return;
    if (!isValidJson(files['package.json'])) return;
    if (isStreaming) return;

    bootContainer(files);
  }, [files, isHtml, isStreaming, bootContainer, hasBooted]);

  /* ───────────────────────────────────────── */
  /* MANUAL BOOT                              */
  /* ───────────────────────────────────────── */

  const handleBoot = useCallback(() => {
    if (!files || Object.keys(files).length === 0) return;
    if (!files['package.json']) return;
    if (!isValidJson(files['package.json'])) return;
    bootContainer(files);
  }, [files, bootContainer]);

  /* ───────────────────────────────────────── */
  /* REFRESH — restarts server if URL gone    */
  /* ───────────────────────────────────────── */

  const handleRefresh = useCallback(() => {
    if (previewUrl && iframeRef.current) {
      iframeRef.current.src = previewUrl;
    } else if (!previewUrl && hasBooted) {
      restartDevServer();
    }
  }, [previewUrl, hasBooted, restartDevServer]);

  /* ───────────────────────────────────────── */

  const stage = useBuildStage(enhancedPrompt, skeleton, code);
  const liveComment = useLiveComment(code);

  /* ───────────────────────────────────────── */
  /* RENDER                                   */
  /* ───────────────────────────────────────── */

  return (
    <main className="h-screen w-screen bg-[#090909] flex flex-col overflow-hidden">

      {/* ── Top Bar ──────────────────────────────────────────────────────── */}
      <header className="h-10 flex items-center px-3 gap-3 border-b border-white/[0.06] bg-[#0c0c0e] shrink-0 z-10">
        <div className="flex items-center gap-2 mr-2">
          <div className="w-5 h-5 rounded-md bg-gradient-to-br from-violet-600 to-violet-800 flex items-center justify-center">
            <span className="text-[9px] font-black text-white">V</span>
          </div>
          <span className="text-xs font-bold text-zinc-300 tracking-tight">VibeBuilder</span>
        </div>

        <div className="w-px h-4 bg-white/[0.08]" />

        {prompt && (
          <p className="text-[11px] text-zinc-500 font-mono truncate max-w-sm">{prompt}</p>
        )}

        {/* Panel toggle */}
        <div className="ml-auto flex items-center gap-1 bg-white/[0.04] rounded-lg p-0.5 border border-white/[0.06]">
          {[
            { key: 'code', icon: <Code2 size={11} />, label: 'Code' },
            { key: 'preview', icon: <Globe size={11} />, label: 'Preview' },
          ].map(({ key, icon, label }) => (
            <button
              key={key}
              onClick={() => setActivePanel(key)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-medium transition-all duration-150 ${
                rightPanel === key
                  ? 'bg-violet-600 text-white'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {icon}{label}
            </button>
          ))}
        </div>

        {/* Run button — shown when files ready but not yet booted */}
        {Object.keys(files || {}).length > 0 &&
          !previewUrl &&
          !isBooting &&
          !hasBooted &&
          !isHtml && (
          <button
            onClick={handleBoot}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold transition-colors"
          >
            <Play size={11} /> Run
          </button>
        )}

        {/* Restart button — shown when booted but server died */}
        {hasBooted && !previewUrl && !isBooting && !isHtml && (
          <button
            onClick={restartDevServer}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold transition-colors"
          >
            <Play size={11} /> Restart
          </button>
        )}

        {isBooting && (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-zinc-800 text-zinc-400 text-[11px] font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            {bootStatus === 'installing' ? 'Installing...' :
             bootStatus === 'starting'   ? 'Starting...'  :
             bootStatus === 'mounting'   ? 'Mounting...'  : 'Booting...'}
          </div>
        )}

        <button
          onClick={() => setLeftCollapsed(c => !c)}
          className="p-1.5 rounded-md text-zinc-600 hover:text-zinc-400 hover:bg-white/[0.06] transition-colors"
        >
          <PanelLeft size={13} />
        </button>
      </header>

      {/* ── Main Layout ──────────────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden min-h-0">

        {/* Left: AI Activity */}
        <AnimatePresence initial={false}>
          {!leftCollapsed && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 260, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="shrink-0 overflow-hidden border-r border-white/[0.06]"
            >
              <div className="w-[260px] h-full">
                <AIActivityPanel
                  stage={stage}
                  aiNarrative={aiNarrative}
                  buildSteps={buildSteps}
                  liveComment={liveComment}
                  error={error}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Middle: File Explorer */}
        <div className="w-[180px] shrink-0 border-r border-white/[0.06]">
          <FileExplorer
            files={files || {}}
            activeFile={activeFile}
            onSelect={setActiveFile}
          />
        </div>

        {/* Right: Code / Preview + Terminal */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <div className="flex-1 min-h-0 relative">
            <AnimatePresence mode="wait" initial={false}>
              {rightPanel === 'code' ? (
                <motion.div
                  key="code"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.1 }}
                  className="h-full"
                >
                  <CodeEditorPanel
                    activeFile={activeFile}
                    files={files || {}}
                    isStreaming={isStreaming}
                    showTerminal={showTerminal}
                    isHtml={isHtml}
                    onToggleTerminal={() => setShowTerminal(t => !t)}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.1 }}
                  className="h-full"
                >
                  <PreviewPanel
                    previewUrl={previewUrl}
                    isBooting={isBooting}
                    bootError={bootError}
                    bootStatus={bootStatus}
                    bootLogs={bootLogs}
                    onBoot={handleBoot}
                    onRefresh={handleRefresh}
                    onRestart={restartDevServer}
                    iframeRef={iframeRef}
                    srcdoc={srcdoc}
                    isHtml={isHtml}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── Terminal Area ──────────────────────────────────────────── */}
          <motion.div
            initial={false}
            animate={{
              height: showTerminal && rightPanel === 'code' && !isHtml ? '40%' : 0,
              opacity: showTerminal && rightPanel === 'code' && !isHtml ? 1 : 0,
            }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className={`border-t border-white/[0.06] flex flex-col shrink-0 bg-[#0a0a0c] ${
              showTerminal && rightPanel === 'code' && !isHtml
                ? 'overflow-visible'
                : 'overflow-hidden pointer-events-none'
            }`}
          >
            {/* Terminal tab bar */}
            <div className="flex items-center gap-0 h-7 bg-[#0e0e10] border-b border-white/[0.06] shrink-0">
              {terminals.map((term) => (
                <button
                  key={term.id}
                  onClick={() => setActiveTerminal(term.id)}
                  className={`flex items-center gap-1.5 px-3 h-full text-[10px] font-mono transition-colors border-r border-white/[0.04] ${
                    activeTerminalId === term.id
                      ? 'text-zinc-300 bg-[#0a0a0c]'
                      : 'text-zinc-600 hover:text-zinc-400'
                  }`}
                >
                  <TerminalIcon size={9} />
                  {term.name}
                </button>
              ))}
              <button
                onClick={(e) => { e.stopPropagation(); setShowTerminal(false); }}
                className="ml-auto mr-2 text-zinc-600 hover:text-zinc-400 transition-colors pointer-events-auto"
              >
                <X size={11} />
              </button>
            </div>
{/* Terminal content */}
<div className="flex-1 relative min-h-0 bg-[#0a0a0c]">
  <div
    ref={xtermDomRef}
    className="absolute inset-x-1 inset-y-1"
    tabIndex={0}
    style={{ outline: 'none' }}
    onClick={() => focusTerminal('shell')}
  />
</div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}