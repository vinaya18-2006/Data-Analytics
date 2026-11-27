import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, ChevronDown, Download, FileText } from 'lucide-react';
import { ANALYTICS_PROJECTS, AnalyticsProject } from '../data/projectsData';
import {
  downloadTextFile,
  generateProjectNotebookJSON,
  generateProjectReportMarkdown,
} from '../utils/exportGenerators';
import {
  CustomerSegmentationLab,
  DataCleaningLab,
  RetailSalesLab,
  SentimentAnalysisLab,
} from './labs/Level1Labs';
import {
  AutocompleteLab,
  FraudDetectionLab,
  HousePriceLab,
  PlayStoreLab,
  WineQualityLab,
} from './labs/Level2Labs';

interface ProjectWorkspaceProps {
  project: AnalyticsProject;
  onSelectProject: (projectId: string) => void;
  onBackToGallery: () => void;
  onNotify: (title: string, detail?: string) => void;
}

export function ProjectWorkspace({
  project,
  onSelectProject,
  onBackToGallery,
  onNotify,
}: ProjectWorkspaceProps) {
  const [scopeExpanded, setScopeExpanded] = useState(false);

  const idx = ANALYTICS_PROJECTS.findIndex((p) => p.id === project.id);
  const prevProject = idx > 0 ? ANALYTICS_PROJECTS[idx - 1] : null;
  const nextProject = idx < ANALYTICS_PROJECTS.length - 1 ? ANALYTICS_PROJECTS[idx + 1] : null;

  const handleDownloadNotebook = () => {
    downloadTextFile(
      project.notebookFilename,
      generateProjectNotebookJSON(project),
      'application/x-ipynb+json'
    );
    onNotify(`Downloaded ${project.notebookFilename}`, 'Runnable Python Jupyter Notebook exported.');
  };

  const handleDownloadReport = () => {
    downloadTextFile(
      project.reportFilename,
      generateProjectReportMarkdown(project),
      'text/markdown'
    );
    onNotify(`Downloaded ${project.reportFilename}`, 'Markdown analytical report exported.');
  };

  const renderProjectApp = () => {
    switch (project.id) {
      case 'l1-p1-retail-eda':
        return <RetailSalesLab />;
      case 'l1-p2-customer-seg':
        return <CustomerSegmentationLab />;
      case 'l1-p3-data-cleaning':
        return <DataCleaningLab />;
      case 'l1-p4-sentiment':
        return <SentimentAnalysisLab />;
      case 'l2-p1-house-prices':
        return <HousePriceLab />;
      case 'l2-p2-wine-quality':
        return <WineQualityLab />;
      case 'l2-p3-fraud-detection':
        return <FraudDetectionLab />;
      case 'l2-p4-play-store':
        return <PlayStoreLab />;
      case 'l2-p5-autocomplete':
        return <AutocompleteLab />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Standalone Project Header Card */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={onBackToGallery}
                className="font-medium text-slate-600 transition-colors hover:text-slate-900"
              >
                All Projects
              </button>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-blue-700">
                Level {project.level} · Project 0{project.projectNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span>{project.domain}</span>
            </div>

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {project.title}
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{project.objective}</p>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="font-medium text-slate-700">{project.techStack.join(' · ')}</span>
              <span aria-hidden="true">|</span>
              <span>{project.datasetSummary}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleDownloadNotebook}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download .ipynb</span>
            </motion.button>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleDownloadReport}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Export Report (.md)</span>
            </motion.button>
          </div>
        </div>

        {/* Collapsible Analytical Methodology Drawer */}
        <div className="mt-5 border-t border-slate-100 pt-3.5">
          <button
            type="button"
            onClick={() => setScopeExpanded((s) => !s)}
            className="flex w-full items-center justify-between text-left text-xs font-medium text-slate-600 transition-colors hover:text-slate-900"
          >
            <span>Analytical Scope & Pipeline Modules ({project.deliverables.length} components included)</span>
            <motion.span
              animate={{ rotate: scopeExpanded ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </motion.span>
          </button>

          <AnimatePresence initial={false}>
            {scopeExpanded && (
              <motion.ul
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {project.deliverables.map((d, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                      <span className="font-mono text-[11px] font-semibold text-blue-700 tabular-nums">
                        0{i + 1}.
                      </span>
                      <span>{d}</span>
                    </li>
                  ))}
                </div>
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </motion.section>

      {/* Main Live Interactive Project Application */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.06, duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        {renderProjectApp()}
      </motion.section>

      {/* Responsive Animated Executive Findings Cards */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Key Findings & Actionable Recommendations</h2>
          <p className="text-xs text-slate-500">
            Executive takeaways synthesized from exploratory metrics, model diagnostics, and feature analysis.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {project.conclusions.map((item, i) => (
            <motion.article
              key={i}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ delay: i * 0.06, duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 28 } }}
              className="rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:border-blue-300 hover:shadow-sm"
            >
              <span className="font-mono text-xs font-semibold text-blue-700">Finding 0{i + 1}</span>
              <p className="mt-2 text-xs text-slate-700 leading-relaxed">{item}</p>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Responsive Sequential Project Navigation Cards */}
      <nav
        aria-label="Project sequence navigation"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {prevProject ? (
          <motion.button
            whileHover={{ x: -2 }}
            whileTap={{ scale: 0.99 }}
            type="button"
            onClick={() => onSelectProject(prevProject.id)}
            className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-left transition-colors hover:border-blue-300 hover:shadow-xs"
          >
            <ArrowLeft className="h-4 w-4 text-slate-400 transition-transform group-hover:-translate-x-1 shrink-0" />
            <div className="min-w-0">
              <span className="block text-[11px] text-slate-400">Previous Project</span>
              <span className="block truncate text-xs font-semibold text-slate-900">
                L{prevProject.level} · P0{prevProject.projectNumber}: {prevProject.shortTitle}
              </span>
            </div>
          </motion.button>
        ) : (
          <motion.button
            whileHover={{ x: -2 }}
            type="button"
            onClick={onBackToGallery}
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-left text-xs font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4 text-slate-400 shrink-0" />
            <span>Back to All 9 Projects</span>
          </motion.button>
        )}

        {nextProject ? (
          <motion.button
            whileHover={{ x: 2 }}
            whileTap={{ scale: 0.99 }}
            type="button"
            onClick={() => onSelectProject(nextProject.id)}
            className="group flex items-center justify-end gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-right transition-colors hover:border-blue-300 hover:shadow-xs"
          >
            <div className="min-w-0">
              <span className="block text-[11px] text-slate-400">Next Project</span>
              <span className="block truncate text-xs font-semibold text-blue-700">
                L{nextProject.level} · P0{nextProject.projectNumber}: {nextProject.shortTitle}
              </span>
            </div>
            <ArrowRight className="h-4 w-4 text-blue-700 transition-transform group-hover:translate-x-1 shrink-0" />
          </motion.button>
        ) : (
          <motion.button
            whileHover={{ x: 2 }}
            type="button"
            onClick={onBackToGallery}
            className="flex items-center justify-end gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-right text-xs font-semibold text-blue-700 hover:border-blue-300"
          >
            <span>Return to Project Portfolio</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </motion.button>
        )}
      </nav>
    </div>
  );
}
