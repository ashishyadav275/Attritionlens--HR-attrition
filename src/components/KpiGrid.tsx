import React from 'react';
import {
  Award,
  Clock,
  Percent,
  TrendingUp,
  UserCheck,
  UserMinus,
  Users,
  UserX,
} from 'lucide-react';
import { KpiMetrics } from '../types/hr';
import { formatNum, formatPct } from '../utils/analyticsEngine';

interface KpiGridProps {
  kpis: KpiMetrics;
}

export const KpiGrid: React.FC<KpiGridProps> = ({ kpis }) => {
  const primaryCards = [
    {
      label: 'Total Headcount',
      value: kpis.totalHeadcount.toLocaleString(),
      detail: kpis.isExitTypeFiltered
        ? 'Full workforce denominator in selected cohort'
        : `${(kpis.totalHeadcount - kpis.totalExits).toLocaleString()} active retained employees`,
      icon: Users,
      iconWrapperClass: 'bg-slate-900 text-white',
      valueClass: 'text-[#0A1324]',
    },
    {
      label: kpis.isExitTypeFiltered
        ? `Employee Exits (${kpis.activeExitTypeLabel})`
        : 'Total Employee Exits',
      value: kpis.totalExits.toLocaleString(),
      detail: `${kpis.voluntaryExits.toLocaleString()} voluntary · ${kpis.involuntaryExits.toLocaleString()} involuntary`,
      icon: UserMinus,
      iconWrapperClass: 'bg-blue-50 text-blue-700 border border-blue-100',
      valueClass: 'text-blue-700',
    },
    {
      label: kpis.isExitTypeFiltered
        ? `${kpis.activeExitTypeLabel} Attrition Rate`
        : 'Overall Attrition Rate',
      value: formatPct(kpis.attritionRate),
      detail: kpis.isExitTypeFiltered
        ? `(${kpis.activeExitTypeLabel} Exits / Cohort Headcount) × 100`
        : '(Attrition = Yes / Selected Employees) × 100',
      icon: TrendingUp,
      iconWrapperClass: 'bg-purple-50 text-purple-700 border border-purple-100',
      valueClass: 'text-purple-700',
    },
    {
      label: 'Avg Tenure of Leavers',
      value: formatNum(kpis.avgTenureLeavers, ' yrs'),
      detail: `Retained avg: ${formatNum(kpis.avgTenureRetained, ' yrs')}`,
      icon: Clock,
      iconWrapperClass: 'bg-blue-50 text-blue-700 border border-blue-100',
      valueClass: 'text-slate-900',
    },
  ];

  const secondaryMetrics = [
    {
      label: 'Voluntary Exits',
      value: kpis.voluntaryExits.toLocaleString(),
      note: 'Employee-initiated separations',
      icon: UserCheck,
      iconColor: 'text-blue-300',
    },
    {
      label: 'Involuntary Exits',
      value: kpis.involuntaryExits.toLocaleString(),
      note: 'Organization-initiated separations',
      icon: UserX,
      iconColor: 'text-purple-300',
    },
    {
      label: 'Voluntary Exit Share',
      value: formatPct(kpis.voluntaryExitPct),
      note: 'Share of total exits that are voluntary',
      icon: Percent,
      iconColor: 'text-blue-300',
    },
    {
      label: 'High-Performer Exits',
      value: kpis.highPerformerExits.toLocaleString(),
      note: `Performance Rating 4–5 (${formatPct(kpis.highPerformerAttritionRate)} group rate)`,
      icon: Award,
      iconColor: 'text-purple-300',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Primary 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {primaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="group bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-500">
                    {card.label}
                  </span>
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 transition-transform duration-200 group-hover:scale-105 ${card.iconWrapperClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div
                  className={`mt-2.5 font-display text-3xl font-bold tracking-tight tabular-nums ${card.valueClass}`}
                >
                  {card.value}
                </div>
              </div>
              <div className="mt-3.5 pt-3 border-t border-slate-100 text-xs text-slate-500 tabular-nums">
                {card.detail}
              </div>
            </div>
          );
        })}
      </div>

      {/* Secondary 4-Column Executive Metrics Strip */}
      <div className="bg-[#0A1324] text-white border border-slate-800 rounded-xl p-5 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 divide-y sm:divide-y-0 sm:divide-x divide-white/10">
          {secondaryMetrics.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className={`${idx > 0 ? 'pt-4 sm:pt-0 sm:pl-5' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-blue-200">
                    {item.label}
                  </span>
                  <Icon className={`h-4 w-4 shrink-0 ${item.iconColor}`} />
                </div>
                <div className="mt-1.5 font-display text-2xl font-bold tracking-tight tabular-nums text-white">
                  {item.value}
                </div>
                <div className="mt-1 text-xs text-slate-400">
                  {item.note}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
