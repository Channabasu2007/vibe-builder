'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { usePromptStore } from '@/lib/store';
import { ArrowRight, Sparkles, Zap, Code2, Cpu, Terminal } from 'lucide-react';

const EXAMPLES = [
  { icon: '🛒', text: 'E-commerce store with cart & checkout' },
  { icon: '📊', text: 'SaaS dashboard with analytics charts' },
  { icon: '🎨', text: 'Portfolio with animations and dark mode' },
  { icon: '✅', text: 'Todo app with drag & drop boards' },
];

const BADGES = [
  { icon: <Zap size={14} />, text: 'Instant Deployment' },
  { icon: <Code2 size={14} />, text: 'Full Source Access' },
  { icon: <Cpu size={14} />, text: 'AI Native' },
];

export default function HomePage() {
  const router = useRouter();
  const { setPrompt } = usePromptStore();
  const [input, setInput] = useState('');
  const [focused, setFocused] = useState(false);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!input.trim()) return;
    setPrompt(input.trim());
    router.push('/Builder');
  };

  return (
    <main className="relative min-h-screen w-full bg-[#0a0a0f] text-zinc-100 flex items-center justify-center px-5 sm:px-8 overflow-hidden">
      {/* ── Enhanced Animated Background ─────────────────────────────────────── */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {/* Large animated orbs with softer pulse & scale */}
        <div className="absolute -top-[15%] -left-[15%] w-[60%] h-[60%] rounded-full bg-gradient-to-br from-violet-600/20 to-fuchsia-600/10 blur-3xl animate-[pulse_14s_ease-in-out_infinite] opacity-70" />
        <div className="absolute -bottom-[15%] -right-[15%] w-[60%] h-[60%] rounded-full bg-gradient-to-tl from-cyan-600/20 to-blue-600/10 blur-3xl animate-[pulse_18s_ease-in-out_infinite_3s] opacity-70" />
        <div className="absolute top-1/3 left-1/4 w-96 h-96 rounded-full bg-purple-500/10 blur-[100px] animate-[float_25s_ease-in-out_infinite]" />

        {/* Subtle animated grain / noise overlay */}
        <div className="absolute inset-0 opacity-[0.07] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] animate-[grain_8s_steps(10)_infinite]" />

        {/* Soft vignette for focus on center */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#0a0a0f]/90" />
      </div>

      <div className="relative z-10 w-full max-w-3xl flex flex-col items-center py-12">
        {/* ── Hero Header ──────────────────────────────────────────────────────── */}
        <div className="text-center mb-12 md:mb-16">


          <h1 className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white via-zinc-200 to-zinc-400 mb-5 animate-fade-in">
            VibeBuilder
          </h1>

          <p className="text-lg sm:text-xl text-zinc-400 font-light max-w-xl mx-auto leading-relaxed mb-8">
            Describe your <span className="text-violet-400 font-medium">vibe</span> → get a complete full-stack app instantly.
          </p>

          <div className="flex flex-wrap justify-center gap-3 md:gap-4">
            {BADGES.map((b) => (
              <div
                key={b.text}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.04] backdrop-blur-xl border border-white/[0.08] text-zinc-300 text-xs sm:text-sm font-medium shadow-inner"
              >
                <span className="text-violet-400">{b.icon}</span>
                {b.text}
              </div>
            ))}
          </div>
        </div>

        {/* ── Glassmorphic Input ───────────────────────────────────────────────── */}
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-2xl group transition-all duration-500"
        >
          <div
            className={`relative rounded-3xl overflow-hidden backdrop-blur-2xl border transition-all duration-500 shadow-2xl ${focused
                ? 'bg-white/[0.06] border-violet-500/40 shadow-[0_0_60px_-10px_rgba(139,92,246,0.5)] scale-[1.015]'
                : 'bg-white/[0.03] border-white/[0.07] shadow-xl'
              }`}
          >
            {/* Top status bar */}
            <div className="flex items-center justify-between px-6 py-3 border-b border-white/[0.06] bg-gradient-to-r from-transparent via-white/[0.02] to-transparent">
              <div className="flex items-center gap-3">
                <Sparkles size={16} className="text-violet-400 animate-pulse" />
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">AI • Ready</span>
              </div>
              <div className="flex gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500/30 border border-red-400/30" />
                <div className="w-3 h-3 rounded-full bg-amber-500/30 border border-amber-400/30" />
                <div className="w-3 h-3 rounded-full bg-emerald-500/30 border border-emerald-400/30" />
              </div>
            </div>

            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="A sleek crypto portfolio tracker with real-time charts and wallet connect..."
              className="w-full bg-transparent border-none outline-none text-zinc-100 text-lg leading-relaxed p-7 placeholder:text-zinc-600 resize-none min-h-[130px] md:min-h-[120px]"
              rows={5}
            />

            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-t from-black/30 to-transparent">
              <kbd className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 text-xs text-zinc-500 bg-zinc-900/60 rounded-lg border border-zinc-700/50">
                Shift + ↵ for new line
              </kbd>

              <button
                type="submit"
                disabled={!input.trim()}
                className="group relative flex items-center gap-2.5 px-7 py-3 rounded-2xl font-semibold text-sm overflow-hidden disabled:opacity-40 transition-all hover:scale-105 active:scale-95"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-600 opacity-90 group-hover:opacity-100 transition-opacity" />
                <div className="absolute inset-0 bg-gradient-to-r from-violet-500 to-fuchsia-500 blur-xl opacity-30 group-hover:opacity-50 transition-opacity" />
                <span className="relative z-10 flex items-center gap-2 text-white">
                  Build My App
                  <ArrowRight size={18} className="group-hover:translate-x-1.5 transition-transform" />
                </span>
              </button>
            </div>
          </div>
        </form>

        {/* ── Popular Blueprints ───────────────────────────────────────────────── */}
        <div className="w-full max-w-2xl mt-14 md:mt-16">
          <div className="flex items-center gap-6 mb-6">
            <div className="h-px flex-1 bg-gradient-to-r from-transparent via-zinc-700 to-transparent" />
            <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Popular Vibes</span>
            <div className="h-px flex-1 bg-gradient-to-l from-transparent via-zinc-700 to-transparent" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {EXAMPLES.map((ex) => (
              <button
                key={ex.text}
                onClick={() => {
                  setInput(ex.text);
                  setPrompt(ex.text);
                  router.push('/Builder');
                }}
                className="group flex items-start gap-4 p-5 rounded-2xl bg-white/[0.03] backdrop-blur-lg border border-white/[0.06] hover:border-violet-500/40 hover:bg-white/[0.05] transition-all duration-300 hover:shadow-xl hover:scale-[1.02] text-left"
              >
                <span className="text-3xl flex-shrink-0 w-14 h-14 flex items-center justify-center rounded-xl bg-gradient-to-br from-zinc-800 to-black border border-white/5 group-hover:scale-110 transition-transform">
                  {ex.icon}
                </span>
                <span className="text-sm text-zinc-300 group-hover:text-zinc-100 transition-colors line-clamp-2 font-medium">
                  {ex.text}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Footer Hint ──────────────────────────────────────────────────────── */}
        <footer className="mt-16 text-xs text-zinc-600 font-mono flex items-center gap-5 opacity-60 hover:opacity-90 transition-opacity">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            System Online
          </div>
          <span>•</span>
          <span>v2.1 • WebContainer Powered</span>
        </footer>
      </div>
    </main>
  );
}