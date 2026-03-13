'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight, ChevronDown, FolderOpen, Folder,
  FileCode, FileJson, FileText, File, FilePlus, FolderPlus
} from 'lucide-react';
import { usePromptStore } from '@/lib/store';

// ─── File icon by extension ───────────────────────────────────────────────────
function FileIcon({ name }) {
  const ext = name.split('.').pop();
  const cls = "shrink-0";
  if (['tsx', 'ts'].includes(ext)) return <FileCode size={12} className={`text-sky-400 ${cls}`} />;
  if (['jsx', 'js'].includes(ext)) return <FileCode size={12} className={`text-yellow-400 ${cls}`} />;
  if (ext === 'json') return <FileJson size={12} className={`text-amber-400 ${cls}`} />;
  if (ext === 'css') return <FileCode size={12} className={`text-pink-400 ${cls}`} />;
  if (['md', 'txt'].includes(ext)) return <FileText size={12} className={`text-zinc-400 ${cls}`} />;
  if (ext === 'env' || name.startsWith('.env')) return <FileText size={12} className={`text-emerald-400 ${cls}`} />;
  return <File size={12} className={`text-zinc-500 ${cls}`} />;
}

// ─── Build tree from flat file map ───────────────────────────────────────────
function buildTree(files) {
  const tree = {};
  Object.keys(files).sort().forEach((path) => {
    const parts = path.split('/');
    let node = tree;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      if (isLast) {
        node[part] = { __isFile: true, __path: path };
      } else {
        if (!node[part]) node[part] = {};
        node = node[part];
      }
    }
  });
  return tree;
}

// ─── Recursive tree node ──────────────────────────────────────────────────────
function TreeNode({
  name,
  node,
  depth,
  pathPrefix = '',
  activeFile,
  onSelect,
  newFiles,
  onCreateFile,
  onCreateFolder
}) {
  const isFile = node?.__isFile;

  // ✅ FIX: compute correct current path
  const currentPath = pathPrefix ? `${pathPrefix}/${name}` : name;

  const fullPath = isFile ? node.__path : null;
  const isActive = activeFile === fullPath;
  const isNew = fullPath ? newFiles.has(fullPath) : false;

  const [open, setOpen] = useState(depth < 2);

  if (isFile) {
    return (
      <motion.button
        layout
        onClick={() => onSelect(fullPath)}
        className={`w-full flex items-center gap-1.5 py-[3px] pr-2 rounded-md text-left transition-colors duration-150 group relative ${isActive
            ? 'bg-violet-600/20 text-violet-300'
            : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
          }`}
        style={{ paddingLeft: `${8 + depth * 12}px` }}
      >
        <FileIcon name={name} />
        <span className="text-[11px] font-mono truncate flex-1">{name}</span>
        {isNew && (
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-1.5 h-1.5 rounded-full bg-violet-400 shrink-0"
          />
        )}
      </motion.button>
    );
  }

  const children = Object.entries(node).sort(([aKey, aVal], [bKey, bVal]) => {
    const aIsFile = aVal?.__isFile;
    const bIsFile = bVal?.__isFile;
    if (!aIsFile && bIsFile) return -1;
    if (aIsFile && !bIsFile) return 1;
    return aKey.localeCompare(bKey);
  });

  const [showInput, setShowInput] = useState(null);
  const [inputValue, setInputValue] = useState('');

  const handleCreate = (e) => {
    e.preventDefault();
    if (!inputValue.trim()) {
      setShowInput(null);
      return;
    }

    const newPath = `${currentPath}/${inputValue.trim()}`;

    if (showInput === 'file') {
      onCreateFile(newPath);
      onSelect(newPath);
    } else {
      onCreateFolder(newPath);
    }

    setShowInput(null);
    setInputValue('');
  };

  return (
    <div>
      <div className="group flex items-center pr-2 rounded-md hover:bg-white/[0.04] transition-colors relative">
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex-1 flex items-center gap-1.5 py-[3px] text-zinc-500 hover:text-zinc-300 transition-colors"
          style={{ paddingLeft: `${8 + depth * 12}px` }}
        >
          <span className="text-zinc-600">
            {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
          </span>
          {open
            ? <FolderOpen size={12} className="text-yellow-500/70 shrink-0" />
            : <Folder size={12} className="text-yellow-600/50 shrink-0" />
          }
          <span className="text-[11px] font-mono truncate">{name}</span>
        </button>

        <div className="ml-auto flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-[#0e0e10]">
          <button
            onClick={(e) => { e.stopPropagation(); setShowInput('file'); setOpen(true); }}
            className="p-1 rounded hover:bg-white/[0.06] text-zinc-500 hover:text-zinc-300"
          >
            <FilePlus size={11} />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setShowInput('folder'); setOpen(true); }}
            className="p-1 rounded hover:bg-white/[0.06] text-zinc-500 hover:text-zinc-300"
          >
            <FolderPlus size={11} />
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            {showInput && (
              <form onSubmit={handleCreate} className="flex items-center gap-1.5 py-1 mb-1"
                style={{ paddingLeft: `${8 + (depth + 1) * 12}px` }}>
                {showInput === 'file'
                  ? <File size={11} className="text-zinc-500 shrink-0" />
                  : <Folder size={11} className="text-zinc-500 shrink-0" />}
                <input
                  autoFocus
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onBlur={() => setShowInput(null)}
                  placeholder={`New ${showInput}...`}
                  className="bg-transparent border-none outline-none text-[11px] font-mono text-zinc-300 w-full placeholder:text-zinc-600"
                />
              </form>
            )}

            {children.map(([childName, childNode]) => (
              <TreeNode
                key={childName}
                name={childName}
                node={childNode}
                depth={depth + 1}
                pathPrefix={currentPath}   // ✅ FIX: pass full path down
                activeFile={activeFile}
                onSelect={onSelect}
                newFiles={newFiles}
                onCreateFile={onCreateFile}
                onCreateFolder={onCreateFolder}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Main File Explorer ───────────────────────────────────────────────────────
export default function FileExplorer({ files, activeFile, onSelect }) {
  const tree = useMemo(() => buildTree(files || {}), [files]);
  const updateFile = usePromptStore((state) => state.updateFile);

  const hasFiles = Object.keys(files || {}).length > 0;

  const [showInput, setShowInput] = useState(null);
  const [inputValue, setInputValue] = useState('');

  const handleCreateRoot = (e) => {
    e.preventDefault();
    if (!inputValue.trim()) {
      setShowInput(null);
      return;
    }

    let path = inputValue.trim();

    if (showInput === 'file') {
      updateFile(path, '');
      onSelect(path);
    } else {
      updateFile(`${path}/.gitkeep`, '');
    }

    setShowInput(null);
    setInputValue('');
  };

  return (
    <div className="flex flex-col h-full bg-[#0e0e10] border-r border-white/[0.06]">
      <div className="px-3 py-2.5 border-b border-white/[0.06] flex items-center gap-2 shrink-0 group relative">
        <FolderOpen size={12} className="text-zinc-500" />
        <span className="text-[10px] uppercase tracking-widest font-semibold text-zinc-500">
          Explorer
        </span>

        <div className="ml-auto flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => setShowInput('file')}
            className="p-1 rounded hover:bg-white/[0.06] text-zinc-500 hover:text-zinc-300">
            <FilePlus size={11} />
          </button>
          <button onClick={() => setShowInput('folder')}
            className="p-1 rounded hover:bg-white/[0.06] text-zinc-500 hover:text-zinc-300">
            <FolderPlus size={11} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden px-1 py-1">
        {showInput && (
          <form onSubmit={handleCreateRoot} className="flex items-center gap-1.5 px-3 py-1 mb-1">
            <input
              autoFocus
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onBlur={() => setShowInput(null)}
              placeholder={`New ${showInput}...`}
              className="bg-transparent border-none outline-none text-[11px] font-mono text-zinc-300 w-full placeholder:text-zinc-600"
            />
          </form>
        )}

        {hasFiles ? (
          Object.entries(tree).map(([name, node]) => (
            <TreeNode
              key={name}
              name={name}
              node={node}
              depth={0}
              pathPrefix=""     // ✅ FIX: root prefix
              activeFile={activeFile}
              onSelect={onSelect}
              newFiles={new Set()}
              onCreateFile={(p) => updateFile(p, '')}
              onCreateFolder={(p) => updateFile(`${p}/.gitkeep`, '')}
            />
          ))
        ) : (
          !showInput && (
            <div className="flex flex-col items-center justify-center h-32 opacity-25">
              <Folder size={22} className="text-zinc-600" />
              <p className="text-[10px] text-zinc-600 font-mono">No files yet</p>
            </div>
          )
        )}
      </div>
    </div>
  );
}
