import React from 'react';
import { BookOpen, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { AttritionStory } from '../types/hr';

interface AttritionStorySectionProps {
  story: AttritionStory;
  onDownloadStoryPdf: () => void;
  onExportFilteredCsv: () => void;
  onExportSummaryCsv: () => void;
}

export const AttritionStorySection: React.FC<AttritionStorySectionProps> = ({
  story,
  onDownloadStoryPdf,
  onExportFilteredCsv,
  onExportSummaryCsv,
}) => {
  return (
    <section
      aria-labelledby="story-heading"
      className="bg-[#0A1324] text-white border border-slate-800 rounded-xl overflow-hidden shadow-sm"
    >
      {/* Top Executive Header */}
      <div className="p-6 sm:p-8 border-b border-white/10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 max-w-3xl">
            <span className="h-10 w-10 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shrink-0 mt-0.5">
              <BookOpen className="h-5 w-5 text-white" />
            </span>
            <div>
              <div className="text-xs font-semibold tracking-wider text-blue-300">
                Executive Narrative · Live Filter Synthesis
              </div>
              <h2
                id="story-heading"
                className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
              >
                THE ATTRITION STORY
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onDownloadStoryPdf}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-300"
            >
              <FileText className="h-4 w-4 shrink-0" />
              <span>Download Business Story (PDF)</span>
            </button>
            <button
              type="button"
              onClick={onExportSummaryCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 px-3.5 py-2.5 min-h-[42px] text-xs font-medium text-white transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-300"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0" />
              <span>Export Summary CSV</span>
            </button>
            <button
              type="button"
              onClick={onExportFilteredCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 px-3.5 py-2.5 min-h-[42px] text-xs font-medium text-white transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-300"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>Export Filtered Data CSV</span>
            </button>
          </div>
        </div>

        {/* 1. Headline Finding */}
        <div className="mt-6 rounded-xl bg-gradient-to-r from-blue-950/90 to-purple-950/80 border border-blue-400/25 p-5 sm:p-6">
          <div className="text-xs font-semibold tracking-wide text-purple-300">
            1. HEADLINE FINDING
          </div>
          <p className="mt-1.5 font-display text-lg sm:text-xl font-semibold text-white leading-snug text-balance tabular-nums">
            {story.headlineFinding}
          </p>
        </div>
      </div>

      {/* A. Context & B. Insight */}
      <div className="divide-y divide-white/10">
        <div className="p-6 sm:p-8">
          <h3 className="font-display text-sm font-bold tracking-wide text-blue-300">
            A. CONTEXT
          </h3>
          <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-slate-200 tabular-nums">
            {story.context}
          </p>
        </div>

        <div className="p-6 sm:p-8">
          <h3 className="font-display text-sm font-bold tracking-wide text-purple-300">
            B. INSIGHT
          </h3>
          <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-slate-200 tabular-nums">
            {story.insight}
          </p>

          {story.insightHighlights.length > 0 && (
            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
              {story.insightHighlights.map((item) => {
                const colonIdx = item.indexOf(':');
                const hasLabel = colonIdx > 0 && colonIdx < 36;
                const label = hasLabel ? item.slice(0, colonIdx) : '';
                const detail = hasLabel ? item.slice(colonIdx + 1).trim() : item;
                return (
                  <div
                    key={item}
                    className="rounded-lg border border-white/10 bg-white/[0.04] px-4 py-3 text-xs sm:text-[13px] leading-relaxed text-slate-200 tabular-nums transition-colors duration-200 hover:border-blue-400/35 hover:bg-white/[0.06]"
                  >
                    {hasLabel && (
                      <span className="font-semibold text-blue-200">{label}: </span>
                    )}
                    <span>{detail}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
