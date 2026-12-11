import React, { useMemo } from 'react';
import { ChartConfiguration } from 'chart.js';
import {
  Award,
  Building2,
  Clock,
  Layers,
  MapPin,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { AnalyticsSnapshot, CategoryStat } from '../types/hr';
import { formatNum, formatPct } from '../utils/analyticsEngine';
import { barValueLabelPlugin, ChartCanvas } from './ChartCanvas';

interface HighPerformerSectionProps {
  analytics: AnalyticsSnapshot;
}

function buildMiniRateConfig(
  stats: CategoryStat[],
  horizontal = false
): ChartConfiguration {
  const maxRate = Math.max(...stats.map((d) => d.attritionRate), 0);
  return {
    type: 'bar',
    data: {
      labels: stats.map((d) => d.label),
      datasets: [
        {
          label: 'HP Attrition Rate (%)',
          data: stats.map((d) => Number(d.attritionRate.toFixed(2))),
          backgroundColor: stats.map((_, i) =>
            i === 0 ? '#7C3AED' : '#2563EB'
          ),
          hoverBackgroundColor: '#0A1324',
          borderRadius: 5,
          ...(horizontal ? { barThickness: 18 } : { maxBarThickness: 38 }),
        },
      ],
    },
    plugins: [barValueLabelPlugin],
    options: {
      ...(horizontal ? { indexAxis: 'y' as const } : {}),
      responsive: true,
      maintainAspectRatio: false,
      layout: horizontal ? { padding: { right: 54 } } : { padding: { top: 20 } },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0A1324',
          padding: 10,
          callbacks: {
            label: (ctx) => {
              const stat = stats[ctx.dataIndex];
              if (!stat) return '';
              return ` ${stat.exits} HP exits of ${stat.total} (${stat.attritionRate.toFixed(2)}%)`;
            },
          },
        },
      },
      scales: horizontal
        ? {
            x: {
              beginAtZero: true,
              suggestedMax: Math.max(40, Math.ceil(maxRate + 10)),
              grid: { color: '#F1F5F9' },
              ticks: {
                color: '#64748B',
                font: { family: 'JetBrains Mono', size: 10 },
                callback: (v) => `${v}%`,
              },
            },
            y: {
              grid: { display: false },
              ticks: {
                color: '#0F172A',
                font: { family: 'DM Sans', size: 11 },
              },
            },
          }
        : {
            y: {
              beginAtZero: true,
              suggestedMax: Math.max(40, Math.ceil(maxRate + 10)),
              grid: { color: '#F1F5F9' },
              ticks: {
                color: '#64748B',
                font: { family: 'JetBrains Mono', size: 10 },
                callback: (v) => `${v}%`,
              },
            },
            x: {
              grid: { display: false },
              ticks: {
                color: '#0F172A',
                font: { family: 'DM Sans', size: 11 },
              },
            },
          },
    },
  };
}

export const HighPerformerSection: React.FC<HighPerformerSectionProps> = ({
  analytics,
}) => {
  const { kpis, byPerformanceRating, highPerformer } = analytics;

  const perfChartConfig = useMemo<ChartConfiguration>(() => {
    const maxRate = Math.max(...byPerformanceRating.map((d) => d.attritionRate), 0);
    return {
      type: 'bar',
      data: {
        labels: byPerformanceRating.map((d) => d.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: byPerformanceRating.map((d) => Number(d.attritionRate.toFixed(2))),
            backgroundColor: byPerformanceRating.map((d) =>
              d.label.includes('4') || d.label.includes('5')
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
                  text: 'High Performers (Ratings 4 & 5)',
                  fillStyle: '#7C3AED',
                  strokeStyle: '#7C3AED',
                  lineWidth: 0,
                },
                {
                  text: 'Ratings 1–3',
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
                const stat = byPerformanceRating[ctx.dataIndex];
                if (!stat) return '';
                return ` ${stat.attritionRate.toFixed(2)}% (${stat.exits} exits of ${stat.total})`;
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
  }, [byPerformanceRating]);

  const highPerfReasonsChartConfig = useMemo<ChartConfiguration>(() => {
    const reasons = highPerformer.exitReasons;
    const maxPct = Math.max(...reasons.map((d) => d.shareOfExitsPct), 0);
    return {
      type: 'bar',
      data: {
        labels: reasons.map((d) => d.label),
        datasets: [
          {
            label: 'Share of High-Performer Exits (%)',
            data: reasons.map((d) => Number(d.shareOfExitsPct.toFixed(2))),
            backgroundColor: reasons.map((_, i) =>
              i === 0 ? '#7C3AED' : '#2563EB'
            ),
            hoverBackgroundColor: '#0A1324',
            borderRadius: 6,
            barThickness: 20,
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
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0A1324',
            padding: 10,
            callbacks: {
              label: (ctx) => {
                const stat = reasons[ctx.dataIndex];
                if (!stat) return '';
                return ` ${stat.exits} high-performer exits (${stat.shareOfExitsPct.toFixed(2)}%)`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            suggestedMax: Math.min(100, Math.max(30, Math.ceil(maxPct + 8))),
            grid: { color: '#F1F5F9' },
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
              font: { family: 'DM Sans', size: 12 },
            },
          },
        },
      },
    };
  }, [highPerformer.exitReasons]);

  const deptChartConfig = useMemo(
    () => buildMiniRateConfig(highPerformer.byDepartment, true),
    [highPerformer.byDepartment]
  );
  const levelChartConfig = useMemo(
    () => buildMiniRateConfig(highPerformer.byJobLevel, false),
    [highPerformer.byJobLevel]
  );
  const locationChartConfig = useMemo(
    () => buildMiniRateConfig(highPerformer.byLocation, false),
    [highPerformer.byLocation]
  );

  const summaryCards = [
    {
      label: 'Total High Performers',
      value: highPerformer.totalHighPerformers.toLocaleString(),
      detail: `${highPerformer.highPerformerRetained.toLocaleString()} retained (Ratings 4 & 5)`,
      icon: Users,
      valueClass: 'text-[#0A1324]',
    },
    {
      label: 'High Performers Who Left',
      value: highPerformer.highPerformerExits.toLocaleString(),
      detail: `${formatPct(highPerformer.shareOfAllExitsPct)} of all counted exits`,
      icon: Award,
      valueClass: 'text-purple-700',
    },
    {
      label: 'High-Performer Attrition Rate',
      value: formatPct(highPerformer.highPerformerAttritionRate),
      detail: `vs ${formatPct(kpis.attritionRate)} overall workforce rate`,
      icon: TrendingUp,
      valueClass: 'text-blue-700',
    },
    {
      label: 'Voluntary vs Involuntary (HP)',
      value: `${highPerformer.voluntaryExits} / ${highPerformer.involuntaryExits}`,
      detail: `${formatPct(highPerformer.voluntaryExitPct)} of HP exits are voluntary`,
      icon: UserCheck,
      valueClass: 'text-[#0A1324]',
    },
    {
      label: 'Avg Tenure of HP Leavers',
      value: formatNum(highPerformer.avgTenureLeavers, ' yrs'),
      detail: `Retained HP avg: ${formatNum(highPerformer.avgTenureRetained, ' yrs')}`,
      icon: Clock,
      valueClass: 'text-blue-700',
    },
    {
      label: 'Years Since Promotion (HP Leavers)',
      value: formatNum(highPerformer.avgYearsSincePromotionLeavers, ' yrs'),
      detail: `Retained HP avg: ${formatNum(highPerformer.avgYearsSincePromotionRetained, ' yrs')}`,
      icon: Layers,
      valueClass: 'text-purple-700',
    },
  ];

  return (
    <section aria-labelledby="high-perf-heading" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-purple-700">
            Talent Retention Spotlight · Performance Rating 4 &amp; 5
          </div>
          <h2
            id="high-perf-heading"
            className="font-display text-xl font-bold text-[#0A1324] mt-0.5"
          >
            HIGH PERFORMER RETENTION ANALYSIS
          </h2>
        </div>
        <div className="text-xs text-slate-600 tabular-nums">
          {highPerformer.highPerformerExits.toLocaleString()} exits of{' '}
          {highPerformer.totalHighPerformers.toLocaleString()} top performers (
          {formatPct(highPerformer.highPerformerAttritionRate)})
        </div>
      </div>

      {/* 6 Comprehensive High-Performer KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 transition-all duration-200 hover:border-purple-300 hover:shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-semibold text-slate-500">
                  {card.label}
                </span>
                <span className="h-8 w-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div
                className={`mt-2 font-display text-2xl font-bold tabular-nums ${card.valueClass}`}
              >
                {card.value}
              </div>
              <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
                {card.detail}
              </div>
            </div>
          );
        })}
      </div>

      {/* Primary Charts Row: Performance Tier & Exit Reasons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 transition-all duration-200 hover:border-purple-300">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <div className="text-xs font-semibold text-blue-700">Column Chart</div>
              <h3 className="font-display text-base font-bold text-[#0A1324] mt-0.5">
                Attrition by Performance Rating (1–5)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Compares retention risk across all performance tiers.
              </p>
            </div>
            <span className="h-8 w-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
              <Award className="h-4 w-4" />
            </span>
          </div>
          {byPerformanceRating.length > 0 ? (
            <ChartCanvas
              config={perfChartConfig}
              heightClass="h-72"
              ariaLabel="Attrition rate by performance rating bar chart"
            />
          ) : (
            <div className="h-72 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
              No performance records available.
            </div>
          )}
        </article>

        <article className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 transition-all duration-200 hover:border-purple-300">
          <div className="mb-4">
            <div className="text-xs font-semibold text-purple-700">
              Exit Reason Breakdown
            </div>
            <h3 className="font-display text-base font-bold text-[#0A1324] mt-0.5">
              Why Strong Performers Are Leaving
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Share of the {highPerformer.highPerformerExits.toLocaleString()} high-performer exits by documented reason.
            </p>
          </div>
          {highPerformer.exitReasons.length > 0 ? (
            <ChartCanvas
              config={highPerfReasonsChartConfig}
              heightClass="h-72"
              ariaLabel="High performer exit reasons horizontal bar chart"
            />
          ) : (
            <div className="h-72 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
              No high-performer exits in the selected filter slice.
            </div>
          )}
        </article>
      </div>

      {/* Structural Breakdown: Department, Job Level, Location */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Department-wise High-Performer Exits */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 transition-all duration-200 hover:border-blue-300 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <div className="text-xs font-semibold text-blue-700">
                  Department View
                </div>
                <h3 className="font-display text-sm font-bold text-[#0A1324] mt-0.5">
                  Department-wise HP Exits
                </h3>
              </div>
              <span className="h-7 w-7 rounded-md bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <Building2 className="h-3.5 w-3.5" />
              </span>
            </div>
            {highPerformer.byDepartment.length > 0 ? (
              <ChartCanvas
                config={deptChartConfig}
                heightClass="h-56"
                ariaLabel="Department-wise high performer attrition chart"
              />
            ) : (
              <div className="h-56 flex items-center justify-center text-xs text-slate-500 bg-slate-50 rounded-lg">
                No records available.
              </div>
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
            {highPerformer.byDepartment.slice(0, 4).map((d) => (
              <div key={d.label} className="flex justify-between gap-2 tabular-nums">
                <span className="text-slate-700 truncate">{d.label}</span>
                <span className="font-mono-tabular text-slate-900 font-medium shrink-0">
                  {d.exits}/{d.total} ({formatPct(d.attritionRate)})
                </span>
              </div>
            ))}
          </div>
        </article>

        {/* Job-Level-wise High-Performer Exits */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 transition-all duration-200 hover:border-blue-300 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <div className="text-xs font-semibold text-purple-700">
                  Hierarchy View
                </div>
                <h3 className="font-display text-sm font-bold text-[#0A1324] mt-0.5">
                  Job-Level-wise HP Exits
                </h3>
              </div>
              <span className="h-7 w-7 rounded-md bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                <Layers className="h-3.5 w-3.5" />
              </span>
            </div>
            {highPerformer.byJobLevel.length > 0 ? (
              <ChartCanvas
                config={levelChartConfig}
                heightClass="h-56"
                ariaLabel="Job-level-wise high performer attrition chart"
              />
            ) : (
              <div className="h-56 flex items-center justify-center text-xs text-slate-500 bg-slate-50 rounded-lg">
                No records available.
              </div>
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
            {highPerformer.byJobLevel.slice(0, 4).map((d) => (
              <div key={d.label} className="flex justify-between gap-2 tabular-nums">
                <span className="text-slate-700 truncate">{d.label}</span>
                <span className="font-mono-tabular text-slate-900 font-medium shrink-0">
                  {d.exits}/{d.total} ({formatPct(d.attritionRate)})
                </span>
              </div>
            ))}
          </div>
        </article>

        {/* Location-wise High-Performer Exits */}
        <article className="bg-white border border-slate-200 rounded-xl p-5 transition-all duration-200 hover:border-blue-300 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <div className="text-xs font-semibold text-blue-700">
                  Location View
                </div>
                <h3 className="font-display text-sm font-bold text-[#0A1324] mt-0.5">
                  Location-wise HP Exits
                </h3>
              </div>
              <span className="h-7 w-7 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <MapPin className="h-3.5 w-3.5" />
              </span>
            </div>
            {highPerformer.byLocation.length > 0 ? (
              <ChartCanvas
                config={locationChartConfig}
                heightClass="h-56"
                ariaLabel="Location-wise high performer attrition chart"
              />
            ) : (
              <div className="h-56 flex items-center justify-center text-xs text-slate-500 bg-slate-50 rounded-lg">
                No records available.
              </div>
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs">
            {highPerformer.byLocation.slice(0, 5).map((d) => (
              <div key={d.label} className="flex justify-between gap-2 tabular-nums">
                <span className="text-slate-700 truncate">{d.label}</span>
                <span className="font-mono-tabular text-slate-900 font-medium shrink-0">
                  {d.exits}/{d.total} ({formatPct(d.attritionRate)})
                </span>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
};
