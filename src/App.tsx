import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, FileText, Menu, Upload } from 'lucide-react';
import { AttritionStorySection } from './components/AttritionStorySection';
import { BusinessQuestionsSection } from './components/BusinessQuestionsSection';
import {
  AttritionAnalysisSection,
  DepartmentAnalysisSection,
} from './components/ChartsSection';
import { DataUploadPanel } from './components/DataUploadPanel';
import { DriverDeepDiveSection } from './components/DriverDeepDiveSection';
import { FilterBar } from './components/FilterBar';
import { HighPerformerSection } from './components/HighPerformerSection';
import { KpiGrid } from './components/KpiGrid';
import { RecommendationsSection } from './components/RecommendationsSection';
import { NavSectionId, Sidebar } from './components/Sidebar';
import { DatasetMetadata, EmployeeRecord, FilterState } from './types/hr';
import {
  applyFilters,
  computeAnalytics,
  DEFAULT_FILTERS,
  extractFilterOptions,
  filterWorkforceCohort,
} from './utils/analyticsEngine';
import {
  exportBusinessStoryPdf,
  exportDashboardSummaryCsv,
  exportFilteredEmployeesCsv,
} from './utils/exportUtils';
import { parseEmployeeBuffer, parseEmployeeFile } from './utils/fileParser';

const PRIMARY_CSV_PATH = '/assets/aistudio/Employee_Data_44ac881b.csv';

const SECTION_ORDER: NavSectionId[] = [
  'overview',
  'attrition-analysis',
  'department-analysis',
  'employee-insights',
  'high-performer',
  'business-story',
  'recommendations',
  'dataset',
];

function formatCurrentTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const [records, setRecords] = useState<EmployeeRecord[]>([]);
  const [isLoadingInitial, setIsLoadingInitial] = useState<boolean>(true);
  const [meta, setMeta] = useState<DatasetMetadata>({
    sourceName: 'Employee_Data.csv',
    isBuiltIn: true,
    totalRows: 0,
    warnings: [],
    loadedAt: formatCurrentTime(),
  });
  const [uploadError, setUploadError] = useState<string[]>([]);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadPrimaryDataset = useCallback(async () => {
    setIsLoadingInitial(true);
    try {
      const response = await fetch(PRIMARY_CSV_PATH);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} while loading Employee_Data.csv`);
      }
      const buffer = await response.arrayBuffer();
      const parsed = parseEmployeeBuffer(buffer, 'Employee_Data.csv');
      if (!parsed.success) {
        setUploadError(parsed.errors);
        setRecords([]);
      } else {
        setUploadError([]);
        setRecords(parsed.records);
        setFilters(DEFAULT_FILTERS);
        setMeta({
          sourceName: 'Employee_Data.csv',
          isBuiltIn: true,
          totalRows: parsed.records.length,
          warnings: parsed.warnings,
          loadedAt: formatCurrentTime(),
        });
      }
    } catch (err) {
      setUploadError([
        `Unable to load Employee_Data.csv automatically (${err instanceof Error ? err.message : 'Network error'}). Use "Upload Dataset" to load your file.`,
      ]);
    } finally {
      setIsLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    void loadPrimaryDataset();
  }, [loadPrimaryDataset]);

  // Sync sidebar active highlight while scrolling
  useEffect(() => {
    if (isLoadingInitial) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const id = visible[0].target.id.replace('section-', '') as NavSectionId;
          if (SECTION_ORDER.includes(id)) {
            setActiveSection(id);
          }
        }
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: 0.05 }
    );

    SECTION_ORDER.forEach((sec) => {
      const el = document.getElementById(`section-${sec}`);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [isLoadingInitial]);

  const filterOptions = useMemo(() => extractFilterOptions(records), [records]);

  const cohortRecords = useMemo(
    () => filterWorkforceCohort(records, filters),
    [records, filters]
  );

  const filteredRecords = useMemo(
    () => applyFilters(records, filters),
    [records, filters]
  );

  const analytics = useMemo(
    () => computeAnalytics(cohortRecords, filters),
    [cohortRecords, filters]
  );

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleNavigate = (sectionId: NavSectionId) => {
    setActiveSection(sectionId);
    const el = document.getElementById(`section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleTriggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (file: File) => {
    const result = await parseEmployeeFile(file);
    if (!result.success) {
      setUploadError(result.errors);
      handleNavigate('dataset');
      return;
    }

    setUploadError([]);
    setRecords(result.records);
    setFilters(DEFAULT_FILTERS);
    setMeta({
      sourceName: result.fileName,
      isBuiltIn: false,
      totalRows: result.records.length,
      warnings: result.warnings,
      loadedAt: formatCurrentTime(),
    });
  };

  const handleResetToPrimary = () => {
    void loadPrimaryDataset();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar Navigation */}
      <Sidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        meta={meta}
        reportingPeriod={analytics.kpis.reportingPeriod}
        filteredCount={filteredRecords.length}
        onTriggerUpload={handleTriggerUpload}
        onDownloadStoryPdf={() => exportBusinessStoryPdf(analytics, filters, meta)}
        onExportFilteredCsv={() => exportFilteredEmployeesCsv(filteredRecords)}
        onExportSummaryCsv={() => exportDashboardSummaryCsv(analytics, filters, meta)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Executive Header */}
        <header className="bg-[#0A1324] text-white border-b border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 text-white hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-blue-400"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                  AttritionLens – HR Attrition Story Desk
                </h1>
                <p className="mt-0.5 text-sm text-blue-200">
                  Turning employee data into smarter retention decisions.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => exportBusinessStoryPdf(analytics, filters, meta)}
                className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-300"
              >
                <FileText className="h-4 w-4 shrink-0 text-purple-300" />
                <span>Export Story PDF</span>
              </button>
              <button
                type="button"
                onClick={handleTriggerUpload}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white transition-all duration-200 shadow-xs whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-300"
              >
                <Upload className="h-4 w-4 shrink-0" />
                <span>Upload Dataset (CSV / Excel)</span>
              </button>
            </div>
          </div>

          {/* Reporting-Period & Active Source Metadata Bar */}
          <div className="border-t border-white/10 bg-[#080F1D]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5 font-medium text-white">
                  <Calendar className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                  <span>Reporting Period: {analytics.kpis.reportingPeriod}</span>
                </span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>Source: {meta.sourceName}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono-tabular">
                  {records.length.toLocaleString()} employee records
                </span>
              </div>
              <div className="text-slate-400">
                Updated {meta.loadedAt}
              </div>
            </div>
          </div>
        </header>

        {/* Dashboard Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
          {/* Upload Error Banner at Top if File Failed */}
          {uploadError.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-900 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <span className="font-semibold">Dataset notice: </span>
                <span>{uploadError[0]}</span>
              </div>
              <button
                type="button"
                onClick={() => setUploadError([])}
                className="text-xs font-semibold text-red-700 hover:text-red-900 underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {isLoadingInitial ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              Loading and validating Employee_Data.csv...
            </div>
          ) : (
            <>
              {/* 1. Overview */}
              <div id="section-overview" className="scroll-mt-6 space-y-5">
                <FilterBar
                  filters={filters}
                  options={filterOptions}
                  onChange={handleFilterChange}
                  onReset={handleResetFilters}
                  cohortCount={cohortRecords.length}
                  filteredCount={filteredRecords.length}
                  totalCount={records.length}
                />
                <KpiGrid kpis={analytics.kpis} />
              </div>

              {/* 2. Attrition Analysis */}
              <div id="section-attrition-analysis" className="scroll-mt-6">
                <AttritionAnalysisSection analytics={analytics} />
              </div>

              {/* 3. Department Analysis */}
              <div id="section-department-analysis" className="scroll-mt-6">
                <DepartmentAnalysisSection analytics={analytics} />
              </div>

              {/* 4. Employee Insights */}
              <div id="section-employee-insights" className="scroll-mt-6">
                <DriverDeepDiveSection analytics={analytics} />
              </div>

              {/* 5. High Performer Analysis */}
              <div id="section-high-performer" className="scroll-mt-6">
                <HighPerformerSection analytics={analytics} />
              </div>

              {/* 6. Business Story (Sections 1–3) */}
              <div id="section-business-story" className="scroll-mt-6">
                <AttritionStorySection
                  story={analytics.story}
                  onDownloadStoryPdf={() => exportBusinessStoryPdf(analytics, filters, meta)}
                  onExportFilteredCsv={() => exportFilteredEmployeesCsv(filteredRecords)}
                  onExportSummaryCsv={() => exportDashboardSummaryCsv(analytics, filters, meta)}
                />
              </div>

              {/* 7. Recommendations & Management Takeaway (Sections 4–5) + Business Questions */}
              <div id="section-recommendations" className="scroll-mt-6 space-y-8">
                <RecommendationsSection story={analytics.story} />
                <BusinessQuestionsSection questions={analytics.questions} />
              </div>

              {/* Dataset Upload & Audit Table */}
              <div id="section-dataset" className="scroll-mt-6">
                <DataUploadPanel
                  meta={meta}
                  filteredRecords={filteredRecords}
                  uploadError={uploadError}
                  onFileSelected={handleFileSelected}
                  onResetToBuiltIn={handleResetToPrimary}
                  fileInputRef={fileInputRef}
                />
              </div>
            </>
          )}
        </main>

        {/* Quiet Academic Project Footer */}
        <footer className="border-t border-slate-200 bg-white mt-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <span>
              AttritionLens – HR Attrition Story Desk · Bennett University BBA Semester 5 Business Storytelling (MBBA3070L)
            </span>
            <span>
              Aggregate statistical insights only · Associations do not imply causation
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
