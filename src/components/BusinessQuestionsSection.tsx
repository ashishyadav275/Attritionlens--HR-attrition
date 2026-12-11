import React from 'react';
import { BusinessQuestionAnswer } from '../types/hr';

interface BusinessQuestionsSectionProps {
  questions: BusinessQuestionAnswer[];
}

export const BusinessQuestionsSection: React.FC<BusinessQuestionsSectionProps> = ({
  questions,
}) => {
  return (
    <section aria-labelledby="questions-heading" className="space-y-4">
      <div>
        <h2 id="questions-heading" className="font-display text-xl font-bold text-[#0B1426]">
          Five Mandatory Business Questions
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Data-backed answers recalculated live whenever filters or uploaded datasets change.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {questions.map((item) => (
          <article key={item.number} className="p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#0B1426]">
                0{item.number}. {item.question}
              </h3>
              <span className="font-mono-tabular text-xs font-semibold text-blue-700 shrink-0">
                {item.summaryMetric}
              </span>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-slate-700 max-w-4xl">
              {item.answer}
            </p>

            {item.evidencePoints.length > 0 && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pt-3 border-t border-slate-100">
                {item.evidencePoints.map((pt, idx) => (
                  <div
                    key={idx}
                    className="text-xs text-slate-600 flex items-start gap-2 tabular-nums"
                  >
                    <span className="text-purple-600 font-semibold shrink-0" aria-hidden="true">
                      –
                    </span>
                    <span>{pt}</span>
                  </div>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
};
