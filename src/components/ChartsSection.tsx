import React, { useMemo } from 'react';
import { ChartConfiguration } from 'chart.js';
import { Building2, MapPin, PieChart } from 'lucide-react';
import { AnalyticsSnapshot } from '../types/hr';
import { formatNum, formatPct } from '../utils/analyticsEngine';
import { barValueLabelPlugin, ChartCanvas } from './ChartCanvas';

interface SectionProps {
  analytics: AnalyticsSnapshot;
}

const DOUGHNUT_PALETTE = [
  '#2563EB', // Blue 600
  '#7C3AED', // Purple 600
  '#0A1324', // Deep Navy
  '#3B82F6', // Blue 500
  '#8B5CF6', // Purple 500
  '#475569', // Slate 600
  '#60A5FA', // Blue 400
  '#A78BFA', // Purple 400
];

export const AttritionAnalysisSection: React.FC<SectionProps> = ({
  analytics,
}) => {
  const { byJobLevel, byExitReason, kpis } = analytics;

  // B. Job-Level-wise Attrition – Column Chart
  const levelConfig = useMemo<ChartConfiguration>(() => {
    const maxRate = Math.max(...byJobLevel.map((d) => d.attritionRate), 0);
    return {
      type: 'bar',
      data: {
        labels: byJobLevel.map((d) => d.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: byJobLevel.map((d) => Number(d.attritionRate.toFixed(2))),
            backgroundColor: byJobLevel.map((d) =>
              d.attritionRate >= maxRate && maxRate > 0 ? '#7C3AED' : '#1E3A8A'
            ),
            hoverBackgroundColor: '#2563EB',
            borderRadius: 6,
            maxBarThickness: 48,
          },
        ],
      },
      plugins: [barValueLabelPlugin],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 22 } },
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              boxWidth: 12,
              boxHeight: 12,
              color: '#475569',
              font: { family: 'DM Sans', size: 12 },
              generateLabels: () => [
                {
                  text: 'Highest Attrition Level',
                  fillStyle: '#7C3AED',
                  strokeStyle: '#7C3AED',
                  lineWidth: 0,
                },
                {
                  text: 'Other Job Levels',
                  fillStyle: '#1E3A8A',
                  strokeStyle: '#1E3A8A',
                  lineWidth: 0,
                },
              ],
            },
          },
          tooltip: {
            backgroundColor: '#0A1324',
            padding: 10,
            callbacks: {
              label: (ctx) => {
                const stat = byJobLevel[ctx.dataIndex];
                if (!stat) return '';
                return ` ${stat.attritionRate.toFixed(2)}% (${stat.exits} exits / ${stat.total} headcount)`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: Math.max(40, Math.ceil(maxRate + 8)),
            grid: { color: '#F1F5F9' },
            title: {
              display: true,
              text: 'Attrition Rate (%)',
              color: '#64748B',
              font: { family: 'DM Sans', size: 11, weight: 600 },
            },
            ticks: {
              color: '#64748B',
              font: { family: 'JetBrains Mono', size: 11 },
              callback: (v) => `${v}%`,
            },
          },
          x: {
            grid: { display: false },
            ticks: {
              color: '#0F172A',
              font: { family: 'DM Sans', size: 12, weight: 500 },
            },
          },
        },
      },
    };
  }, [byJobLevel]);

  // C. Exit Reasons – Doughnut Chart
  const exitReasonConfig = useMemo<ChartConfiguration>(() => {
    return {
      type: 'doughnut',
      data: {
        labels: byExitReason.map(
          (d) => `${d.label} (${d.shareOfExitsPct.toFixed(1)}%)`
        ),
        datasets: [
          {
            data: byExitReason.map((d) => d.exits),
            backgroundColor: byExitReason.map(
              (_, i) => DOUGHNUT_PALETTE[i % DOUGHNUT_PALETTE.length]
            ),
            borderColor: '#FFFFFF',
            borderWidth: 2,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 11,
              boxHeight: 11,
              padding: 10,
              color: '#334155',
              font: { family: 'DM Sans', size: 11 },
            },
          },
          tooltip: {
            backgroundColor: '#0A1324',
            padding: 10,
            callbacks: {
              label: (ctx) => {
                const stat = byExitReason[ctx.dataIndex];
                if (!stat) return '';
                return ` ${stat.label}: ${stat.exits} exits (${stat.shareOfExitsPct.toFixed(2)}% of exits)`;
              },
            },
          },
        },
      },
    };
  }, [byExitReason]);

  return (
    <section aria-labelledby="attrition-analysis-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-purple-700">
            Separation Mix & Career Hierarchy
          </div>
          <h2
            id="attrition-analysis-heading"
            className="font-display text-xl font-bold text-[#0A1324] mt-0.5"
          >
            Attrition Analysis
          </h2>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          {kpis.voluntaryExits.toLocaleString()} voluntary ({formatPct(kpis.voluntaryExitPct)}) ·{' '}
          {kpis.involuntaryExits.toLocaleString()} involuntary
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Column Chart: Job-Level Attrition */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 transition-all duration-200 hover:border-blue-300 hover:shadow-sm">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <div className="text-xs font-semibold text-blue-700">Column Chart</div>
              <h3 className="font-display text-base font-bold text-[#0A1324] mt-0.5">
                Job-Level-wise Attrition Rate
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Compares separation percentages across organizational seniority bands.
              </p>
            </div>
            <span className="h-8 w-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <Building2 className="h-4 w-4" />
            </span>
          </div>
          {byJobLevel.length > 0 ? (
            <ChartCanvas
              config={levelConfig}
              heightClass="h-76"
              ariaLabel="Job-level-wise attrition column chart"
            />
          ) : (
            <div className="h-76 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
              No job-level records available for current filters.
            </div>
          )}
        </article>

        {/* Doughnut Chart: Exit Reasons */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 transition-all duration-200 hover:border-purple-300 hover:shadow-sm">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <div className="text-xs font-semibold text-purple-700">Doughnut Chart</div>
              <h3 className="font-display text-base font-bold text-[#0A1324] mt-0.5">
                Exit Reasons Distribution
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Share of documented separation drivers across {kpis.totalExits.toLocaleString()} counted exits.
              </p>
            </div>
            <span className="h-8 w-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
              <PieChart className="h-4 w-4" />
            </span>
          </div>
          {byExitReason.length > 0 ? (
            <ChartCanvas
              config={exitReasonConfig}
              heightClass="h-76"
              ariaLabel="Exit reasons doughnut chart"
            />
          ) : (
            <div className="h-76 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
              No exits recorded in the selected filter slice.
            </div>
          )}
        </article>
      </div>
    </section>
  );
};

export const DepartmentAnalysisSection: React.FC<SectionProps> = ({
  analytics,
}) => {
  const { byDepartment, byLocation } = analytics;

  // A. Department-wise Attrition – Horizontal Bar Chart
  const deptConfig = useMemo<ChartConfiguration>(() => {
    const maxRate = Math.max(...byDepartment.map((d) => d.attritionRate), 0);
    return {
      type: 'bar',
      data: {
        labels: byDepartment.map((d) => d.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: byDepartment.map((d) => Number(d.attritionRate.toFixed(2))),
            backgroundColor: byDepartment.map((_, i) =>
              i === 0 ? '#7C3AED' : '#2563EB'
            ),
            hoverBackgroundColor: '#1E3A8A',
            borderRadius: 6,
            barThickness: 22,
          },
        ],
      },
      plugins: [barValueLabelPlugin],
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { right: 56 } },
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: {
              boxWidth: 12,
              boxHeight: 12,
              color: '#475569',
              font: { family: 'DM Sans', size: 12 },
              generateLabels: () => [
                {
                  text: 'Highest-Risk Department',
                  fillStyle: '#7C3AED',
                  strokeStyle: '#7C3AED',
                  lineWidth: 0,
                },
                {
                  text: 'Other Departments',
                  fillStyle: '#2563EB',
                  strokeStyle: '#2563EB',
                  lineWidth: 0,
                },
              ],
            },
          },
          tooltip: {
            backgroundColor: '#0A1324',
            padding: 10,
            callbacks: {
              label: (ctx) => {
                const stat = byDepartment[ctx.dataIndex];
                if (!stat) return '';
                return ` ${stat.attritionRate.toFixed(2)}% (${stat.exits} exits of ${stat.total} staff)`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            suggestedMax: Math.max(40, Math.ceil(maxRate + 8)),
            grid: { color: '#F1F5F9' },
            title: {
              display: true,
              text: 'Attrition Rate (%)',
              color: '#64748B',
              font: { family: 'DM Sans', size: 11, weight: 600 },
            },
            ticks: {
              color: '#64748B',
              font: { family: 'JetBrains Mono', size: 11 },
              callback: (v) => `${v}%`,
            },
          },
          y: {
            grid: { display: false },
            ticks: {
              color: '#0F172A',
              font: { family: 'DM Sans', size: 12, weight: 500 },
            },
          },
        },
      },
    };
  }, [byDepartment]);

  // Location-wise Attrition Chart
  const locationConfig = useMemo<ChartConfiguration>(() => {
    const maxRate = Math.max(...byLocation.map((d) => d.attritionRate), 0);
    return {
      type: 'bar',
      data: {
        labels: byLocation.map((d) => d.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: byLocation.map((d) => Number(d.attritionRate.toFixed(2))),
            backgroundColor: byLocation.map((_, i) =>
              i === 0 ? '#7C3AED' : '#0A1324'
            ),
            hoverBackgroundColor: '#2563EB',
            borderRadius: 6,
            maxBarThickness: 44,
          },
        ],
      },
      plugins: [barValueLabelPlugin],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 22 } },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0A1324',
            padding: 10,
            callbacks: {
              label: (ctx) => {
                const stat = byLocation[ctx.dataIndex];
                if (!stat) return '';
                return ` ${stat.attritionRate.toFixed(2)}% (${stat.exits} exits of ${stat.total} staff)`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: Math.max(35, Math.ceil(maxRate + 8)),
            grid: { color: '#F1F5F9' },
            ticks: {
              color: '#64748B',
              font: { family: 'JetBrains Mono', size: 11 },
              callback: (v) => `${v}%`,
            },
          },
          x: {
            grid: { display: false },
            ticks: {
              color: '#0F172A',
              font: { family: 'DM Sans', size: 12, weight: 500 },
            },
          },
        },
      },
    };
  }, [byLocation]);

  return (
    <section aria-labelledby="department-analysis-heading" className="space-y-4">
      <div>
        <div className="text-xs font-semibold text-blue-700">
          Functional & Geographic Hotspots
        </div>
        <h2
          id="department-analysis-heading"
          className="font-display text-xl font-bold text-[#0A1324] mt-0.5"
        >
          Department & Location Analysis
        </h2>
      </div>

      {/* Department Horizontal Bar + Scorecard Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 transition-all duration-200 hover:border-blue-300">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7">
            <div className="mb-4">
              <div className="text-xs font-semibold text-blue-700">
                Horizontal Bar Chart
              </div>
              <h3 className="font-display text-base font-bold text-[#0A1324] mt-0.5">
                Department-wise Attrition Rate
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Ranked descending by attrition percentage (Exits / Department Headcount).
              </p>
            </div>
            {byDepartment.length > 0 ? (
              <ChartCanvas
                config={deptConfig}
                heightClass="h-80"
                ariaLabel="Department-wise attrition horizontal bar chart"
              />
            ) : (
              <div className="h-80 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                No department records available for current filters.
              </div>
            )}
          </div>

          <div className="xl:col-span-5">
            <div className="text-xs font-semibold text-slate-700 mb-3">
              Department Attrition Scorecard
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0A1324] text-white text-xs font-semibold">
                    <th className="py-2.5 px-3">Department</th>
                    <th className="py-2.5 px-3 text-right">Headcount</th>
                    <th className="py-2.5 px-3 text-right">Exits</th>
                    <th className="py-2.5 px-3 text-right">Rate</th>
                    <th className="py-2.5 px-3 text-right">Leaver Tenure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {byDepartment.map((dept, idx) => (
                    <tr
                      key={dept.label}
                      className="hover:bg-blue-50/40 transition-colors"
                    >
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        {dept.label}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                        {dept.total.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                        {dept.exits.toLocaleString()}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-tabular font-semibold ${
                          idx === 0 ? 'text-purple-700' : 'text-blue-700'
                        }`}
                      >
                        {formatPct(dept.attritionRate)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                        {formatNum(dept.avgTenureExits, 'y')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Location-wise Companion Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 transition-all duration-200 hover:border-blue-300">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="text-xs font-semibold text-purple-700">
                  Regional Hub Comparison
                </div>
                <h3 className="font-display text-base font-bold text-[#0A1324] mt-0.5">
                  Location-wise Attrition Rate
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Attrition distribution across primary office cities.
                </p>
              </div>
              <span className="h-8 w-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <MapPin className="h-4 w-4" />
              </span>
            </div>
            {byLocation.length > 0 ? (
              <ChartCanvas
                config={locationConfig}
                heightClass="h-64"
                ariaLabel="Location-wise attrition column chart"
              />
            ) : (
              <div className="h-64 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                No location records available.
              </div>
            )}
          </div>

          <div className="xl:col-span-5">
            <div className="text-xs font-semibold text-slate-700 mb-3">
              Office Location Breakdown
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3">Location</th>
                    <th className="py-2.5 px-3 text-right">Headcount</th>
                    <th className="py-2.5 px-3 text-right">Exits</th>
                    <th className="py-2.5 px-3 text-right">Attrition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {byLocation.map((loc, idx) => (
                    <tr
                      key={loc.label}
                      className="hover:bg-blue-50/40 transition-colors"
                    >
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        {loc.label}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                        {loc.total.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                        {loc.exits.toLocaleString()}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-tabular font-semibold ${
                          idx === 0 ? 'text-purple-700' : 'text-blue-700'
                        }`}
                      >
                        {formatPct(loc.attritionRate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
