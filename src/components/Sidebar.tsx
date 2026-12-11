import React from 'react';
import {
  Award,
  BookOpen,
  Building2,
  CheckSquare,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  PieChart,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { DatasetMetadata } from '../types/hr';

export type NavSectionId =
  | 'overview'
  | 'attrition-analysis'
  | 'department-analysis'
  | 'employee-insights'
  | 'high-performer'
  | 'business-story'
  | 'recommendations'
  | 'dataset';

interface SidebarProps {
  activeSection: NavSectionId;
  onNavigate: (id: NavSectionId) => void;
  meta: DatasetMetadata;
  reportingPeriod: string;
  filteredCount: number;
  onTriggerUpload: () => void;
  onDownloadStoryPdf: () => void;
  onExportFilteredCsv: () => void;
  onExportSummaryCsv: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'attrition-analysis', label: 'Attrition Analysis', icon: PieChart },
  { id: 'department-analysis', label: 'Department Analysis', icon: Building2 },
  { id: 'employee-insights', label: 'Employee Insights', icon: SlidersHorizontal },
  { id: 'high-performer', label: 'High Performer Analysis', icon: Award },
  { id: 'business-story', label: 'Business Story', icon: BookOpen },
  { id: 'recommendations', label: 'Recommendations', icon: CheckSquare },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onNavigate,
  meta,
  reportingPeriod,
  filteredCount,
  onTriggerUpload,
  onDownloadStoryPdf,
  onExportFilteredCsv,
  onExportSummaryCsv,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleSelect = (id: NavSectionId) => {
    onNavigate(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0A1324] text-white border-r border-slate-800/80">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-6 py-6 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shrink-0 font-display text-sm font-extrabold tracking-tight text-white shadow-sm">
            AL
          </div>
          <div className="min-w-0">
            <div className="font-display text-base font-bold tracking-tight text-white truncate">
              AttritionLens
            </div>
            <div className="text-[11px] text-blue-200/80 truncate">
              HR Attrition Story Desk
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-blue-400"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Dashboard sections" className="flex-1 overflow-y-auto px-3.5 py-5 space-y-1">
        <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-400">
          Analytics Desk
        </div>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`group w-full flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-lg text-sm font-medium transition-all duration-200 text-left focus-visible:outline-2 focus-visible:outline-blue-400 ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/30 to-purple-600/25 text-white border border-blue-400/35 shadow-sm'
                  : 'text-slate-300 hover:bg-white/6 hover:text-white border border-transparent'
              }`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors duration-200 shrink-0 ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/5 text-slate-400 group-hover:bg-white/10 group-hover:text-blue-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        {/* Dataset & Audit Anchor + Metadata */}
        <div className="mt-5 pt-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => handleSelect('dataset')}
            className={`group w-full flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-lg text-sm font-medium transition-all duration-200 text-left focus-visible:outline-2 focus-visible:outline-blue-400 ${
              activeSection === 'dataset'
                ? 'bg-gradient-to-r from-blue-600/30 to-purple-600/25 text-white border border-blue-400/35'
                : 'text-slate-300 hover:bg-white/6 hover:text-white border border-transparent'
            }`}
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors duration-200 shrink-0 ${
                activeSection === 'dataset'
                  ? 'bg-purple-600 text-white'
                  : 'bg-white/5 text-slate-400 group-hover:bg-white/10 group-hover:text-purple-300'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
            </span>
            <span className="truncate">Dataset & Audit</span>
          </button>

          <div className="px-3 pt-2 text-xs space-y-1 text-slate-400">
            <div className="font-medium text-slate-200 truncate" title={meta.sourceName}>
              {meta.sourceName}
            </div>
            <div className="tabular-nums">
              {filteredCount.toLocaleString()} of {meta.totalRows.toLocaleString()} records
            </div>
            <div className="text-blue-300/90 truncate">{reportingPeriod}</div>
          </div>
        </div>
      </nav>

      {/* Action Footer */}
      <div className="p-4 border-t border-white/10 space-y-2 bg-[#070E1C]">
        <button
          type="button"
          onClick={onTriggerUpload}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white transition-all duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-300"
        >
          <Upload className="h-4 w-4 shrink-0" />
          <span>Upload Dataset</span>
        </button>

        <button
          type="button"
          onClick={onDownloadStoryPdf}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white transition-all duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-purple-300"
        >
          <FileText className="h-4 w-4 shrink-0" />
          <span>Download Story PDF</span>
        </button>

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            onClick={onExportFilteredCsv}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 py-2 min-h-[40px] text-xs font-medium text-slate-200 transition-colors duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-300"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>Data CSV</span>
          </button>
          <button
            type="button"
            onClick={onExportSummaryCsv}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 py-2 min-h-[40px] text-xs font-medium text-slate-200 transition-colors duration-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-300"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
            <span>Summary</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block lg:w-64 xl:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
