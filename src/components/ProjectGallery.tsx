import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Download, LayoutGrid, List } from 'lucide-react';
import { ANALYTICS_PROJECTS, AnalyticsProject } from '../data/projectsData';
import { AnimatedMetric, ProjectSparkline, SegmentedTabs } from './MotionPrimitives';

interface ProjectGalleryProps {
  onOpenProject: (projectId: string) => void;
  onExportNotebook: (project: AnalyticsProject) => void;
}

export function ProjectGallery({ onOpenProject, onExportNotebook }: ProjectGalleryProps) {
  const [levelFilter, setLevelFilter] = useState<'all' | '1' | '2'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return ANALYTICS_PROJECTS.filter((p) => {
      if (levelFilter !== 'all' && String(p.level) !== levelFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.domain.toLowerCase().includes(q) ||
          p.objective.toLowerCase().includes(q) ||
          p.techStack.some((s) => s.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [levelFilter, query]);

  const l1Count = filtered.filter((p) => p.level === 1).length;
  const l2Count = filtered.filter((p) => p.level === 2).length;

  return (
    <div className="space-y-8">
      {/* Editorial Portfolio Hero */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-blue-700">
              Data Analytics Project Portfolio · Level 1 & Level 2
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Nine End-to-End Data Analytics, Machine Learning & NLP Projects
            </h1>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              Every project runs live statistical, clustering, cleaning, regression, imbalanced classification, and NLP
              computations directly in your browser—complete with interactive charts, dataset tables, business insights,
              and downloadable Python notebooks.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-6 border-t border-slate-200 pt-5 lg:border-t-0 lg:pt-0">
            <div>
              <p className="text-xs text-slate-500">Showing</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                <AnimatedMetric value={filtered.length} />
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Level 1 · Core</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                <AnimatedMetric value={l1Count} />
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Level 2 · ML/NLP</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                <AnimatedMetric value={l2Count} />
              </p>
            </div>
          </div>
        </div>

        {/* Filter, Density & Search Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedTabs
              layoutId="gallery-level-pill"
              value={levelFilter}
              onChange={setLevelFilter}
              options={[
                { id: 'all', label: 'All Projects (9)' },
                { id: '1', label: 'Level 1 · Core (4)' },
                { id: '2', label: 'Level 2 · ML & NLP (5)' },
              ]}
            />

            <div className="hidden items-center gap-1 rounded-lg bg-slate-100 p-1 sm:inline-flex">
              {[
                { id: 'grid' as const, icon: LayoutGrid, label: 'Card grid' },
                { id: 'list' as const, icon: List, label: 'Compact list' },
              ].map((m) => {
                const Icon = m.icon;
                const active = viewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-label={m.label}
                    onClick={() => setViewMode(m.id)}
                    className={`relative rounded-md p-1.5 transition-colors ${
                      active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="gallery-density-pill"
                        transition={{ type: 'spring', stiffness: 480, damping: 35 }}
                        className="absolute inset-0 rounded-md bg-white shadow-xs"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, models, or libraries (SMOTE, KMeans, TF-IDF)..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 transition-colors focus:border-blue-600 focus:bg-white focus:outline-none sm:w-80"
          />
        </div>
      </motion.section>

      {/* Responsive Fluid Reflow Project Cards Grid / List */}
      <motion.div
        layout
        className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3'
            : 'grid grid-cols-1 gap-3'
        }
      >
        <AnimatePresence mode="popLayout">
          {filtered.map((project, idx) =>
            viewMode === 'grid' ? (
              <motion.article
                key={project.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.14 } }}
                transition={{
                  layout: { type: 'spring', stiffness: 360, damping: 32 },
                  opacity: { duration: 0.22, delay: idx * 0.03 },
                  y: { duration: 0.26, delay: idx * 0.03, ease: [0.16, 1, 0.3, 1] },
                }}
                whileHover={{ y: -4, transition: { type: 'spring', stiffness: 420, damping: 28 } }}
                whileTap={{ scale: 0.99 }}
                onClick={() => onOpenProject(project.id)}
                className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white p-5 sm:p-6 transition-shadow hover:border-blue-300 hover:shadow-md"
              >
                {/* Subtle animated top accent bar on hover */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-blue-700 transition-transform duration-200 ease-out group-hover:scale-x-100"
                />

                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-medium text-blue-700 whitespace-nowrap">
                      Level {project.level} · Project 0{project.projectNumber}
                    </span>
                    <span className="truncate text-right">{project.domain}</span>
                  </div>

                  <h2 className="mt-2.5 text-lg font-bold tracking-tight text-slate-900 transition-colors group-hover:text-blue-700">
                    {project.title}
                  </h2>

                  <p className="mt-2 text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {project.objective}
                  </p>

                  {/* Animated Domain Mini-Visual */}
                  <div className="mt-4 rounded-lg bg-slate-50/80 px-3 py-2 transition-colors group-hover:bg-blue-50/40">
                    <ProjectSparkline projectId={project.id} />
                  </div>

                  <div className="mt-4 border-t border-slate-100 pt-3.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="text-slate-500">{project.headlineMetricLabel}</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums text-right">
                        {project.headlineMetricValue}
                      </span>
                    </div>
                    <p className="mt-2 truncate text-[11px] text-slate-500">
                      {project.techStack.join(' · ')}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                    <span>Launch Project</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-1" />
                  </span>

                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onExportNotebook(project);
                    }}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>.ipynb</span>
                  </motion.button>
                </div>
              </motion.article>
            ) : (
              <motion.article
                key={project.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
                transition={{
                  layout: { type: 'spring', stiffness: 380, damping: 32 },
                  duration: 0.2,
                  delay: idx * 0.02,
                }}
                whileHover={{ x: 3, transition: { duration: 0.15 } }}
                onClick={() => onOpenProject(project.id)}
                className="group flex cursor-pointer flex-col gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 transition-colors hover:border-blue-300 hover:shadow-xs md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-blue-700">
                      Level {project.level} · Project 0{project.projectNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{project.domain}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-700">{project.headlineMetricValue}</span>
                  </div>
                  <h2 className="mt-1 text-base font-bold text-slate-900 transition-colors group-hover:text-blue-700">
                    {project.title}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{project.techStack.join(' · ')}</p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="hidden w-28 lg:block">
                    <ProjectSparkline projectId={project.id} />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onExportNotebook(project);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>.ipynb</span>
                  </button>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 whitespace-nowrap">
                    <span>Open</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </motion.article>
            )
          )}
        </AnimatePresence>

        {filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="col-span-full rounded-xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500"
          >
            No Data Analytics projects match “{query}”. Clear the search box to browse all 9 projects.
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
