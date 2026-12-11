import React from 'react';
import {
  CalendarClock,
  CheckSquare,
  Compass,
  ShieldCheck,
  Target,
  TrendingDown,
} from 'lucide-react';
import { AttritionStory } from '../types/hr';

interface RecommendationsSectionProps {
  story: AttritionStory;
}

const ACTION_ICONS = [TrendingDown, Target, CheckSquare];

export const RecommendationsSection: React.FC<RecommendationsSectionProps> = ({
  story,
}) => {
  return (
    <section aria-labelledby="recommendations-heading" className="space-y-6">
      <div>
        <div className="text-xs font-semibold text-purple-700">
          HR Retention Recommendations · Business Story Action Plan
        </div>
        <h2
          id="recommendations-heading"
          className="font-display text-xl font-bold text-[#0A1324] mt-0.5"
        >
          C. RECOMMENDED ACTION
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Three practical HR retention strategies based on observed dataset patterns, pairing identified issues with expected business benefits, measurable KPIs, and monitoring periods.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {story.actions.map((action, idx) => {
          const Icon = ACTION_ICONS[idx % ACTION_ICONS.length];
          return (
            <article
              key={action.title}
              className="group bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono-tabular text-xs font-semibold text-blue-700">
                    Recommendation 0{idx + 1}
                  </span>
                  <span className="h-9 w-9 rounded-lg bg-[#0A1324] text-white flex items-center justify-center shrink-0 transition-colors duration-200 group-hover:bg-blue-600">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-[#0A1324]">
                  {action.title}
                </h3>

                <div>
                  <div className="text-[11px] font-semibold tracking-wide text-purple-700 uppercase">
                    Identified Problem
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    {action.problemIdentified}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3.5">
                  <div className="text-[11px] font-semibold tracking-wide text-slate-700 uppercase">
                    Supporting Data &amp; Figures
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 tabular-nums">
                    {action.supportingFigures}
                  </p>
                </div>

                <div>
                  <div className="text-[11px] font-semibold tracking-wide text-blue-700 uppercase">
                    Recommended HR Action
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    {action.actionDetail}
                  </p>
                </div>

                <div>
                  <div className="text-[11px] font-semibold tracking-wide text-slate-700 uppercase">
                    Expected Business Benefit
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {action.expectedBenefit}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                <div>
                  <div className="text-[11px] font-semibold tracking-wide text-slate-800 uppercase">
                    Success Measurement KPI
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 tabular-nums">
                    {action.successMetric}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-700 pt-1">
                  <CalendarClock className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                  <span>
                    <span className="font-semibold">Monitoring Period:</span>{' '}
                    {action.monitoringPeriod}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* D. Management Takeaway */}
      <div className="bg-[#0A1324] text-white border border-slate-800 rounded-xl p-6 sm:p-7">
        <div className="flex items-start gap-3.5">
          <span className="h-9 w-9 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shrink-0 mt-0.5">
            <Compass className="h-4 w-4 text-white" />
          </span>
          <div>
            <h3 className="font-display text-sm font-bold tracking-wide text-blue-300">
              D. MANAGEMENT TAKEAWAY
            </h3>
            <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-slate-100 tabular-nums">
              {story.managementTakeaway}
            </p>
          </div>
        </div>
      </div>

      {/* Ethical Analytics Standard Callout */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl px-5 py-4 flex items-start gap-3 text-xs text-slate-600 leading-relaxed">
        <ShieldCheck className="h-4 w-4 text-blue-700 shrink-0 mt-0.5" />
        <span>{story.ethicalNote}</span>
      </div>
    </section>
  );
};
