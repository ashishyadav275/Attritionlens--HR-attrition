import React, { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import { SlidersHorizontal, Smile } from 'lucide-react';
import { AnalyticsSnapshot, CategoryStat } from '../types/hr';
import { formatNum, formatPct } from '../utils/analyticsEngine';
import { barValueLabelPlugin, ChartCanvas } from './ChartCanvas';

interface DriverDeepDiveSectionProps {
  analytics: AnalyticsSnapshot;
}

type FactorKey =
  | 'overtime'
  | 'manager'
  | 'salary'
  | 'tenure'
  | 'promotion'
  | 'workmode';

const FACTOR_TABS: Array<{ key: FactorKey; label: string; subtitle: string }> = [
  {
    key: 'overtime',
    label: 'Overtime',
    subtitle: 'Observed attrition gap between overtime and standard-hour groups.',
  },
  {
    key: 'manager',
    label: 'Manager Rating',
    subtitle: 'Attrition rates segmented by employee-reported manager rating (1–5).',
  },
  {
    key: 'salary',
    label: 'Salary (CTC)',
    subtitle: 'Dynamic Annual CTC (Lakh) quartiles vs. observed attrition rates.',
  },
  {
    key: 'tenure',
    label: 'Tenure',
    subtitle: 'Attrition patterns across tenure bands from early onboarding to 5+ years.',
  },
  {
    key: 'promotion',
    label: 'Promotion Gap',
    subtitle: 'Attrition across Years Since Last Promotion buckets.',
  },
  {
    key: 'workmode',
    label: 'Work Mode',
    subtitle: 'Attrition comparison across Office, Hybrid, and Remote arrangements.',
  },
];

export const DriverDeepDiveSection: React.FC<DriverDeepDiveSectionProps> = ({
  analytics,
}) => {
  const [selectedFactor, setSelectedFactor] = useState<FactorKey>('overtime');

  // Core Chart D: Job Satisfaction and Attrition – Bar Chart
  const satisfactionConfig = useMemo<ChartConfiguration>(() => {
    const data = analytics.byJobSatisfaction;
    const maxRate = Math.max(...data.map((d) => d.attritionRate), 0);
    return {
      type: 'bar',
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: data.map((d) => Number(d.attritionRate.toFixed(2))),
            backgroundColor: data.map((d) =>
              d.label.includes('1') || d.label.includes('2')
                ? '#7C3AED'
                : '#2563EB'
            ),
            hoverBackgroundColor: '#0A1324',
            borderRadius: 6,
            maxBarThickness: 46,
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
                  text: 'Low Satisfaction (1–2)',
                  fillStyle: '#7C3AED',
                  strokeStyle: '#7C3AED',
                  lineWidth: 0,
                },
                {
                  text: 'Moderate / High (3–5)',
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
                const stat = data[ctx.dataIndex];
                if (!stat) return '';
                return ` ${stat.attritionRate.toFixed(2)}% attrition (${stat.exits} of ${stat.total})`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: Math.max(45, Math.ceil(maxRate + 8)),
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
              font: { family: 'DM Sans', size: 12 },
            },
          },
        },
      },
    };
  }, [analytics.byJobSatisfaction]);

  const activeData = useMemo<{
    stats: CategoryStat[];
    tab: (typeof FACTOR_TABS)[number];
  }>(() => {
    const tab = FACTOR_TABS.find((t) => t.key === selectedFactor) ?? FACTOR_TABS[0];
    const map: Record<FactorKey, CategoryStat[]> = {
      overtime: analytics.byOvertime,
      manager: analytics.byManagerRating,
      salary: analytics.bySalaryBand,
      tenure: analytics.byTenureBand,
      promotion: analytics.byPromotionGap,
      workmode: analytics.byWorkMode,
    };
    return { stats: map[selectedFactor], tab };
  }, [analytics, selectedFactor]);

  const factorChartConfig = useMemo<ChartConfiguration>(() => {
    const stats = activeData.stats;
    const maxRate = Math.max(...stats.map((s) => s.attritionRate), 0);

    return {
      type: 'bar',
      data: {
        labels: stats.map((s) => s.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: stats.map((s) => Number(s.attritionRate.toFixed(2))),
            backgroundColor: stats.map((s) =>
              s.attritionRate >= maxRate && maxRate > 0 ? '#7C3AED' : '#2563EB'
            ),
            hoverBackgroundColor: '#0A1324',
            borderRadius: 6,
            maxBarThickness: 50,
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
                const stat = stats[ctx.dataIndex];
                if (!stat) return '';
                return ` ${stat.attritionRate.toFixed(2)}% (${stat.exits} exits of ${stat.total} staff)`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: Math.max(40, Math.ceil(maxRate + 8)),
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
              font: { family: 'DM Sans', size: 12 },
            },
          },
        },
      },
    };
  }, [activeData]);

  return (
    <section aria-labelledby="employee-insights-heading" className="space-y-5">
      <div>
        <div className="text-xs font-semibold text-blue-700">
          Sentiment, Workload, Compensation & Tenure
        </div>
        <h2
          id="employee-insights-heading"
          className="font-display text-xl font-bold text-[#0A1324] mt-0.5"
        >
          Employee Insights
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Correlational patterns across satisfaction, overtime, leadership ratings, compensation bands, tenure, and promotion gap. Observed associations do not establish causation.
        </p>
      </div>

      {/* Job Satisfaction Bar Chart (Core Chart D) */}
      <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 transition-all duration-200 hover:border-purple-300">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="text-xs font-semibold text-purple-700">Bar Chart</div>
                <h3 className="font-display text-base font-bold text-[#0A1324] mt-0.5">
                  Job Satisfaction & Attrition Rate
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Attrition rate by employee job satisfaction rating (1 = Lowest, 5 = Highest).
                </p>
              </div>
              <span className="h-8 w-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                <Smile className="h-4 w-4" />
              </span>
            </div>
            {analytics.byJobSatisfaction.length > 0 ? (
              <ChartCanvas
                config={satisfactionConfig}
                heightClass="h-72"
                ariaLabel="Job satisfaction and attrition bar chart"
              />
            ) : (
              <div className="h-72 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                No satisfaction data available.
              </div>
            )}
          </div>

          <div className="xl:col-span-5">
            <div className="text-xs font-semibold text-slate-700 mb-3">
              Satisfaction Cohort Summary
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3">Satisfaction</th>
                    <th className="py-2.5 px-3 text-right">Headcount</th>
                    <th className="py-2.5 px-3 text-right">Exits</th>
                    <th className="py-2.5 px-3 text-right">Attrition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {analytics.byJobSatisfaction.map((row) => (
                    <tr key={row.label} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        {row.label}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                        {row.total.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                        {row.exits.toLocaleString()}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-tabular font-semibold ${
                          row.label.includes('1') || row.label.includes('2')
                            ? 'text-purple-700'
                            : 'text-blue-700'
                        }`}
                      >
                        {formatPct(row.attritionRate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </article>

      {/* Interactive Factor Explorer */}
      <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 transition-all duration-200 hover:border-blue-300">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-[#0A1324]">
                Multi-Factor Attrition Explorer
              </h3>
              <p className="text-xs text-slate-500">
                Switch dimensions to inspect structural drivers across the active workforce filter.
              </p>
            </div>
          </div>
        </div>

        {/* Segmented Filter Tabs */}
        <div
          role="tablist"
          aria-label="Attrition driver dimensions"
          className="flex flex-wrap gap-1.5 p-1.5 bg-slate-100 rounded-lg mb-5"
        >
          {FACTOR_TABS.map((tab) => {
            const active = selectedFactor === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedFactor(tab.key)}
                className={`px-3.5 py-2 min-h-[40px] rounded-md text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  active
                    ? 'bg-[#0A1324] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Chart */}
          <div className="xl:col-span-7">
            <div className="mb-3">
              <h4 className="font-display text-sm font-bold text-[#0A1324]">
                {activeData.tab.label} & Attrition Rate
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeData.tab.subtitle}
              </p>
            </div>
            {activeData.stats.length > 0 ? (
              <ChartCanvas
                config={factorChartConfig}
                heightClass="h-72"
                ariaLabel={`${activeData.tab.label} attrition comparison chart`}
              />
            ) : (
              <div className="h-72 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                No records available for this dimension.
              </div>
            )}
          </div>

          {/* Structured Data Table */}
          <div className="xl:col-span-5">
            <div className="text-xs font-semibold text-slate-700 mb-2.5">
              Segment Metrics Breakdown
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3">Segment</th>
                    <th className="py-2.5 px-3 text-right">Headcount</th>
                    <th className="py-2.5 px-3 text-right">Exits</th>
                    <th className="py-2.5 px-3 text-right">Attrition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {activeData.stats.map((row) => (
                    <tr key={row.label} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        {row.label}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                        {row.total.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-600">
                        {row.exits.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-blue-700">
                        {formatPct(row.attritionRate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedFactor === 'salary' && (
              <div className="mt-4 pt-4 border-t border-slate-200 text-xs text-slate-600 space-y-1.5">
                <div className="flex justify-between">
                  <span>Avg Annual CTC (Leavers)</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    ₹{formatNum(analytics.factors.avgCtcLeavers)} Lakh
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Avg Annual CTC (Retained)</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    ₹{formatNum(analytics.factors.avgCtcRetained)} Lakh
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </article>
    </section>
  );
};
