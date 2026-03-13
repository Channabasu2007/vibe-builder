'use client';

import { useEffect, useRef, memo, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Loader2, Clock, Sparkles, Terminal, FileCode, Zap, ChevronRight, FileText, TerminalSquare } from 'lucide-react';

// ─── Stage meta ───────────────────────────────────────────────────────────────
const STAGE_META = {
  1: { label: 'Enhancing', color: 'bg-amber-500/15 text-amber-400 border-amber-500/20', icon: Zap },
  2: { label: 'Architecting', color: 'bg-sky-500/15 text-sky-400 border-sky-500/20', icon: FileCode },
  3: { label: 'Engineering', color: 'bg-violet-500/15 text-violet-400 border-violet-500/20', icon: Terminal },
};

// ─── Step icon ────────────────────────────────────────────────────────────────
function StepIcon({ status }) {
  if (status === 'completed') return <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />;
  if (status === 'working') return <Loader2 size={14} className="text-violet-400 shrink-0 animate-spin" />;
  return <Clock size={14} className="text-zinc-600 shrink-0" />;
}

// ─── Step item (Accordion Tree) ────────────────────────────────────────────────
const StepItem = memo(function StepItem({ step }) {
  const [isOpen, setIsOpen] = useState(step.status === 'working');

  useEffect(() => {
    if (step.status === 'working') setIsOpen(true);
    if (step.status === 'completed') setIsOpen(false);
  }, [step.status]);

  return (
    <div className="flex flex-col mb-1.5 overflow-hidden rounded-md border border-white/[0.04]">
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer transition-colors duration-300 ${step.status === 'working' ? 'bg-violet-500/10 hover:bg-violet-500/15' :
            step.status === 'completed' ? 'bg-emerald-500/5 hover:bg-emerald-500/10' :
              'bg-white/[0.02] hover:bg-white/[0.04]'}`}
      >
        <div className={`transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`}>
          <ChevronRight size={13} className="text-zinc-500 shrink-0" />
        </div>
        <StepIcon status={step.status} />
        <span className={`text-[12px] font-medium leading-none transition-colors duration-300 ${step.status === 'working' ? 'text-violet-300' :
            step.status === 'completed' ? 'text-zinc-400' :
              'text-zinc-500'
          }`}>
          {step.text}
        </span>
        {step.status === 'working' && (
          <span className="ml-auto text-[9px] text-violet-400/80 font-mono animate-pulse uppercase tracking-widest">Active</span>
        )}
      </div>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="bg-black/20 border-t border-white/[0.02]"
          >
            <div className="py-1">
              {step.files?.map((file, idx) => (
                <div key={'f' + idx} className="flex items-center gap-2.5 px-8 py-1.5 hover:bg-white/[0.02] transition-colors">
                  <FileText size={12} className={file.status === 'completed' ? 'text-emerald-500/50' : file.status === 'working' ? 'text-violet-400' : 'text-zinc-700'} />
                  <span className={`text-[11px] font-mono truncate ${file.status === 'completed' ? 'text-zinc-500' : file.status === 'working' ? 'text-violet-300' : 'text-zinc-600'}`}>
                    {file.path}
                  </span>
                  {file.status === 'working' && <Loader2 size={10} className="ml-auto text-violet-400 animate-spin" />}
                  {file.status === 'completed' && <CheckCircle2 size={10} className="ml-auto text-emerald-500/50" />}
                </div>
              ))}
              {step.commands?.map((cmd, idx) => (
                <div key={'c' + idx} className="flex items-center gap-2.5 px-8 py-1.5 hover:bg-white/[0.02] transition-colors">
                  <TerminalSquare size={12} className={cmd.status === 'completed' ? 'text-emerald-500/50' : cmd.status === 'working' ? 'text-amber-400' : 'text-zinc-700'} />
                  <span className={`text-[11px] font-mono truncate ${cmd.status === 'completed' ? 'text-zinc-500' : cmd.status === 'working' ? 'text-amber-300' : 'text-zinc-600'}`}>
                    {cmd.content}
                  </span>
                  {cmd.status === 'working' && <Loader2 size={10} className="ml-auto text-amber-400 animate-spin" />}
                  {cmd.status === 'completed' && <CheckCircle2 size={10} className="ml-auto text-emerald-500/50" />}
                </div>
              ))}
              {(!step.files || step.files.length === 0) && (!step.commands || step.commands.length === 0) && (
                <div className="px-8 py-2 w-full flex items-center gap-2 opacity-50">
                  <span className="w-1 h-1 rounded-full bg-zinc-600 animate-pulse" />
                  <span className="text-[10px] font-mono text-zinc-500 tracking-wider">AWAITING MANIFEST...</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

// ─── LiveComment ───────────────────────────────────────────────────────────
function LiveComment({ text }) {
  return (
    <div className="rounded-lg bg-white/[0.03] border border-white/[0.06] p-3">
      <p className="text-[10px] uppercase tracking-widest text-zinc-600 font-semibold mb-1.5">
        Engineer says
      </p>
      <p className="text-[11px] text-zinc-300 font-mono leading-relaxed whitespace-pre-wrap">
        {text}
        <span className="inline-block w-[2px] h-[13px] bg-violet-400 ml-0.5 align-middle animate-pulse" />
      </p>
    </div>
  );
}

// ─── Narrative Line ─────────────────────────────────────────────────────────
const NarrativeLine = memo(function NarrativeLine({ text, isLive }) {
  return (
    <div className="flex items-start gap-2 py-0.5">
      <div className="w-1 h-1 rounded-full bg-violet-500/60 mt-1.5 shrink-0" />
      <p className="text-[11px] leading-relaxed text-zinc-400 font-mono break-words">
        {text}
        {isLive && (
          <span className="inline-block w-[2px] h-[13px] bg-violet-400 ml-0.5 align-middle animate-pulse" />
        )}
      </p>
    </div>
  );
});

// ─── Main component ───────────────────────────────────────────────────────────
export default function AIActivityPanel({ stage, aiNarrative, buildSteps, liveComment, error }) {
  const scrollRef = useRef(null);

  const meta = STAGE_META[stage] || STAGE_META[1];
  const StageIcon = meta.icon;

  // Process narrative lines and REVERSE them
  const narrativeLines = useMemo(() => {
    if (!aiNarrative) return [];
    const lines = aiNarrative.split('\n').filter(Boolean);
    return lines.reverse(); // Reverse so newest is first
  }, [aiNarrative]);

  // Auto-scroll logic
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [narrativeLines.length, buildSteps?.length, liveComment]);

  return (
    <div className="flex flex-col h-full bg-[#0e0e10] border-r border-white/[0.06]">
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/[0.06] flex items-center gap-2.5 shrink-0">
        <div className="w-6 h-6 rounded-md bg-violet-600/20 flex items-center justify-center">
          <Sparkles size={13} className="text-violet-400" />
        </div>
        <span className="text-xs font-semibold text-zinc-300 tracking-wide">Vibe AI</span>
        {stage > 0 && (
          <span className={`ml-auto text-[10px] font-medium px-2 py-0.5 rounded-full border ${meta.color} flex items-center gap-1`}>
            <StageIcon size={9} />
            {meta.label}
          </span>
        )}
      </div>

      {/* Scrollable body */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-3 space-y-4 scrollbar-thin scrollbar-thumb-white/10"
      >
        {/* Error */}
        {error && (
          <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3">
            <p className="text-[10px] uppercase tracking-widest text-red-500 font-semibold mb-1">Error</p>
            <p className="text-[11px] text-red-400 font-mono leading-relaxed">{error}</p>
          </div>
        )}

        {/* Live Engineer Comment - Now at top */}
        {liveComment && <LiveComment text={liveComment} />}

        {/* Build Steps - NORMAL ORDER FOR TREE READABILITY */}
        {buildSteps && buildSteps.length > 0 && (
          <div className="space-y-1.5 py-2">
            <p className="text-[10px] uppercase tracking-widest text-zinc-600 font-semibold mb-3 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Build Plan
            </p>
            {buildSteps.map((step) => (
              <StepItem key={step.id} step={step} />
            ))}
          </div>
        )}

        {/* Narrative REVERSED */}
        <div className="space-y-1">
          {narrativeLines.map((line, idx) => (
            <NarrativeLine key={idx} text={line} isLive={idx === 0 && stage < 3} />
          ))}
        </div>

        {/* Empty state */}
        {!aiNarrative && !error && !liveComment && (!buildSteps || buildSteps.length === 0) && (
          <div className="flex flex-col items-center justify-center h-32 gap-3 opacity-30 mt-10">
            <Sparkles size={24} className="text-zinc-600" />
            <p className="text-[11px] text-zinc-600 font-mono tracking-wider">AWAITING INSTRUCTIONS</p>
          </div>
        )}
      </div>
    </div>
  );
}