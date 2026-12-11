import React from 'react';
import { RotateCcw } from 'lucide-react';
import { FilterOptions, FilterState } from '../types/hr';

interface FilterBarProps {
  filters: FilterState;
  options: FilterOptions;
  onChange: (key: keyof FilterState, value: string) => void;
  onReset: () => void;
  cohortCount: number;
  filteredCount: number;
  totalCount: number;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  options,
  onChange,
  onReset,
  cohortCount,
  filteredCount,
  totalCount,
}) => {
  const hasActiveFilter = Object.values(filters).some((v) => v !== 'All');
  const isExitFiltered = filters.exitType !== 'All';

  const filterConfigs: Array<{
    key: keyof FilterState;
    label: string;
    items: string[];
  }> = [
    { key: 'department', label: 'Department', items: options.departments },
    { key: 'jobLevel', label: 'Job Level', items: options.jobLevels },
    { key: 'location', label: 'Location', items: options.locations },
    { key: 'workMode', label: 'Work Mode', items: options.workModes },
    { key: 'overtime', label: 'Overtime', items: options.overtimes },
    { key: 'exitType', label: 'Exit Type', items: options.exitTypes },
  ];

  return (
    <section
      aria-label="Workforce Filters"
      className="bg-white border border-slate-200 rounded-xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Interactive Workforce Filters
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {isExitFiltered
              ? `Workforce cohort: ${cohortCount.toLocaleString()} of ${totalCount.toLocaleString()} employees · Counting ${filters.exitType} exits (${filteredCount.toLocaleString()} exits)`
              : `Showing ${filteredCount.toLocaleString()} of ${totalCount.toLocaleString()} employee records${hasActiveFilter ? ' · Filtered view active across all KPIs, charts, and story' : ' · Full dataset active'}`}
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          disabled={!hasActiveFilter}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 min-h-[40px] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
            hasActiveFilter
              ? 'bg-[#0B1426] text-white hover:bg-slate-800'
              : 'bg-slate-100 text-slate-400 cursor-not-allowed'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
          <span>Reset All Filters</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {filterConfigs.map((cfg) => {
          const isModified = filters[cfg.key] !== 'All';
          return (
            <div key={cfg.key} className="flex flex-col gap-1.5">
              <label
                htmlFor={`filter-${cfg.key}`}
                className="text-xs font-medium text-slate-600"
              >
                {cfg.label}
              </label>
              <select
                id={`filter-${cfg.key}`}
                value={filters[cfg.key]}
                onChange={(e) => onChange(cfg.key, e.target.value)}
                className={`h-10 w-full rounded-lg border px-3 text-sm bg-white transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  isModified
                    ? 'border-blue-600 text-blue-950 font-medium ring-1 ring-blue-600/20'
                    : 'border-slate-200 text-slate-800 hover:border-slate-300'
                }`}
              >
                <option value="All">All {cfg.label}s</option>
                {cfg.items.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </section>
  );
};
