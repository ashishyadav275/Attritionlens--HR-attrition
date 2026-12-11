import {
  AnalyticsSnapshot,
  AttritionStory,
  BusinessQuestionAnswer,
  CategoryStat,
  EmployeeRecord,
  FactorComparisons,
  FilterOptions,
  FilterState,
  HighPerformerAnalytics,
  KpiMetrics,
  RecommendedAction,
} from '../types/hr';

export const DEFAULT_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
  workMode: 'All',
  overtime: 'All',
  exitType: 'All',
};

export function extractFilterOptions(records: EmployeeRecord[]): FilterOptions {
  const uniqueSorted = (vals: string[]) =>
    Array.from(new Set(vals.filter((v) => v && v.trim() !== ''))).sort((a, b) =>
      a.localeCompare(b)
    );

  return {
    departments: uniqueSorted(records.map((r) => r.Department)),
    jobLevels: uniqueSorted(records.map((r) => r.Job_Level)),
    locations: uniqueSorted(records.map((r) => r.Location)),
    workModes: uniqueSorted(records.map((r) => r.Work_Mode)),
    overtimes: uniqueSorted(records.map((r) => r.Overtime)),
    exitTypes: uniqueSorted(
      records
        .filter((r) => r.Attrition === 'Yes')
        .map((r) => (r.Exit_Type.trim() === '' ? 'Unspecified' : r.Exit_Type))
    ),
  };
}

/**
 * Filters the workforce cohort (headcount denominator) across non-exit workforce attributes.
 * Exit Type filters which exit events are counted without stripping retained employees from the denominator.
 */
export function filterWorkforceCohort(
  records: EmployeeRecord[],
  filters: FilterState
): EmployeeRecord[] {
  return records.filter((r) => {
    if (filters.department !== 'All' && r.Department !== filters.department) {
      return false;
    }
    if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) {
      return false;
    }
    if (filters.location !== 'All' && r.Location !== filters.location) {
      return false;
    }
    if (filters.workMode !== 'All' && r.Work_Mode !== filters.workMode) {
      return false;
    }
    if (filters.overtime !== 'All' && r.Overtime !== filters.overtime) {
      return false;
    }
    return true;
  });
}

/**
 * Filters individual records for table preview & employee-level CSV export.
 * When Exit Type is selected, returns only the matching exited employees.
 */
export function applyFilters(
  records: EmployeeRecord[],
  filters: FilterState
): EmployeeRecord[] {
  const cohort = filterWorkforceCohort(records, filters);
  if (filters.exitType === 'All') return cohort;

  return cohort.filter((r) => {
    const normalizedExitType =
      r.Exit_Type.trim() === '' ? 'Unspecified' : r.Exit_Type;
    return r.Attrition === 'Yes' && normalizedExitType === filters.exitType;
  });
}

function isCountedExit(r: EmployeeRecord, exitTypeFilter: string): boolean {
  if (r.Attrition !== 'Yes') return false;
  if (exitTypeFilter === 'All') return true;
  const normalizedExitType =
    r.Exit_Type.trim() === '' ? 'Unspecified' : r.Exit_Type;
  return normalizedExitType === exitTypeFilter;
}

function mean(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  return valid.reduce((sum, v) => sum + v, 0) / valid.length;
}

function pct(part: number, whole: number): number {
  if (whole <= 0) return 0;
  return (part / whole) * 100;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthYear(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-\d{2}/);
  if (!m) return isoDate;
  const year = m[1];
  const monthIdx = Math.max(0, Math.min(11, parseInt(m[2], 10) - 1));
  return `${MONTH_NAMES[monthIdx]} ${year}`;
}

function computeReportingPeriod(records: EmployeeRecord[]): string {
  const dates = records
    .map((r) => r.Exit_Date.trim())
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  if (dates.length === 0) return 'Current Reporting Cycle';
  const first = formatMonthYear(dates[0]);
  const last = formatMonthYear(dates[dates.length - 1]);
  return first === last ? first : `${first} – ${last}`;
}

export function formatPct(value: number): string {
  return `${value.toFixed(2)}%`;
}

export function formatNum(value: number | null, suffix = ''): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return `${value.toFixed(2)}${suffix}`;
}

function buildGroupStats(
  cohortRecords: EmployeeRecord[],
  keyFn: (r: EmployeeRecord) => string,
  exitTypeFilter: string,
  totalCountedExits: number,
  sortMode: 'rateDesc' | 'order' = 'rateDesc',
  explicitOrder?: string[]
): CategoryStat[] {
  const map = new Map<string, EmployeeRecord[]>();
  for (const r of cohortRecords) {
    const key = keyFn(r) || 'Unspecified';
    const list = map.get(key);
    if (list) list.push(r);
    else map.set(key, [r]);
  }

  const stats: CategoryStat[] = Array.from(map.entries()).map(([label, group]) => {
    const total = group.length;
    const exitsList = group.filter((r) => isCountedExit(r, exitTypeFilter));
    const exits = exitsList.length;
    const retained = group.filter((r) => r.Attrition === 'No').length;
    const voluntaryExits = exitsList.filter(
      (r) => r.Exit_Type.trim().toLowerCase() === 'voluntary'
    ).length;

    return {
      label,
      total,
      exits,
      retained,
      attritionRate: pct(exits, total),
      shareOfExitsPct: pct(exits, totalCountedExits),
      voluntaryExits,
      avgCtcExits: mean(exitsList.map((r) => r.Annual_CTC_Lakh)),
      avgTenureExits: mean(exitsList.map((r) => r.Tenure_Years)),
    };
  });

  if (explicitOrder && explicitOrder.length > 0) {
    const orderIdx = new Map(explicitOrder.map((k, i) => [k, i]));
    stats.sort((a, b) => {
      const ia = orderIdx.get(a.label) ?? 999;
      const ib = orderIdx.get(b.label) ?? 999;
      if (ia !== ib) return ia - ib;
      return a.label.localeCompare(b.label);
    });
  } else if (sortMode === 'rateDesc') {
    stats.sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);
  }

  return stats;
}

function buildSalaryBands(
  cohortRecords: EmployeeRecord[],
  exitTypeFilter: string,
  totalCountedExits: number
): {
  stats: CategoryStat[];
  order: string[];
} {
  const ctcValues = cohortRecords
    .map((r) => r.Annual_CTC_Lakh)
    .filter((v): v is number => v !== null && Number.isFinite(v))
    .sort((a, b) => a - b);

  if (ctcValues.length < 4) {
    const stats = buildGroupStats(
      cohortRecords,
      (r) => (r.Annual_CTC_Lakh === null ? 'Missing CTC' : 'All Compensation'),
      exitTypeFilter,
      totalCountedExits
    );
    return { stats, order: stats.map((s) => s.label) };
  }

  const q1 = ctcValues[Math.floor(ctcValues.length * 0.25)];
  const q2 = ctcValues[Math.floor(ctcValues.length * 0.5)];
  const q3 = ctcValues[Math.floor(ctcValues.length * 0.75)];

  const b1 = `Q1: <= ₹${q1.toFixed(2)}L`;
  const b2 = `Q2: ₹${q1.toFixed(2)}–${q2.toFixed(2)}L`;
  const b3 = `Q3: ₹${q2.toFixed(2)}–${q3.toFixed(2)}L`;
  const b4 = `Q4: > ₹${q3.toFixed(2)}L`;

  const order = [b1, b2, b3, b4];
  const stats = buildGroupStats(
    cohortRecords,
    (r) => {
      if (r.Annual_CTC_Lakh === null) return 'Missing CTC';
      if (r.Annual_CTC_Lakh <= q1) return b1;
      if (r.Annual_CTC_Lakh <= q2) return b2;
      if (r.Annual_CTC_Lakh <= q3) return b3;
      return b4;
    },
    exitTypeFilter,
    totalCountedExits,
    'order',
    [...order, 'Missing CTC']
  );

  return { stats, order };
}

export function computeAnalytics(
  cohortRecords: EmployeeRecord[],
  filters: FilterState
): AnalyticsSnapshot {
  const exitTypeFilter = filters.exitType;
  const isExitTypeFiltered = exitTypeFilter !== 'All';
  const totalHeadcount = cohortRecords.length;

  const exitsList = cohortRecords.filter((r) => isCountedExit(r, exitTypeFilter));
  const retainedList = cohortRecords.filter((r) => r.Attrition === 'No');
  const totalExits = exitsList.length;
  const attritionRate = pct(totalExits, totalHeadcount);

  const voluntaryExits = exitsList.filter(
    (r) => r.Exit_Type.trim().toLowerCase() === 'voluntary'
  ).length;
  const involuntaryExits = exitsList.filter(
    (r) => r.Exit_Type.trim().toLowerCase() === 'involuntary'
  ).length;
  const otherExits = Math.max(0, totalExits - voluntaryExits - involuntaryExits);
  const voluntaryExitPct = pct(voluntaryExits, totalExits);

  const highPerformers = cohortRecords.filter(
    (r) => r.Performance_Rating !== null && r.Performance_Rating >= 4
  );
  const highPerformerExits = exitsList.filter(
    (r) => r.Performance_Rating !== null && r.Performance_Rating >= 4
  ).length;

  const kpis: KpiMetrics = {
    totalHeadcount,
    totalExits,
    attritionRate,
    avgTenureLeavers: mean(exitsList.map((r) => r.Tenure_Years)),
    avgTenureRetained: mean(retainedList.map((r) => r.Tenure_Years)),
    voluntaryExits,
    involuntaryExits,
    otherExits,
    voluntaryExitPct,
    highPerformerExits,
    highPerformerTotal: highPerformers.length,
    highPerformerAttritionRate: pct(highPerformerExits, highPerformers.length),
    isExitTypeFiltered,
    activeExitTypeLabel: exitTypeFilter,
    reportingPeriod: computeReportingPeriod(exitsList.length > 0 ? exitsList : cohortRecords),
  };

  const byDepartment = buildGroupStats(
    cohortRecords,
    (r) => r.Department,
    exitTypeFilter,
    totalExits
  );
  const byJobLevel = buildGroupStats(
    cohortRecords,
    (r) => r.Job_Level,
    exitTypeFilter,
    totalExits
  );
  const byLocation = buildGroupStats(
    cohortRecords,
    (r) => r.Location,
    exitTypeFilter,
    totalExits
  );
  const byWorkMode = buildGroupStats(
    cohortRecords,
    (r) => r.Work_Mode,
    exitTypeFilter,
    totalExits
  );

  // Exit reasons are strictly computed on employees who left (within active Exit Type filter)
  const byExitReason = buildGroupStats(
    exitsList,
    (r) => (r.Exit_Reason.trim() === '' ? 'Unspecified Reason' : r.Exit_Reason),
    exitTypeFilter,
    totalExits
  ).sort((a, b) => b.exits - a.exits);

  const satisfactionOrder = [
    'Rating 1',
    'Rating 2',
    'Rating 3',
    'Rating 4',
    'Rating 5',
    'Missing',
  ];
  const byJobSatisfaction = buildGroupStats(
    cohortRecords,
    (r) =>
      r.Job_Satisfaction === null
        ? 'Missing'
        : `Rating ${Math.round(r.Job_Satisfaction)}`,
    exitTypeFilter,
    totalExits,
    'order',
    satisfactionOrder
  );

  const byOvertime = buildGroupStats(
    cohortRecords,
    (r) => r.Overtime,
    exitTypeFilter,
    totalExits,
    'order',
    ['Yes', 'No', 'Unknown']
  );

  const byManagerRating = buildGroupStats(
    cohortRecords,
    (r) =>
      r.Manager_Rating === null
        ? 'Missing'
        : `Rating ${Math.round(r.Manager_Rating)}`,
    exitTypeFilter,
    totalExits,
    'order',
    satisfactionOrder
  );

  const { stats: bySalaryBand } = buildSalaryBands(
    cohortRecords,
    exitTypeFilter,
    totalExits
  );

  const tenureOrder = ['< 1 Year', '1–3 Years', '3–5 Years', '5+ Years', 'Missing'];
  const byTenureBand = buildGroupStats(
    cohortRecords,
    (r) => {
      if (r.Tenure_Years === null) return 'Missing';
      if (r.Tenure_Years < 1) return '< 1 Year';
      if (r.Tenure_Years < 3) return '1–3 Years';
      if (r.Tenure_Years < 5) return '3–5 Years';
      return '5+ Years';
    },
    exitTypeFilter,
    totalExits,
    'order',
    tenureOrder
  );

  // Exact continuous promotion gap buckets aligned with comparative factor thresholds
  const promoOrder = ['0–1.0 Years', '1.1–3.9 Years', '4.0+ Years', 'Missing'];
  const byPromotionGap = buildGroupStats(
    cohortRecords,
    (r) => {
      if (r.Years_Since_Promotion === null) return 'Missing';
      if (r.Years_Since_Promotion <= 1) return '0–1.0 Years';
      if (r.Years_Since_Promotion < 4) return '1.1–3.9 Years';
      return '4.0+ Years';
    },
    exitTypeFilter,
    totalExits,
    'order',
    promoOrder
  );

  const byPerformanceRating = buildGroupStats(
    cohortRecords,
    (r) =>
      r.Performance_Rating === null
        ? 'Missing'
        : `Rating ${Math.round(r.Performance_Rating)}`,
    exitTypeFilter,
    totalExits,
    'order',
    satisfactionOrder
  );

  const highPerformerExitsList = exitsList.filter(
    (r) => r.Performance_Rating !== null && r.Performance_Rating >= 4
  );
  const highPerformerRetainedList = highPerformers.filter(
    (r) => r.Attrition === 'No'
  );
  const highPerfVoluntaryExits = highPerformerExitsList.filter(
    (r) => r.Exit_Type.trim().toLowerCase() === 'voluntary'
  ).length;
  const highPerfInvoluntaryExits = highPerformerExitsList.filter(
    (r) => r.Exit_Type.trim().toLowerCase() === 'involuntary'
  ).length;

  const highPerformerExitReasons = buildGroupStats(
    highPerformerExitsList,
    (r) => (r.Exit_Reason.trim() === '' ? 'Unspecified Reason' : r.Exit_Reason),
    exitTypeFilter,
    highPerformerExitsList.length
  ).sort((a, b) => b.exits - a.exits);

  const highPerformer: HighPerformerAnalytics = {
    totalHighPerformers: highPerformers.length,
    highPerformerExits: highPerformerExitsList.length,
    highPerformerRetained: highPerformerRetainedList.length,
    highPerformerAttritionRate: pct(highPerformerExitsList.length, highPerformers.length),
    shareOfAllExitsPct: pct(highPerformerExitsList.length, totalExits),
    voluntaryExits: highPerfVoluntaryExits,
    involuntaryExits: highPerfInvoluntaryExits,
    voluntaryExitPct: pct(highPerfVoluntaryExits, highPerformerExitsList.length),
    avgTenureLeavers: mean(highPerformerExitsList.map((r) => r.Tenure_Years)),
    avgTenureRetained: mean(highPerformerRetainedList.map((r) => r.Tenure_Years)),
    avgYearsSincePromotionLeavers: mean(
      highPerformerExitsList.map((r) => r.Years_Since_Promotion)
    ),
    avgYearsSincePromotionRetained: mean(
      highPerformerRetainedList.map((r) => r.Years_Since_Promotion)
    ),
    byDepartment: buildGroupStats(
      highPerformers,
      (r) => r.Department,
      exitTypeFilter,
      highPerformerExitsList.length
    ),
    byJobLevel: buildGroupStats(
      highPerformers,
      (r) => r.Job_Level,
      exitTypeFilter,
      highPerformerExitsList.length
    ),
    byLocation: buildGroupStats(
      highPerformers,
      (r) => r.Location,
      exitTypeFilter,
      highPerformerExitsList.length
    ),
    exitReasons: highPerformerExitReasons,
  };

  // Comparative factor metrics (using identical exitTypeFilter and bucket definitions)
  const otYes = cohortRecords.filter((r) => r.Overtime === 'Yes');
  const otNo = cohortRecords.filter((r) => r.Overtime === 'No');
  const lowSat = cohortRecords.filter(
    (r) => r.Job_Satisfaction !== null && r.Job_Satisfaction <= 2
  );
  const highSat = cohortRecords.filter(
    (r) => r.Job_Satisfaction !== null && r.Job_Satisfaction >= 4
  );
  const lowMgr = cohortRecords.filter(
    (r) => r.Manager_Rating !== null && r.Manager_Rating <= 2
  );
  const highMgr = cohortRecords.filter(
    (r) => r.Manager_Rating !== null && r.Manager_Rating >= 4
  );
  const highPromoGap = cohortRecords.filter(
    (r) => r.Years_Since_Promotion !== null && r.Years_Since_Promotion >= 4
  );
  const lowPromoGap = cohortRecords.filter(
    (r) => r.Years_Since_Promotion !== null && r.Years_Since_Promotion <= 1
  );
  const earlyTenure = cohortRecords.filter(
    (r) => r.Tenure_Years !== null && r.Tenure_Years < 3
  );
  const establishedTenure = cohortRecords.filter(
    (r) => r.Tenure_Years !== null && r.Tenure_Years >= 3
  );

  const factors: FactorComparisons = {
    overtimeYesRate: pct(
      otYes.filter((r) => isCountedExit(r, exitTypeFilter)).length,
      otYes.length
    ),
    overtimeNoRate: pct(
      otNo.filter((r) => isCountedExit(r, exitTypeFilter)).length,
      otNo.length
    ),
    overtimeYesCount: otYes.length,
    overtimeNoCount: otNo.length,
    lowSatisfactionRate: pct(
      lowSat.filter((r) => isCountedExit(r, exitTypeFilter)).length,
      lowSat.length
    ),
    highSatisfactionRate: pct(
      highSat.filter((r) => isCountedExit(r, exitTypeFilter)).length,
      highSat.length
    ),
    lowManagerRatingRate: pct(
      lowMgr.filter((r) => isCountedExit(r, exitTypeFilter)).length,
      lowMgr.length
    ),
    highManagerRatingRate: pct(
      highMgr.filter((r) => isCountedExit(r, exitTypeFilter)).length,
      highMgr.length
    ),
    avgCtcLeavers: mean(exitsList.map((r) => r.Annual_CTC_Lakh)),
    avgCtcRetained: mean(retainedList.map((r) => r.Annual_CTC_Lakh)),
    avgPromoGapLeavers: mean(exitsList.map((r) => r.Years_Since_Promotion)),
    avgPromoGapRetained: mean(retainedList.map((r) => r.Years_Since_Promotion)),
    avgWorkLifeLeavers: mean(exitsList.map((r) => r.Work_Life_Balance)),
    avgWorkLifeRetained: mean(retainedList.map((r) => r.Work_Life_Balance)),
    highPromoGapRate: pct(
      highPromoGap.filter((r) => isCountedExit(r, exitTypeFilter)).length,
      highPromoGap.length
    ),
    lowPromoGapRate: pct(
      lowPromoGap.filter((r) => isCountedExit(r, exitTypeFilter)).length,
      lowPromoGap.length
    ),
    earlyTenureRate: pct(
      earlyTenure.filter((r) => isCountedExit(r, exitTypeFilter)).length,
      earlyTenure.length
    ),
    establishedTenureRate: pct(
      establishedTenure.filter((r) => isCountedExit(r, exitTypeFilter)).length,
      establishedTenure.length
    ),
  };

  const questions = generateBusinessQuestions(
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    bySalaryBand,
    highPerformerExitReasons,
    factors
  );

  const story = generateAttritionStory(
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    bySalaryBand,
    byExitReason,
    highPerformerExitReasons,
    factors,
    filters
  );

  return {
    kpis,
    byDepartment,
    byJobLevel,
    byLocation,
    byWorkMode,
    byExitReason,
    byJobSatisfaction,
    byOvertime,
    byManagerRating,
    bySalaryBand,
    byTenureBand,
    byPromotionGap,
    byPerformanceRating,
    highPerformerExitReasons,
    highPerformer,
    factors,
    questions,
    story,
  };
}

function generateBusinessQuestions(
  kpis: KpiMetrics,
  byDept: CategoryStat[],
  byLevel: CategoryStat[],
  byLoc: CategoryStat[],
  bySalary: CategoryStat[],
  highPerfReasons: CategoryStat[],
  factors: FactorComparisons
): BusinessQuestionAnswer[] {
  if (kpis.totalHeadcount === 0) {
    return [1, 2, 3, 4, 5].map((num) => ({
      number: num,
      question: [
        'What is the overall attrition rate, and how much of it is voluntary?',
        'Which departments, job levels and locations have the highest attrition rates?',
        'How are overtime, satisfaction, manager rating, pay, tenure and promotion gap related to attrition?',
        'Are strong performers (Performance_Rating 4 or 5) leaving, and why?',
        'What three actions should HR take first, and how will success be measured?',
      ][num - 1],
      summaryMetric: 'No matching records',
      answer:
        'No employee records match the current filter selection. Reset filters to restore calculations.',
      evidencePoints: [],
    }));
  }

  const topDept = byDept[0];
  const secondDept = byDept[1];
  const topLevel = byLevel[0];
  const topLoc = byLoc[0];
  const lowestSalary = bySalary[0];
  const highestSalary = bySalary[bySalary.length - 1];
  const topHighPerfReason = highPerfReasons[0];
  const secondHighPerfReason = highPerfReasons[1];

  const exitScopeText = kpis.isExitTypeFiltered
    ? `${kpis.activeExitTypeLabel.toLowerCase()} exits`
    : 'total exits';

  const q1: BusinessQuestionAnswer = {
    number: 1,
    question: 'What is the overall attrition rate, and how much of it is voluntary?',
    summaryMetric: `${formatPct(kpis.attritionRate)} · ${formatPct(kpis.voluntaryExitPct)} voluntary`,
    answer: `Across ${kpis.totalHeadcount.toLocaleString()} employees in the active workforce cohort, ${kpis.totalExits.toLocaleString()} ${exitScopeText} occurred—producing an attrition rate of ${formatPct(kpis.attritionRate)}. Of these ${kpis.totalExits.toLocaleString()} exits, ${kpis.voluntaryExits.toLocaleString()} (${formatPct(kpis.voluntaryExitPct)}) were employee-initiated voluntary departures, while ${kpis.involuntaryExits.toLocaleString()} (${formatPct(pct(kpis.involuntaryExits, kpis.totalExits))}) were involuntary separations.`,
    evidencePoints: [
      `Workforce Headcount: ${kpis.totalHeadcount.toLocaleString()} employees`,
      `Counted Exits: ${kpis.totalExits.toLocaleString()} (${formatPct(kpis.attritionRate)} of headcount)`,
      `Voluntary Exits: ${kpis.voluntaryExits.toLocaleString()} (${formatPct(kpis.voluntaryExitPct)} of counted exits)`,
      `Involuntary Exits: ${kpis.involuntaryExits.toLocaleString()} (${formatPct(pct(kpis.involuntaryExits, kpis.totalExits))} of counted exits)`,
    ],
  };

  const q2: BusinessQuestionAnswer = {
    number: 2,
    question: 'Which departments, job levels and locations have the highest attrition rates?',
    summaryMetric: `${topDept?.label ?? '—'} (${formatPct(topDept?.attritionRate ?? 0)}) · ${topLevel?.label ?? '—'}`,
    answer: `Attrition varies sharply across organizational segments. By department, ${topDept?.label ?? 'N/A'} records the highest observed attrition rate at ${formatPct(topDept?.attritionRate ?? 0)} (${topDept?.exits ?? 0} exits of ${topDept?.total ?? 0})${secondDept ? `, followed by ${secondDept.label} at ${formatPct(secondDept.attritionRate)} (${secondDept.exits} of ${secondDept.total})` : ''}. Across job levels, ${topLevel?.label ?? 'N/A'} leads at ${formatPct(topLevel?.attritionRate ?? 0)} (${topLevel?.exits ?? 0} of ${topLevel?.total ?? 0}), and among locations, ${topLoc?.label ?? 'N/A'} shows the highest exit rate at ${formatPct(topLoc?.attritionRate ?? 0)} (${topLoc?.exits ?? 0} of ${topLoc?.total ?? 0}).`,
    evidencePoints: [
      topDept
        ? `Top Department: ${topDept.label} — ${formatPct(topDept.attritionRate)} (${topDept.exits}/${topDept.total})`
        : '',
      secondDept
        ? `Runner-Up Department: ${secondDept.label} — ${formatPct(secondDept.attritionRate)} (${secondDept.exits}/${secondDept.total})`
        : '',
      topLevel
        ? `Highest-Attrition Job Level: ${topLevel.label} — ${formatPct(topLevel.attritionRate)} (${topLevel.exits}/${topLevel.total})`
        : '',
      topLoc
        ? `Highest-Attrition Location: ${topLoc.label} — ${formatPct(topLoc.attritionRate)} (${topLoc.exits}/${topLoc.total})`
        : '',
    ].filter(Boolean),
  };

  const ctcDiff =
    factors.avgCtcLeavers !== null && factors.avgCtcRetained !== null
      ? `Leavers averaged ₹${factors.avgCtcLeavers.toFixed(2)}L CTC vs ₹${factors.avgCtcRetained.toFixed(2)}L for retained staff`
      : 'Compensation data unavailable';

  const q3: BusinessQuestionAnswer = {
    number: 3,
    question:
      'How are overtime, satisfaction, manager rating, pay, tenure and promotion gap related to attrition?',
    summaryMetric: `OT ${formatPct(factors.overtimeYesRate)} vs ${formatPct(factors.overtimeNoRate)} · Low Sat ${formatPct(factors.lowSatisfactionRate)}`,
    answer: `Observed associations (correlational, not causal proof) show clear separation across workload, sentiment, leadership, pay, and tenure. Employees working overtime exhibit an attrition rate of ${formatPct(factors.overtimeYesRate)} compared with ${formatPct(factors.overtimeNoRate)} without overtime. Low job satisfaction (ratings 1–2) is associated with ${formatPct(factors.lowSatisfactionRate)} attrition versus ${formatPct(factors.highSatisfactionRate)} for high satisfaction (4–5), and low manager ratings (1–2) correspond to ${formatPct(factors.lowManagerRatingRate)} attrition versus ${formatPct(factors.highManagerRatingRate)} for ratings 4–5. ${ctcDiff}. Early-tenure employees (<3 years) leave at ${formatPct(factors.earlyTenureRate)} versus ${formatPct(factors.establishedTenureRate)} for 3+ years (avg leaver tenure: ${formatNum(kpis.avgTenureLeavers, ' yrs')}). Across promotion gaps, 4.0+ years shows ${formatPct(factors.highPromoGapRate)} attrition and 0–1.0 years shows ${formatPct(factors.lowPromoGapRate)}.`,
    evidencePoints: [
      `Overtime Association: ${formatPct(factors.overtimeYesRate)} (Overtime = Yes) vs ${formatPct(factors.overtimeNoRate)} (Overtime = No)`,
      `Job Satisfaction (1–2 vs 4–5): ${formatPct(factors.lowSatisfactionRate)} vs ${formatPct(factors.highSatisfactionRate)}`,
      `Manager Rating (1–2 vs 4–5): ${formatPct(factors.lowManagerRatingRate)} vs ${formatPct(factors.highManagerRatingRate)}`,
      `Pay Quartiles: ${lowestSalary ? `${lowestSalary.label} (${formatPct(lowestSalary.attritionRate)})` : '—'} vs ${highestSalary ? `${highestSalary.label} (${formatPct(highestSalary.attritionRate)})` : '—'}`,
      `Tenure (<3 yrs vs 3+ yrs): ${formatPct(factors.earlyTenureRate)} vs ${formatPct(factors.establishedTenureRate)}; Avg leaver tenure ${formatNum(kpis.avgTenureLeavers, ' yrs')}`,
      `Promotion Gap (0–1.0 yr vs 4.0+ yrs): ${formatPct(factors.lowPromoGapRate)} vs ${formatPct(factors.highPromoGapRate)}`,
    ],
  };

  const highPerfShareOfExits = pct(kpis.highPerformerExits, kpis.totalExits);
  const q4: BusinessQuestionAnswer = {
    number: 4,
    question: 'Are strong performers (Performance_Rating 4 or 5) leaving, and why?',
    summaryMetric: `${kpis.highPerformerExits} exits (${formatPct(kpis.highPerformerAttritionRate)} rate)`,
    answer: `Yes—${kpis.highPerformerExits.toLocaleString()} high-performing employees (rated 4 or 5) exited out of ${kpis.highPerformerTotal.toLocaleString()} in that group, representing a segment attrition rate of ${formatPct(kpis.highPerformerAttritionRate)} and ${formatPct(highPerfShareOfExits)} of all counted exits. Among departing high performers, the leading documented exit reasons are ${topHighPerfReason ? `${topHighPerfReason.label} (${topHighPerfReason.exits} exits, ${formatPct(pct(topHighPerfReason.exits, kpis.highPerformerExits))})` : 'not recorded'}${secondHighPerfReason ? ` and ${secondHighPerfReason.label} (${secondHighPerfReason.exits} exits, ${formatPct(pct(secondHighPerfReason.exits, kpis.highPerformerExits))})` : ''}.`,
    evidencePoints: [
      `High-Performer Headcount (Rating 4–5): ${kpis.highPerformerTotal.toLocaleString()}`,
      `High-Performer Exits: ${kpis.highPerformerExits.toLocaleString()} (${formatPct(kpis.highPerformerAttritionRate)} segment attrition; ${formatPct(highPerfShareOfExits)} of all exits)`,
      topHighPerfReason
        ? `Primary Exit Reason: ${topHighPerfReason.label} (${topHighPerfReason.exits} exits)`
        : 'No high-performer exits in current filter',
      secondHighPerfReason
        ? `Secondary Exit Reason: ${secondHighPerfReason.label} (${secondHighPerfReason.exits} exits)`
        : '',
    ].filter(Boolean),
  };

  const actions = buildRecommendedActions(
    kpis,
    byDept,
    byLevel,
    bySalary,
    highPerfReasons,
    factors
  );
  const q5: BusinessQuestionAnswer = {
    number: 5,
    question:
      'What three actions should HR take first, and how will success be measured?',
    summaryMetric: '3 systemic interventions + quarterly KPIs',
    answer: `HR should focus on systemic process changes rather than individual profiling: (1) ${actions[0].title} (${actions[0].monitoringPeriod}); (2) ${actions[1].title} (${actions[1].monitoringPeriod}); and (3) ${actions[2].title} (${actions[2].monitoringPeriod}). Each initiative pairs clear supporting data with measurable retention targets.`,
    evidencePoints: actions.map(
      (a, idx) => `Action ${idx + 1}: ${a.title} — KPI: ${a.successMetric}`
    ),
  };

  return [q1, q2, q3, q4, q5];
}

function buildRecommendedActions(
  kpis: KpiMetrics,
  byDept: CategoryStat[],
  byLevel: CategoryStat[],
  bySalary: CategoryStat[],
  highPerfReasons: CategoryStat[],
  factors: FactorComparisons
): RecommendedAction[] {
  const topDept = byDept[0];
  const topLevel = byLevel[0];
  const lowestSalary = bySalary[0];
  const topHighPerfReason = highPerfReasons[0];
  const hasBothOtGroups =
    factors.overtimeYesCount > 0 && factors.overtimeNoCount > 0;
  const otDelta = hasBothOtGroups
    ? factors.overtimeYesRate - factors.overtimeNoRate
    : 0;

  const wlbLeaverText =
    factors.avgWorkLifeLeavers !== null
      ? `${factors.avgWorkLifeLeavers.toFixed(2)}/5`
      : 'not recorded';

  const otComparisonText = hasBothOtGroups
    ? `Overtime = Yes attrition is ${formatPct(factors.overtimeYesRate)} vs ${formatPct(factors.overtimeNoRate)} for Overtime = No (${otDelta >= 0 ? '+' : ''}${otDelta.toFixed(2)} pts)`
    : factors.overtimeYesCount > 0
      ? `Overtime = Yes cohort attrition is ${formatPct(factors.overtimeYesRate)} (${factors.overtimeYesCount} employees)`
      : `Overtime = No cohort attrition is ${formatPct(factors.overtimeNoRate)} (${factors.overtimeNoCount} employees)`;

  const action1Figures = topDept
    ? `${otComparisonText}; ${topDept.label} leads departments at ${formatPct(topDept.attritionRate)} (${topDept.exits} exits of ${topDept.total}); avg Work-Life Balance of leavers is ${wlbLeaverText}.`
    : `${otComparisonText}; avg Work-Life Balance of leavers is ${wlbLeaverText}.`;

  const action2Figures = `${kpis.highPerformerExits.toLocaleString()} of ${kpis.highPerformerTotal.toLocaleString()} high performers (Rating 4–5) exited (${formatPct(kpis.highPerformerAttritionRate)})${topHighPerfReason ? `, led by "${topHighPerfReason.label}" (${topHighPerfReason.exits} exits)` : ''}; ${lowestSalary ? `${lowestSalary.label} shows ${formatPct(lowestSalary.attritionRate)} attrition (${lowestSalary.exits}/${lowestSalary.total})` : ''}${factors.avgCtcLeavers !== null && factors.avgCtcRetained !== null ? `; leavers averaged ₹${factors.avgCtcLeavers.toFixed(2)}L CTC vs ₹${factors.avgCtcRetained.toFixed(2)}L for retained staff` : ''}.`;

  const action3Figures = `Low manager ratings (1–2) show ${formatPct(factors.lowManagerRatingRate)} attrition vs ${formatPct(factors.highManagerRatingRate)} for ratings 4–5; low job satisfaction (1–2) shows ${formatPct(factors.lowSatisfactionRate)} vs ${formatPct(factors.highSatisfactionRate)} for ratings 4–5; early-tenure staff (<3 yrs) exit at ${formatPct(factors.earlyTenureRate)} (avg leaver tenure: ${formatNum(kpis.avgTenureLeavers, ' yrs')}).`;

  const otBaseRate =
    factors.overtimeYesCount > 0
      ? factors.overtimeYesRate
      : kpis.attritionRate;
  const otTarget = Math.max(
    hasBothOtGroups ? factors.overtimeNoRate : Math.max(0, otBaseRate - 5),
    otBaseRate - Math.max(4, Math.abs(otDelta) * 0.4)
  );
  const hpTarget = Math.max(15, kpis.highPerformerAttritionRate * 0.75);
  const mgrTarget = Math.max(
    factors.highManagerRatingRate,
    factors.lowManagerRatingRate - 6
  );

  return [
    {
      title: 'Rebalance Overtime & Shift Workload Governance',
      problemIdentified: `Employees ${factors.overtimeYesCount > 0 ? 'working overtime and ' : ''}in ${topDept?.label ?? 'high-volume units'} experience elevated departure rates alongside work-life strain.`,
      supportingFigures: action1Figures,
      actionDetail: `Audit recurring overtime hours in ${topDept?.label ?? 'priority departments'} and ${topLevel?.label ?? 'entry-to-mid levels'}, introduce rotational shift coverage caps, and schedule monthly workload reviews before burnout builds.`,
      expectedBenefit: `Lowers workload burnout in ${topDept?.label ?? 'priority teams'}, stabilizes shift coverage, and reduces avoidable voluntary resignations.`,
      successMetric: `Reduce ${factors.overtimeYesCount > 0 ? 'overtime-group' : 'priority-department'} attrition from ${formatPct(otBaseRate)} toward ${formatPct(otTarget)} and reduce exits citing Work-life balance.`,
      monitoringPeriod: 'Quarterly review over 6 months (2 quarters)',
    },
    {
      title: 'Pay-Band Alignment & High-Performer Career Pathing',
      problemIdentified: `Strong performers (rated 4–5) and lower-compensation bands are leaving at elevated rates, citing pay competitiveness and limited career progression.`,
      supportingFigures: action2Figures,
      actionDetail: `Conduct a market compensation benchmark for ${lowestSalary?.label ?? 'entry-to-mid pay bands'} and top-rated talent, and introduce clear 12-to-24-month promotion and skill-progression criteria.`,
      expectedBenefit: `Retains high-impact institutional talent, closes external pay gaps, and improves career progression clarity for top performers.`,
      successMetric: `Lower high-performer attrition from ${formatPct(kpis.highPerformerAttritionRate)} below ${formatPct(hpTarget)} and cut exits citing Better pay or Career growth by 25%.`,
      monitoringPeriod: 'Semi-annual cycle over 12 months (with 90-day pay audit)',
    },
    {
      title: 'Manager Coaching & Structured Early-Tenure Check-Ins',
      problemIdentified: `Teams reporting lower manager ratings (1–2), lower job satisfaction (1–2), and employees within their first 3 years show concentrated exit risk.`,
      supportingFigures: action3Figures,
      actionDetail: `Deliver practical people-management coaching for supervisors, add confidential quarterly pulse surveys, and standardize 30-60-90-day and 6-month onboarding check-ins across ${topLevel?.label ?? 'early-career'} cohorts.`,
      expectedBenefit: `Strengthens manager-employee trust, accelerates early-tenure integration, and lowers replacement and onboarding costs.`,
      successMetric: `Reduce attrition in low-manager-rating cohorts from ${formatPct(factors.lowManagerRatingRate)} toward ${formatPct(mgrTarget)} and lift average leaver tenure above ${formatNum(kpis.avgTenureLeavers, ' yrs')}.`,
      monitoringPeriod: 'Monthly pulse check-ins over 6 months',
    },
  ];
}

function generateAttritionStory(
  kpis: KpiMetrics,
  byDept: CategoryStat[],
  byLevel: CategoryStat[],
  byLoc: CategoryStat[],
  bySalary: CategoryStat[],
  byExitReason: CategoryStat[],
  highPerfReasons: CategoryStat[],
  factors: FactorComparisons,
  filters: FilterState
): AttritionStory {
  if (kpis.totalHeadcount === 0) {
    return {
      headlineFinding: 'No employee records match the selected filters.',
      context:
        'No employees fall inside the current filter combination. Clear or adjust one or more filters to view the workforce context.',
      insight:
        'At least one employee record is needed to summarize department, job-level, location, and exit-reason patterns.',
      insightHighlights: [],
      actions: [
        {
          title: 'Reset Active Filters',
          problemIdentified: 'Current filter combination returned zero matching records.',
          supportingFigures: '0 of selected records matched.',
          actionDetail: 'Click "Reset All Filters" to restore the active dataset.',
          expectedBenefit: 'Restores complete workforce visibility across all segments.',
          successMetric: 'Full cohort restored.',
          monitoringPeriod: 'Immediate',
        },
      ],
      managementTakeaway:
        'Reset the dashboard filters to restore full workforce visibility before reviewing retention priorities.',
      ethicalNote:
        'Ethical Guardrail: Observed relationships reflect statistical associations in aggregate dataset records, not causal proof. Recommendations target organizational systems, never individuals or demographic attributes.',
    };
  }

  const activeScopeParts: string[] = [];
  if (filters.department !== 'All') activeScopeParts.push(`Department: ${filters.department}`);
  if (filters.jobLevel !== 'All') activeScopeParts.push(`Job Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') activeScopeParts.push(`Location: ${filters.location}`);
  if (filters.workMode !== 'All') activeScopeParts.push(`Work Mode: ${filters.workMode}`);
  if (filters.overtime !== 'All') activeScopeParts.push(`Overtime: ${filters.overtime}`);
  if (filters.exitType !== 'All') activeScopeParts.push(`Exit Type: ${filters.exitType}`);
  const scopeDesc =
    activeScopeParts.length > 0
      ? `In this filtered view (${activeScopeParts.join(' · ')})`
      : 'Across the entire organization';

  const topDept = byDept[0];
  const topLevel = byLevel[0];
  const topLoc = byLoc[0];
  const lowestSalary = bySalary[0];
  const highestSalary = bySalary[bySalary.length - 1];
  const topThreeReasons = byExitReason.slice(0, 3);
  const hasBothOtGroups =
    factors.overtimeYesCount > 0 && factors.overtimeNoCount > 0;
  const otDelta = hasBothOtGroups
    ? factors.overtimeYesRate - factors.overtimeNoRate
    : 0;

  const rateDescriptor = kpis.isExitTypeFiltered
    ? `${kpis.activeExitTypeLabel.toLowerCase()} attrition rate`
    : 'overall attrition rate';

  // 1. HEADLINE FINDING
  const headlineFinding =
    kpis.totalExits === 0
      ? `${scopeDesc}, 0.00% attrition was recorded across all ${kpis.totalHeadcount.toLocaleString()} employees.`
      : hasBothOtGroups && otDelta >= 5
        ? `Workforce attrition stands at ${formatPct(kpis.attritionRate)} (${formatPct(kpis.voluntaryExitPct)} voluntary), with ${topDept?.label ?? 'frontline teams'} (${formatPct(topDept?.attritionRate ?? 0)}) and overtime-heavy roles (${formatPct(factors.overtimeYesRate)} vs ${formatPct(factors.overtimeNoRate)}) showing the sharpest exit concentration.`
        : `Workforce attrition stands at ${formatPct(kpis.attritionRate)} (${kpis.totalExits.toLocaleString()} exits, ${formatPct(kpis.voluntaryExitPct)} voluntary), led by ${topDept?.label ?? 'priority departments'} (${formatPct(topDept?.attritionRate ?? 0)}) and ${kpis.highPerformerExits.toLocaleString()} high-performer departures.`;

  // 2. CONTEXT
  const context = `${scopeDesc}, the total workforce comprises ${kpis.totalHeadcount.toLocaleString()} employees, of whom ${kpis.totalExits.toLocaleString()} left during ${kpis.reportingPeriod}—an ${rateDescriptor} of ${formatPct(kpis.attritionRate)}. Voluntary exits account for ${formatPct(kpis.voluntaryExitPct)} of all separations (${kpis.voluntaryExits.toLocaleString()} employees), while involuntary separations represent ${kpis.involuntaryExits.toLocaleString()} exits (${formatPct(pct(kpis.involuntaryExits, kpis.totalExits))}). Employees who left stayed an average of ${formatNum(kpis.avgTenureLeavers, ' years')}, compared with ${formatNum(kpis.avgTenureRetained, ' years')} among retained staff.`;

  // 3. INSIGHT
  const reasonsSummaryText =
    topThreeReasons.length > 0
      ? topThreeReasons
          .map(
            (r) =>
              `${r.label} (${r.exits} exits, ${formatPct(r.shareOfExitsPct)})`
          )
          .join(', ')
      : 'no recorded exit reasons in this slice';

  const highPerfShareOfExits = pct(kpis.highPerformerExits, kpis.totalExits);
  const topHighPerfReason = highPerfReasons[0];

  const deptInsight = topDept
    ? `Department hotspot: ${topDept.label} records the highest attrition rate at ${formatPct(topDept.attritionRate)} (${topDept.exits} exits of ${topDept.total} staff).`
    : 'Department data unavailable.';
  const levelInsight = topLevel
    ? `Job-level hotspot: ${topLevel.label} has the highest attrition rate at ${formatPct(topLevel.attritionRate)} (${topLevel.exits} exits of ${topLevel.total} staff).`
    : 'Job-level data unavailable.';
  const locInsight = topLoc
    ? `Location hotspot: ${topLoc.label} leads office hubs at ${formatPct(topLoc.attritionRate)} (${topLoc.exits} exits of ${topLoc.total} staff).`
    : 'Location data unavailable.';
  const otInsight = hasBothOtGroups
    ? `Overtime association: Employees working overtime show ${formatPct(factors.overtimeYesRate)} attrition compared with ${formatPct(factors.overtimeNoRate)} among non-overtime staff (statistical association, not causal proof).`
    : factors.overtimeYesCount > 0
      ? `Overtime cohort: All ${factors.overtimeYesCount.toLocaleString()} employees in this view work overtime, recording ${formatPct(factors.overtimeYesRate)} attrition.`
      : `Overtime cohort: All ${factors.overtimeNoCount.toLocaleString()} employees in this view work without overtime, recording ${formatPct(factors.overtimeNoRate)} attrition.`;
  const satInsight = `Job satisfaction association: Low satisfaction (ratings 1–2) is associated with ${formatPct(factors.lowSatisfactionRate)} attrition versus ${formatPct(factors.highSatisfactionRate)} for high satisfaction (ratings 4–5).`;
  const mgrInsight = `Manager rating association: Low manager ratings (1–2) correspond to ${formatPct(factors.lowManagerRatingRate)} attrition versus ${formatPct(factors.highManagerRatingRate)} for ratings 4–5.`;
  const payInsight =
    factors.avgCtcLeavers !== null && factors.avgCtcRetained !== null
      ? `Compensation & pay bands: Leavers averaged ₹${factors.avgCtcLeavers.toFixed(2)}L CTC vs ₹${factors.avgCtcRetained.toFixed(2)}L retained${lowestSalary && highestSalary ? ` (${lowestSalary.label}: ${formatPct(lowestSalary.attritionRate)} vs ${highestSalary.label}: ${formatPct(highestSalary.attritionRate)})` : ''}.`
      : 'Compensation data unavailable.';
  const tenurePromoInsight = `Tenure & promotion gap: Early-tenure staff (<3 yrs) exit at ${formatPct(factors.earlyTenureRate)} vs ${formatPct(factors.establishedTenureRate)} for 3+ yrs; promotion gaps of 4.0+ yrs show ${formatPct(factors.highPromoGapRate)} attrition vs ${formatPct(factors.lowPromoGapRate)} for 0–1.0 yr.`;
  const hpInsight = `High-performer departures: Yes—${kpis.highPerformerExits.toLocaleString()} strong performers (Performance Rating 4 or 5) left out of ${kpis.highPerformerTotal.toLocaleString()} (${formatPct(kpis.highPerformerAttritionRate)} segment rate, ${formatPct(highPerfShareOfExits)} of all exits)${topHighPerfReason ? `, most often citing "${topHighPerfReason.label}" (${topHighPerfReason.exits} exits)` : ''}.`;
  const reasonsInsight = `Leading exit reasons: The most frequently recorded reasons among leavers are ${reasonsSummaryText}.`;

  const otNarrativeClause = hasBothOtGroups
    ? `Overtime is strongly associated with higher turnover (${formatPct(factors.overtimeYesRate)} vs ${formatPct(factors.overtimeNoRate)} without overtime)`
    : factors.overtimeYesCount > 0
      ? `Within this overtime-only selection, the exit rate stands at ${formatPct(factors.overtimeYesRate)}`
      : `Within this non-overtime selection, the exit rate stands at ${formatPct(factors.overtimeNoRate)}`;

  const insight = `Departures are concentrated in specific teams, early career levels, and high-pressure working conditions rather than spread evenly. ${topDept?.label ?? 'Leading departments'} (${formatPct(topDept?.attritionRate ?? 0)}), ${topLevel?.label ?? 'entry roles'} (${formatPct(topLevel?.attritionRate ?? 0)}), and ${topLoc?.label ?? 'key hubs'} (${formatPct(topLoc?.attritionRate ?? 0)}) show the highest observed exit rates. ${otNarrativeClause}, low job satisfaction (1–2) corresponds to ${formatPct(factors.lowSatisfactionRate)} attrition (vs ${formatPct(factors.highSatisfactionRate)} for 4–5), and low manager ratings (1–2) show ${formatPct(factors.lowManagerRatingRate)} (vs ${formatPct(factors.highManagerRatingRate)} for 4–5). Pay, tenure, and promotion spacing also show clear patterns: leavers average ${formatNum(kpis.avgTenureLeavers, ' yrs')} tenure and ${factors.avgCtcLeavers !== null ? `₹${factors.avgCtcLeavers.toFixed(2)}L CTC` : 'similar CTC'}, while early-tenure staff (<3 yrs) exit at ${formatPct(factors.earlyTenureRate)} and 4.0+ year promotion gaps stand at ${formatPct(factors.highPromoGapRate)}. Strong performers (rated 4–5) are also leaving—${kpis.highPerformerExits.toLocaleString()} exited (${formatPct(kpis.highPerformerAttritionRate)} of top performers). Across all exits, the leading recorded reasons are ${reasonsSummaryText}. These findings describe observed patterns in the dataset and do not prove causation.`;

  const insightHighlights = [
    deptInsight,
    levelInsight,
    locInsight,
    otInsight,
    satInsight,
    mgrInsight,
    payInsight,
    tenurePromoInsight,
    hpInsight,
    reasonsInsight,
  ];

  const actions = buildRecommendedActions(
    kpis,
    byDept,
    byLevel,
    bySalary,
    highPerfReasons,
    factors
  );

  // 5. MANAGEMENT TAKEAWAY
  const primaryPressurePhrase =
    factors.overtimeYesCount > 0
      ? `overtime workload (${formatPct(factors.overtimeYesRate)} attrition when overtime is present)`
      : `low job satisfaction (${formatPct(factors.lowSatisfactionRate)} attrition at ratings 1–2)`;

  const managementTakeaway =
    kpis.totalExits === 0
      ? `With zero exits recorded in this filtered cohort, HR leadership should preserve current workload balance and manager check-in practices while monitoring broader department trends.`
      : `HR management should focus first on stabilizing ${topDept?.label ?? 'high-attrition departments'} (${formatPct(topDept?.attritionRate ?? 0)}) and ${topLevel?.label ?? 'early-career levels'} (${formatPct(topLevel?.attritionRate ?? 0)}) by addressing the two largest voluntary pressure points in the data: ${primaryPressurePhrase} and pay/manager experience (${topThreeReasons[0]?.label ?? 'Better pay'} and ${topThreeReasons[1]?.label ?? 'Manager relationship'}). Prioritizing high-performer retention (${kpis.highPerformerExits.toLocaleString()} exits) during the next two quarters will protect institutional capability while lowering overall replacement costs.`;

  return {
    headlineFinding,
    context,
    insight,
    insightHighlights,
    actions,
    managementTakeaway,
    ethicalNote:
      'Ethical Analytics Standard: Findings are calculated strictly from the loaded dataset. Observed relationships represent statistical associations rather than causal proof, no individual employee is targeted, and demographic attributes (gender, age) are never used for evaluative judgment.',
  };
}
