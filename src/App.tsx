import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Download, LayoutGrid, Menu, Search, X } from 'lucide-react';
import { ANALYTICS_PROJECTS, AnalyticsProject } from './data/projectsData';
import { ProjectGallery } from './components/ProjectGallery';
import { ProjectWorkspace } from './components/ProjectWorkspace';
import { CommandPalette } from './components/CommandPalette';
import { ToastNotice, ToastStack } from './components/ToastStack';
import { downloadTextFile, generateProjectNotebookJSON } from './utils/exportGenerators';

type ActiveRoute = { view: 'gallery' } | { view: 'project'; projectId: string };

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>({ view: 'gallery' });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pushToast = useCallback((title: string, detail?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, detail }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const exportNotebook = useCallback(
    (project: AnalyticsProject) => {
      downloadTextFile(
        project.notebookFilename,
        generateProjectNotebookJSON(project),
        'application/x-ipynb+json'
      );
      pushToast(`Exported ${project.notebookFilename}`, `Python Jupyter Notebook for ${project.shortTitle}`);
    },
    [pushToast]
  );

  const navigateTo = useCallback((next: ActiveRoute) => {
    setRoute(next);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeProject =
    route.view === 'project'
      ? ANALYTICS_PROJECTS.find((p) => p.id === route.projectId) ?? ANALYTICS_PROJECTS[0]
      : null;

  const level1Projects = ANALYTICS_PROJECTS.filter((p) => p.level === 1);
  const level2Projects = ANALYTICS_PROJECTS.filter((p) => p.level === 2);

  const routeKey = route.view === 'project' ? `project-${route.projectId}` : 'gallery';

  const breadcrumbText = activeProject
    ? `Projects / Level ${activeProject.level} / 0${activeProject.projectNumber} · ${activeProject.shortTitle}`
    : 'Data Analytics Suite / All 9 Projects';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5">
        <button
          type="button"
          onClick={() => navigateTo({ view: 'gallery' })}
          className="text-left font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap"
        >
          Data Analytics Suite
        </button>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="rounded-md p-1 text-slate-500 hover:text-slate-900 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <button
            type="button"
            onClick={() => navigateTo({ view: 'gallery' })}
            className={`relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              route.view === 'gallery'
                ? 'text-blue-700'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {route.view === 'gallery' && (
              <motion.span
                layoutId="sidebar-project-active"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute inset-0 rounded-lg bg-blue-50"
              />
            )}
            <LayoutGrid className="relative z-10 h-4 w-4 shrink-0" />
            <span className="relative z-10">All Projects (9)</span>
          </button>
        </div>

        {/* Level 1 Projects */}
        <div>
          <p className="px-3 text-xs font-semibold text-slate-400">Level 1 · Core Analytics</p>
          <div className="mt-1.5 space-y-0.5">
            {level1Projects.map((p) => {
              const active = route.view === 'project' && route.projectId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigateTo({ view: 'project', projectId: p.id })}
                  className={`relative flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active ? 'text-blue-700' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-project-active"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-lg bg-blue-50"
                    />
                  )}
                  <span className="relative z-10 font-mono text-slate-400">0{p.projectNumber}</span>
                  <span className="relative z-10 truncate">{p.shortTitle}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Level 2 Projects */}
        <div>
          <p className="px-3 text-xs font-semibold text-slate-400">Level 2 · Machine Learning & NLP</p>
          <div className="mt-1.5 space-y-0.5">
            {level2Projects.map((p) => {
              const active = route.view === 'project' && route.projectId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => navigateTo({ view: 'project', projectId: p.id })}
                  className={`relative flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active ? 'text-blue-700' : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-project-active"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 rounded-lg bg-blue-50"
                    />
                  )}
                  <span className="relative z-10 font-mono text-slate-400">0{p.projectNumber}</span>
                  <span className="relative z-10 truncate">{p.shortTitle}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="border-t border-slate-200 px-4 py-3 text-[11px] text-slate-500">
        9 Interactive Projects · Python + Live Browser Analytics
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-slate-50 text-slate-900">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block lg:sticky lg:top-0 lg:h-screen">
          {sidebarContent}
        </aside>

        {/* Animated Mobile Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="fixed inset-0 bg-slate-900/40"
                onClick={() => setMobileNavOpen(false)}
                aria-hidden="true"
              />
              <motion.div
                initial={{ x: -288 }}
                animate={{ x: 0 }}
                exit={{ x: -288 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 w-72 max-w-[82vw] border-r border-slate-200 bg-white"
              >
                {sidebarContent}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-8 border-b border-slate-200 bg-white px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="Open project menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="truncate text-xs font-medium text-slate-600 sm:text-sm">
                {breadcrumbText}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900 whitespace-nowrap shrink-0"
              >
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <span className="hidden sm:inline">Switch Project</span>
                <kbd className="hidden rounded border border-slate-200 bg-white px-1 font-mono text-[10px] text-slate-400 sm:inline">
                  ⌘K
                </kbd>
              </button>

              {activeProject && (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => exportNotebook(activeProject)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export .ipynb</span>
                </motion.button>
              )}
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={routeKey}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {route.view === 'gallery' && (
                  <ProjectGallery
                    onOpenProject={(projectId) => navigateTo({ view: 'project', projectId })}
                    onExportNotebook={exportNotebook}
                  />
                )}

                {route.view === 'project' && activeProject && (
                  <ProjectWorkspace
                    key={activeProject.id}
                    project={activeProject}
                    onSelectProject={(projectId) => navigateTo({ view: 'project', projectId })}
                    onBackToGallery={() => navigateTo({ view: 'gallery' })}
                    onNotify={pushToast}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          onNavigateGallery={() => navigateTo({ view: 'gallery' })}
          onOpenProject={(projectId) => navigateTo({ view: 'project', projectId })}
          onExportNotebook={exportNotebook}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
  );
}
