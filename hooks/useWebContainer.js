'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { usePromptStore } from '@/lib/store';

/* ───────────────────────────────────────────── */
/* MODULE LEVEL SINGLETON                       */
/* ───────────────────────────────────────────── */

let _wcBootPromise = null;
let _wcInstance = null;

async function getWebContainer() {
  if (_wcInstance) return _wcInstance;

  if (!_wcBootPromise) {
    _wcBootPromise = import('@webcontainer/api').then(({ WebContainer }) =>
      WebContainer.boot()
    );
  }

  _wcInstance = await _wcBootPromise;
  return _wcInstance;
}

/* ───────────────────────────────────────────── */
/* HELPERS                                      */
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

function patchFilesForWebContainer(files) {
  try {
    if (!files['package.json']) return files;
    if (!isValidJson(files['package.json'])) return files;

    const pkg = JSON.parse(files['package.json']);
    const patched = { ...files };

    if (pkg.dependencies?.next && !patched['.babelrc']) {
      patched['.babelrc'] = JSON.stringify(
        { presets: ['next/babel'] },
        null,
        2
      );
    }

    const swaps = {
      bcrypt: 'bcryptjs',
      sharp: 'jimp',
      pg: '@electric-sql/pglite',
    };

    let modified = false;

    for (const [bad, good] of Object.entries(swaps)) {
      if (pkg.dependencies?.[bad]) {
        pkg.dependencies[good] = 'latest';
        delete pkg.dependencies[bad];
        modified = true;
      }
    }

    if (modified) {
      patched['package.json'] = JSON.stringify(pkg, null, 2);
    }

    return patched;
  } catch {
    return files;
  }
}

function buildFSTree(files) {
  const tree = {};

  for (const [path, content] of Object.entries(files)) {
    const parts = path.split('/');
    let node = tree;

    parts.forEach((part, i) => {
      if (i === parts.length - 1) {
        node[part] = { file: { contents: content || '' } };
      } else {
        if (!node[part]) node[part] = { directory: {} };
        node = node[part].directory;
      }
    });
  }

  return tree;
}

/* ───────────────────────────────────────────── */
/* HOOK                                         */
/* ───────────────────────────────────────────── */

export function useWebContainer() {
  const [previewUrl, setPreviewUrl] = useState('');
  const [isBooting, setIsBooting] = useState(false);
  const [bootError, setBootError] = useState(null);
  const [bootStatus, setBootStatus] = useState('idle');
  const [bootLogs, setBootLogs] = useState([]);

  const xtermMapRef = useRef({});
  const fitAddonMapRef = useRef({});
  const roMapRef = useRef({});
  const shellWriterRef = useRef(null);
  const syncQueue = useRef(Promise.resolve());

  const installDoneRef = useRef(false);
  const devStartedRef = useRef(false);
  const hasBootedRef = useRef(false);
  const fallbackTimerRef = useRef(null);

  /* ───────────────────────────────────────── */
  /* ADD LOG                                  */
  /* ───────────────────────────────────────── */

  const addLog = useCallback((line, terminalId = 'shell') => {
    const clean = line
      .replace(/\x1B\[[0-9;?]*[A-Za-z]/g, '')
      .replace(/\x1B\][^\x07]*\x07/g, '')
      .trim();

    if (!clean) return;

    setBootLogs(prev => [...prev.slice(-80), clean]);
    usePromptStore.getState().appendTerminalHistory(terminalId, line);
  }, []);

  /* ───────────────────────────────────────── */
  /* FOCUS TERMINAL                           */
  /* ───────────────────────────────────────── */

  const focusTerminal = useCallback((terminalId = 'shell') => {
    xtermMapRef.current[terminalId]?.focus();
  }, []);

  /* ───────────────────────────────────────── */
  /* INIT XTERM                               */
  /* ───────────────────────────────────────── */

  const initXterm = useCallback(async (domElement, terminalId = 'shell') => {
    if (!domElement) return;

    // ✅ Terminal already exists — re-attach to DOM
    if (xtermMapRef.current[terminalId]) {
      const term = xtermMapRef.current[terminalId];
      const fitAddon = fitAddonMapRef.current[terminalId];

      // Disconnect old resize observer
      if (roMapRef.current[terminalId]) {
        roMapRef.current[terminalId].disconnect();
      }

      try {
        domElement.style.outline = 'none';
        domElement.setAttribute('tabindex', '0');
        term.open(domElement);

        setTimeout(() => {
          fitAddon?.fit();
          term.focus();
          term.scrollToBottom();
        }, 50);
      } catch {}

      // Fresh resize observer
      const ro = new ResizeObserver(() => {
        try { fitAddon?.fit(); } catch {}
      });
      ro.observe(domElement);
      roMapRef.current[terminalId] = ro;

      return () => ro.disconnect();
    }

    // ✅ Create brand new terminal
    const { Terminal } = await import('xterm');
    const { FitAddon } = await import('xterm-addon-fit');
    const { WebLinksAddon } = await import('xterm-addon-web-links');
    await import('xterm/css/xterm.css');

    const term = new Terminal({
      theme: {
        background: '#0a0a0c',
        foreground: '#d4d4d8',
        cursor: '#a78bfa',
        cursorAccent: '#0a0a0c',
        selectionBackground: '#a78bfa44',
        black: '#18181b',
        brightBlack: '#3f3f46',
        red: '#f87171',
        brightRed: '#fca5a5',
        green: '#4ade80',
        brightGreen: '#86efac',
        yellow: '#facc15',
        brightYellow: '#fde047',
        blue: '#60a5fa',
        brightBlue: '#93c5fd',
        magenta: '#c084fc',
        brightMagenta: '#d8b4fe',
        cyan: '#22d3ee',
        brightCyan: '#67e8f9',
        white: '#d4d4d8',
        brightWhite: '#f4f4f5',
      },
      fontSize: 12,
      fontFamily: '"Cascadia Code", "Fira Code", "JetBrains Mono", monospace',
      cursorBlink: true,
      cursorStyle: 'block',
      convertEol: true,
      scrollback: 5000,
      allowProposedApi: true,
      macOptionIsMeta: true,
      rightClickSelectsWord: true,
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();

    term.loadAddon(fitAddon);
    term.loadAddon(webLinksAddon);

    // ✅ Make DOM focusable
    domElement.style.outline = 'none';
    domElement.setAttribute('tabindex', '0');

    term.open(domElement);
    fitAddon.fit();

    // ✅ Auto focus
    setTimeout(() => term.focus(), 50);

    // ✅ Typing — pipe input to shell
    term.onData((data) => {
      if (terminalId === 'shell' && shellWriterRef.current) {
        shellWriterRef.current.write(data);
      }
    });

    // ✅ Auto copy on selection
    term.onSelectionChange(() => {
      const selection = term.getSelection();
      if (selection) {
        navigator.clipboard?.writeText(selection).catch(() => {});
      }
    });

    // ✅ Paste — Ctrl+V / Cmd+V
    domElement.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        e.preventDefault();
        navigator.clipboard?.readText().then((text) => {
          if (text && shellWriterRef.current) {
            shellWriterRef.current.write(text);
          }
        }).catch(() => {});
      }
    });

    // ✅ Click to focus
    domElement.addEventListener('click', () => term.focus());

    // ✅ Autoscroll on new output
    term.onWriteParsed(() => {
      term.scrollToBottom();
    });

    // ✅ Replay history from store
    const storeTerminals = usePromptStore.getState().terminals;
    const terminalState = storeTerminals?.find(t => t.id === terminalId);
    if (terminalState?.history?.length > 0) {
      terminalState.history.forEach(line => term.write(line));
      term.scrollToBottom();
    }

    xtermMapRef.current[terminalId] = term;
    fitAddonMapRef.current[terminalId] = fitAddon;

    // ✅ Resize observer
    const ro = new ResizeObserver(() => {
      try { fitAddon.fit(); } catch {}
    });
    ro.observe(domElement);
    roMapRef.current[terminalId] = ro;

    return () => ro.disconnect();
  }, []);

  /* ───────────────────────────────────────── */
  /* START DEV SERVER                         */
  /* ───────────────────────────────────────── */

  const startDevServer = useCallback(() => {
    if (devStartedRef.current) return;
    devStartedRef.current = true;
    installDoneRef.current = true;

    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }

    setBootStatus('starting');

    setTimeout(() => {
      shellWriterRef.current?.write('pnpm run dev\r');
    }, 500);
  }, []);

  /* ───────────────────────────────────────── */
  /* BOOT CONTAINER                           */
  /* ───────────────────────────────────────── */

  const bootContainer = useCallback(async (initialFiles) => {
    if (hasBootedRef.current) return;
    if (!initialFiles['package.json']) return;
    if (!isValidJson(initialFiles['package.json'])) return;

    hasBootedRef.current = true;
    setIsBooting(true);
    setBootError(null);
    setBootStatus('booting');
    setBootLogs([]);

    try {
      const wc = await getWebContainer();

      setBootStatus('mounting');
      const safeFiles = patchFilesForWebContainer(initialFiles);
      await wc.mount(buildFSTree(safeFiles));

      setBootStatus('installing');

      const shellProcess = await wc.spawn('jsh', {
        terminal: { cols: 80, rows: 24 },
      });

      shellProcess.output.pipeTo(
        new WritableStream({
          write(data) {
            // ✅ Write raw ANSI data to terminal
            const term = xtermMapRef.current['shell'];
            if (term) {
              term.write(data);
              term.scrollToBottom();
            }

            addLog(data);

            // ✅ Detect install completion
            if (!installDoneRef.current) {
              const lower = data.toLowerCase();
              const isDone =
                lower.includes('done in') ||
                lower.includes('already up-to-date') ||
                lower.includes('no packages') ||
                (lower.includes('progress: resolved') && lower.includes('reused')) ||
                /\d+ packages? installed/.test(lower) ||
                /added \d+/.test(lower) ||
                (lower.includes('packages:') && !lower.includes('packages: looking'));

              if (isDone) startDevServer();
            }

            // ✅ Detect vite server running
            if (
              devStartedRef.current &&
              (data.includes('Local:') || data.includes('localhost:3000'))
            ) {
              setBootStatus('ready');
            }
          },
        })
      );

      shellWriterRef.current = shellProcess.input.getWriter();

      // ✅ Focus terminal after shell ready
      setTimeout(() => {
        xtermMapRef.current['shell']?.focus();
      }, 500);

      // ✅ server-ready event
      wc.on('server-ready', (_port, url) => {
        setPreviewUrl(url);
        setIsBooting(false);
        setBootStatus('ready');

        if (fallbackTimerRef.current) {
          clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
      });

      // ✅ Start install
      shellWriterRef.current.write('pnpm install\r');

      // ✅ Fallback after 45s
      fallbackTimerRef.current = setTimeout(() => {
        if (!devStartedRef.current) {
          addLog('[fallback] Install detection missed — starting dev server anyway...');
          startDevServer();
        }
      }, 45000);

    } catch (err) {
      setBootError(err?.message || 'Boot failed');
      setBootStatus('error');
      setIsBooting(false);
      hasBootedRef.current = false;
    }
  }, [addLog, startDevServer]);

  /* ───────────────────────────────────────── */
  /* RESTART DEV SERVER                       */
  /* ───────────────────────────────────────── */

  const restartDevServer = useCallback(() => {
    if (!shellWriterRef.current) return;
    if (!hasBootedRef.current) return;

    devStartedRef.current = false;
    setBootStatus('starting');
    setIsBooting(true);
    setPreviewUrl('');

    setTimeout(() => {
      shellWriterRef.current?.write('pnpm run dev\r');
    }, 300);
  }, []);

  /* ───────────────────────────────────────── */
  /* TAB VISIBILITY                           */
  /* ───────────────────────────────────────── */

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        hasBootedRef.current &&
        !isBooting
      ) {
        setTimeout(() => {
          if (!previewUrl) restartDevServer();
        }, 1500);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isBooting, previewUrl, restartDevServer]);

  /* ───────────────────────────────────────── */
  /* SAFE FILE SYNC                           */
  /* ───────────────────────────────────────── */

  useEffect(() => {
    const unsubscribe = usePromptStore.subscribe((state, prevState) => {
      const wc = _wcInstance;
      if (!wc || !hasBootedRef.current) return;

      if (state.files !== prevState.files) {
        syncQueue.current = syncQueue.current.then(async () => {

          // ✅ Delete removed files
          const prevPaths = Object.keys(prevState.files || {});
          const newPaths = Object.keys(state.files || {});
          const deleted = prevPaths.filter(p => !newPaths.includes(p));

          for (const path of deleted) {
            try { await wc.fs.rm(`/${path}`); } catch {}
          }

          // ✅ Write new/changed files
          for (const [path, content] of Object.entries(state.files)) {
            if (path === 'package.json' && !isValidJson(content)) continue;
            if (content === prevState.files?.[path]) continue;

            const parts = path.split('/');
            const dir = parts.slice(0, -1).join('/');

            if (dir) await wc.fs.mkdir(dir, { recursive: true });
            await wc.fs.writeFile(`/${path}`, content);
          }
        });
      }
    });

    return unsubscribe;
  }, []);

  /* ───────────────────────────────────────── */
  /* CLEANUP                                  */
  /* ───────────────────────────────────────── */

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
      Object.values(roMapRef.current).forEach(ro => ro.disconnect());
    };
  }, []);

  /* ───────────────────────────────────────── */

  return {
    previewUrl,
    isBooting,
    bootError,
    bootStatus,
    bootLogs,
    initXterm,
    bootContainer,
    restartDevServer,
    focusTerminal,
    hasBooted: hasBootedRef.current,
    onAiComplete: () => {},
  };
}