import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import {
  DatasetMetadata,
  EmployeeRecord,
  REQUIRED_COLUMNS,
} from '../types/hr';

interface DataUploadPanelProps {
  meta: DatasetMetadata;
  filteredRecords: EmployeeRecord[];
  uploadError: string[];
  onFileSelected: (file: File) => void;
  onResetToBuiltIn: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

export const DataUploadPanel: React.FC<DataUploadPanelProps> = ({
  meta,
  filteredRecords,
  uploadError,
  onFileSelected,
  onResetToBuiltIn,
  fileInputRef,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const localDropRef = useRef<HTMLDivElement | null>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
    setPage(1);
  };

  const searchedRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return filteredRecords;
    return filteredRecords.filter(
      (r) =>
        r.Employee_ID.toLowerCase().includes(q) ||
        r.Department.toLowerCase().includes(q) ||
        r.Job_Level.toLowerCase().includes(q) ||
        r.Location.toLowerCase().includes(q) ||
        r.Exit_Reason.toLowerCase().includes(q)
    );
  }, [filteredRecords, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(searchedRecords.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = searchedRecords.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <section aria-labelledby="dataset-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="dataset-heading" className="font-display text-xl font-bold text-[#0B1426]">
            Dataset Management & CSV / Excel Upload
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Upload your primary <span className="font-mono-tabular text-xs font-semibold text-slate-800">Employee_Data.csv</span> or Excel workbook (<span className="font-mono-tabular text-xs">.xlsx / .xls</span>). All 21 schema columns and data types are validated automatically.
          </p>
        </div>

        {!meta.isBuiltIn && (
          <button
            type="button"
            onClick={onResetToBuiltIn}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 min-h-[40px] text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Restore Employee_Data.csv (1,200 rows)</span>
          </button>
        )}
      </div>

      {/* Upload Dropzone Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div
          ref={localDropRef}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-blue-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="sr-only"
            id="employee-file-upload"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B1426] text-white">
            <Upload className="h-5 w-5" />
          </div>

          <h3 className="mt-3 font-display text-base font-bold text-[#0B1426]">
            Drop Employee_Data.csv or Excel file here
          </h3>
          <p className="mt-1 text-xs text-slate-600 max-w-xl mx-auto">
            Supports UTF-8 CSV and Excel (.xlsx, .xls). Once uploaded, your dataset immediately becomes the primary source of truth across KPIs, charts, answers, and exports.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-5 py-2.5 min-h-[42px] text-xs font-semibold text-white transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <FileSpreadsheet className="h-4 w-4 shrink-0" />
              <span>Select CSV or Excel File</span>
            </button>
          </div>
        </div>

        {/* Validation Errors */}
        {uploadError.length > 0 && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-semibold">Upload Validation Error</div>
                {uploadError.map((err, i) => (
                  <p key={i} className="text-xs leading-relaxed text-red-800">
                    {err}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Active Dataset Status & Warnings */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" />
            <span>
              Loaded <strong className="text-slate-900">{meta.sourceName}</strong> ·{' '}
              <span className="font-mono-tabular">{meta.totalRows.toLocaleString()}</span> records · 21 validated columns
            </span>
          </div>
          <span className="text-slate-500">Updated {meta.loadedAt}</span>
        </div>

        {meta.warnings.length > 0 && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 space-y-1">
            <div className="font-semibold">Data Quality Notes (Missing Data Handled)</div>
            {meta.warnings.map((w, idx) => (
              <p key={idx}>{w}</p>
            ))}
          </div>
        )}

        {/* Expected Schema Reference */}
        <details className="mt-4 text-xs text-slate-600">
          <summary className="cursor-pointer font-semibold text-slate-700 hover:text-blue-700 select-none">
            View 21 Required Schema Columns
          </summary>
          <div className="mt-2 font-mono-tabular text-[11px] leading-relaxed text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
            {REQUIRED_COLUMNS.join(', ')}
          </div>
        </details>
      </div>

      {/* Filtered Dataset Preview Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1426]">
              Filtered Workforce Records Preview
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Aggregate audit view ({searchedRecords.length.toLocaleString()} matching records) · For statistical inspection only
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, dept, location..."
              aria-label="Search filtered employee records"
              className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-blue-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-[#0B1426] text-white text-xs font-semibold">
                <th className="py-2.5 px-3">ID</th>
                <th className="py-2.5 px-3">Department</th>
                <th className="py-2.5 px-3">Job Level</th>
                <th className="py-2.5 px-3">Location</th>
                <th className="py-2.5 px-3">Work Mode</th>
                <th className="py-2.5 px-3 text-right">Tenure (Yrs)</th>
                <th className="py-2.5 px-3 text-right">CTC (Lakh)</th>
                <th className="py-2.5 px-3">Overtime</th>
                <th className="py-2.5 px-3 text-right">Perf</th>
                <th className="py-2.5 px-3">Attrition</th>
                <th className="py-2.5 px-3">Exit Type</th>
                <th className="py-2.5 px-3">Exit Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-8 text-center text-slate-500">
                    No records match the current filters or search query.
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => (
                  <tr key={`${row.Employee_ID}-${idx}`} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-3 font-mono-tabular font-medium text-slate-900">
                      {row.Employee_ID}
                    </td>
                    <td className="py-2.5 px-3">{row.Department}</td>
                    <td className="py-2.5 px-3">{row.Job_Level}</td>
                    <td className="py-2.5 px-3">{row.Location}</td>
                    <td className="py-2.5 px-3">{row.Work_Mode}</td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular">
                      {row.Tenure_Years !== null ? row.Tenure_Years.toFixed(1) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular">
                      {row.Annual_CTC_Lakh !== null ? row.Annual_CTC_Lakh.toFixed(2) : '—'}
                    </td>
                    <td className="py-2.5 px-3">{row.Overtime}</td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular">
                      {row.Performance_Rating ?? '—'}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-semibold ${
                        row.Attrition === 'Yes' ? 'text-purple-700' : 'text-slate-600'
                      }`}
                    >
                      {row.Attrition}
                    </td>
                    <td className="py-2.5 px-3">{row.Exit_Type || '—'}</td>
                    <td className="py-2.5 px-3">{row.Exit_Reason || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="tabular-nums">
            Page {safePage} of {totalPages} · Showing {pageRows.length} rows
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 min-h-[36px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 min-h-[36px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
