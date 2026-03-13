'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe, RefreshCw, Loader2, ExternalLink, Play,
  CheckCircle2, XCircle, Terminal, ChevronDown, ChevronUp, Zap,
} from 'lucide-react';

const BOOT_STEPS = [
  { id: 'booting',    label: 'Booting WebContainer',    hint: null },
  { id: 'mounting',   label: 'Mounting project files',  hint: null },
  { id: 'installing', label: 'Installing dependencies', hint: '~30s' },
  { id: 'starting',   label: 'Starting dev server',     hint: null },
  { id: 'ready',      label: 'Preview ready',           hint: null },
];
const STATUS_INDEX = { booting: 0, mounting: 1, installing: 2, starting: 3, ready: 4 };

export default function PreviewPanel({
  // WebContainer mode
  previewUrl,
  isBooting,
  bootStatus = 'booting',
  bootLogs   = [],
  bootError,
  onBoot,
  onRefresh,
  iframeRef,
  // HTML srcdoc mode — instant, no WebContainer
  srcdoc,
  isHtml,
}) {
  const [inputUrl, setInputUrl]         = useState('');
  const [displayUrl, setDisplayUrl]     = useState(previewUrl || '');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [iframeReady, setIframeReady]   = useState(false);
  const [showLogs, setShowLogs]         = useState(false);
  const [srcdocKey, setSrcdocKey]       = useState(0); // force iframe remount on manual refresh
  const logsEndRef = useRef(null);

  useEffect(() => {
    if (previewUrl && previewUrl !== displayUrl) {
      setDisplayUrl(previewUrl);
      setInputUrl(previewUrl);
      setIframeReady(false);
    }
  }, [previewUrl]);

  useEffect(() => {
    if (showLogs) logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [bootLogs, showLogs]);

  // When srcdoc updates (AI streaming), iframe auto-updates — no key bump needed
  // Key bump only on manual refresh
  const handleRefresh = () => {
    setIsRefreshing(true);
    if (isHtml) {
      setSrcdocKey(k => k + 1);
    } else {
      setIframeReady(false);
      if (iframeRef?.current) iframeRef.current.src = iframeRef.current.src;
      if (onRefresh) onRefresh();
    }
    setTimeout(() => setIsRefreshing(false), 800);
  };

  const handleNavigate = (e) => {
    e?.preventDefault();
    if (iframeRef?.current && inputUrl) {
      iframeRef.current.src = inputUrl;
      setDisplayUrl(inputUrl);
    }
  };

  const activeIndex = STATUS_INDEX[bootStatus] ?? 0;

  // ── HTML srcdoc mode — instant preview, no boot needed ───────────────────
  if (isHtml) {
    return (
      <div className="flex flex-col h-full bg-[#0a0a0c]">
        {/* Toolbar */}
        <div className="flex items-center gap-2 px-2 h-10 border-b border-white/[0.06] bg-[#0e0e10] shrink-0">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <Zap size={9} className="text-emerald-400" />
            <span className="text-[9px] font-mono text-emerald-400">instant</span>
          </div>
          <div className="flex-1 flex items-center bg-[#0a0a0c] border border-white/[0.06] rounded-md px-2.5 h-6 min-w-0">
            <span className="text-[10px] font-mono text-zinc-600 truncate">
              {srcdoc ? 'HTML · CSS · JS — live preview' : 'Waiting for code...'}
            </span>
          </div>
          <button
            onClick={handleRefresh}
            disabled={!srcdoc}
            className="p-1.5 rounded-md text-zinc-600 hover:text-zinc-300 hover:bg-white/[0.06] disabled:opacity-30 transition-colors"
          >
            <RefreshCw size={12} className={isRefreshing ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Preview */}
        <div className="flex-1 relative overflow-hidden">
          {!srcdoc ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/[0.06] flex items-center justify-center">
                <Globe size={18} className="text-zinc-600" />
              </div>
              <p className="text-xs text-zinc-600 font-mono">Waiting for AI to write code...</p>
            </div>
          ) : (
            <iframe
              key={srcdocKey}
              srcDoc={srcdoc}
              className="w-full h-full border-0 bg-white"
              title="HTML Preview"
              sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
            />
          )}
        </div>
      </div>
    );
  }

  // ── WebContainer mode ─────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full bg-[#0a0a0c]">

      {/* URL Bar */}
      <div className="flex items-center gap-2 px-2 h-10 border-b border-white/[0.06] bg-[#0e0e10] shrink-0">
        <div className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors duration-500 ${
          bootStatus === 'ready' ? 'bg-emerald-500' :
          bootStatus === 'error' ? 'bg-red-500' :
          isBooting              ? 'bg-amber-400 animate-pulse' :
                                   'bg-zinc-700'
        }`} />

        <form onSubmit={handleNavigate} className="flex-1 flex items-center min-w-0">
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder={isBooting ? `${BOOT_STEPS[activeIndex]?.label}...` : 'http://localhost:3000'}
            className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-md px-2.5 py-1 text-[11px] font-mono text-zinc-300 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500/40 focus:bg-violet-500/5 transition-colors min-w-0"
          />
        </form>

        <button
          onClick={handleRefresh}
          disabled={!displayUrl}
          className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <RefreshCw size={12} className={isRefreshing ? 'animate-spin' : ''} />
        </button>

        {displayUrl && (
          <a href={displayUrl} target="_blank" rel="noreferrer"
            className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.06] transition-colors"
          >
            <ExternalLink size={12} />
          </a>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 relative overflow-hidden">

        {/* Error */}
        <AnimatePresence>
          {bootError && (
            <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#0a0a0c] flex flex-col items-center justify-center gap-4 z-20 px-8"
            >
              <div className="w-11 h-11 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <XCircle size={20} className="text-red-400" />
              </div>
              <div className="text-center">
                <p className="text-sm font-semibold text-red-400 mb-1">Boot failed</p>
                <p className="text-[10px] text-zinc-600 font-mono max-w-xs break-all leading-5">{bootError}</p>
              </div>
              <button onClick={onBoot}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium transition-colors"
              >
                <RefreshCw size={11} /> Retry
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Booting */}
        <AnimatePresence>
          {isBooting && !bootError && (
            <motion.div key="booting" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.3 } }}
              className="absolute inset-0 bg-[#0a0a0c] flex flex-col items-center justify-center gap-6 z-10 px-8"
            >
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl bg-violet-600/10 border border-violet-500/20 flex items-center justify-center">
                  <Globe size={22} className="text-violet-400" />
                </div>
                <motion.div
                  className="absolute inset-0 rounded-2xl border border-violet-500/30"
                  animate={{ scale: [1, 1.35, 1], opacity: [0.4, 0, 0.4] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                />
              </div>

              <div className="text-center">
                <motion.p key={bootStatus} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                  className="text-sm font-semibold text-zinc-200 mb-1"
                >
                  {BOOT_STEPS[activeIndex]?.label}
                </motion.p>
                <p className="text-[11px] text-zinc-600 font-mono">
                  {bootStatus === 'installing' ? 'This may take ~30 seconds...' : 'Please wait...'}
                </p>
              </div>

              {/* Step list */}
              <div className="w-full max-w-[220px] flex flex-col gap-2.5">
                {BOOT_STEPS.map((step, i) => {
                  const done = i < activeIndex, active = i === activeIndex, pending = i > activeIndex;
                  return (
                    <motion.div key={step.id} initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: pending ? 0.35 : 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-2.5"
                    >
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                        done   ? 'bg-emerald-500/15 border border-emerald-500/30' :
                        active ? 'bg-violet-500/15 border border-violet-500/30' :
                                 'bg-zinc-900 border border-white/[0.06]'
                      }`}>
                        {done   && <CheckCircle2 size={9} className="text-emerald-400" />}
                        {active && <Loader2 size={9} className="text-violet-400 animate-spin" />}
                        {pending && <div className="w-1 h-1 rounded-full bg-zinc-700" />}
                      </div>
                      <span className={`text-[11px] font-mono flex-1 transition-colors duration-300 ${
                        done ? 'text-emerald-400/60' : active ? 'text-zinc-200' : 'text-zinc-700'
                      }`}>
                        {step.label}
                      </span>
                      {active && step.hint && (
                        <span className="text-[9px] font-mono text-zinc-700 animate-pulse">{step.hint}</span>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {/* Live logs */}
              {bootLogs.length > 0 && (
                <div className="w-full max-w-[280px]">
                  <button onClick={() => setShowLogs(v => !v)}
                    className="w-full flex items-center gap-1.5 text-[10px] font-mono text-zinc-700 hover:text-zinc-500 transition-colors mb-1.5"
                  >
                    <Terminal size={9} />
                    terminal output
                    <span className="ml-auto text-zinc-800">{bootLogs.length} lines</span>
                    {showLogs ? <ChevronUp size={9} /> : <ChevronDown size={9} />}
                  </button>
                  <AnimatePresence>
                    {showLogs && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.15 }} className="overflow-hidden"
                      >
                        <div className="bg-[#060608] border border-white/[0.05] rounded-lg p-2.5 max-h-32 overflow-y-auto font-mono text-[9px] leading-5 space-y-0.5">
                          {bootLogs.map((line, i) => (
                            <div key={i} className={
                              line.includes('✗') || line.toLowerCase().includes('error') ? 'text-red-400' :
                              line.includes('✓') || line.toLowerCase().includes('ready') ? 'text-emerald-400' :
                              line.includes('▶') ? 'text-violet-400' :
                              line.includes('◆') ? 'text-cyan-400' : 'text-zinc-600'
                            }>{line}</div>
                          ))}
                          <div ref={logsEndRef} />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Idle */}
        {!isBooting && !displayUrl && !bootError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center">
              <Globe size={22} className="text-zinc-600" />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-zinc-400 mb-1">No Preview Yet</p>
              <p className="text-[11px] text-zinc-600 mb-4 font-mono">Starts automatically when AI finishes</p>
              {onBoot && (
                <button onClick={onBoot}
                  className="flex items-center gap-2 mx-auto px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors"
                >
                  <Play size={12} /> Start manually
                </button>
              )}
            </div>
          </div>
        )}

        {/* iframe */}
        {displayUrl && (
          <>
            <AnimatePresence>
              {!iframeReady && (
                <motion.div initial={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="absolute inset-0 z-10 bg-[#0a0a0c] flex items-center justify-center"
                >
                  <div className="flex flex-col items-center gap-3">
                    <Loader2 size={18} className="text-violet-400 animate-spin" />
                    <p className="text-[10px] text-zinc-600 font-mono">Loading preview...</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <iframe
              ref={iframeRef}
              src={displayUrl}
              className="w-full h-full border-0 bg-white"
              title="Preview"
              onLoad={() => setIframeReady(true)}
            />
          </>
        )}
      </div>
    </div>
  );
}