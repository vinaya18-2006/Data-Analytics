import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Download, LayoutGrid, Search } from 'lucide-react';
import { ANALYTICS_PROJECTS, AnalyticsProject } from '../data/projectsData';

interface CommandItem {
  id: string;
  group: 'Overview' | 'Level 1 Projects' | 'Level 2 Projects' | 'Python Notebooks';
  title: string;
  subtitle: string;
  keywords: string;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNavigateGallery: () => void;
  onOpenProject: (projectId: string) => void;
  onExportNotebook: (project: AnalyticsProject) => void;
}

export function CommandPalette({
  open,
  onClose,
  onNavigateGallery,
  onOpenProject,
  onExportNotebook,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const home: CommandItem = {
      id: 'nav-gallery',
      group: 'Overview',
      title: 'All 9 Data Analytics Projects',
      subtitle: 'Browse complete Level 1 & Level 2 interactive project suite',
      keywords: 'home gallery overview all projects',
      onSelect: onNavigateGallery,
    };

    const projects: CommandItem[] = ANALYTICS_PROJECTS.map((p) => ({
      id: `open-${p.id}`,
      group: p.level === 1 ? 'Level 1 Projects' : 'Level 2 Projects',
      title: `L${p.level} · Project 0${p.projectNumber} — ${p.title}`,
      subtitle: `${p.domain} · ${p.techStack.join(', ')}`,
      keywords: `${p.title} ${p.shortTitle} ${p.domain} ${p.techStack.join(' ')} level ${p.level}`,
      onSelect: () => onOpenProject(p.id),
    }));

    const exports: CommandItem[] = ANALYTICS_PROJECTS.map((p) => ({
      id: `exp-${p.id}`,
      group: 'Python Notebooks',
      title: `Download ${p.notebookFilename}`,
      subtitle: `Jupyter Notebook for ${p.shortTitle}`,
      keywords: `download ipynb python notebook ${p.title} ${p.shortTitle}`,
      onSelect: () => onExportNotebook(p),
    }));

    return [home, ...projects, ...exports];
  }, [onNavigateGallery, onOpenProject, onExportNotebook]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 10);
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].onSelect();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, activeIndex, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 px-4 pt-[12vh] backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to any Data Analytics project (Retail, KMeans, SMOTE, Fraud, Play Store, NLP)..."
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-500">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  No matching projects or notebooks for “{query}”.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {filtered.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => {
                            item.onSelect();
                            onClose();
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                            isActive ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {item.group === 'Overview' ? (
                              <LayoutGrid className="h-4 w-4 text-slate-400 shrink-0" />
                            ) : item.group === 'Python Notebooks' ? (
                              <Download className="h-4 w-4 text-blue-600 shrink-0" />
                            ) : (
                              <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">{item.title}</p>
                              <p className="truncate text-xs text-slate-500">{item.subtitle}</p>
                            </div>
                          </div>
                          <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap shrink-0">
                            {item.group}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
              <span>Use ↑ ↓ arrows and Enter to launch project</span>
              <span className="font-mono">Ctrl / ⌘ + K</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
