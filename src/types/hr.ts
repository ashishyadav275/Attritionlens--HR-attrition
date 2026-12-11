export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export type RequiredColumn = (typeof REQUIRED_COLUMNS)[number];

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number | null;
  Tenure_Years: number | null;
  Annual_CTC_Lakh: number | null;
  Work_Mode: string;
  Commute_Minutes: number | null;
  Overtime: 'Yes' | 'No' | 'Unknown';
  Job_Satisfaction: number | null;
  Work_Life_Balance: number | null;
  Manager_Rating: number | null;
  Performance_Rating: number | null;
  Years_Since_Promotion: number | null;
  Training_Hours: number | null;
  Attrition: 'Yes' | 'No';
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
  workMode: string;
  overtime: string;
  exitType: string;
}

export interface FilterOptions {
  departments: string[];
  jobLevels: string[];
  locations: string[];
  workModes: string[];
  overtimes: string[];
  exitTypes: string[];
}

export interface KpiMetrics {
  totalHeadcount: number;
  totalExits: number;
  attritionRate: number;
  avgTenureLeavers: number | null;
  avgTenureRetained: number | null;
  voluntaryExits: number;
  involuntaryExits: number;
  otherExits: number;
  voluntaryExitPct: number;
  highPerformerExits: number;
  highPerformerTotal: number;
  highPerformerAttritionRate: number;
  isExitTypeFiltered: boolean;
  activeExitTypeLabel: string;
  reportingPeriod: string;
}

export interface CategoryStat {
  label: string;
  total: number;
  exits: number;
  retained: number;
  attritionRate: number;
  shareOfExitsPct: number;
  voluntaryExits: number;
  avgCtcExits: number | null;
  avgTenureExits: number | null;
}

export interface FactorComparisons {
  overtimeYesRate: number;
  overtimeNoRate: number;
  overtimeYesCount: number;
  overtimeNoCount: number;
  lowSatisfactionRate: number;
  highSatisfactionRate: number;
  lowManagerRatingRate: number;
  highManagerRatingRate: number;
  avgCtcLeavers: number | null;
  avgCtcRetained: number | null;
  avgPromoGapLeavers: number | null;
  avgPromoGapRetained: number | null;
  avgWorkLifeLeavers: number | null;
  avgWorkLifeRetained: number | null;
  highPromoGapRate: number;
  lowPromoGapRate: number;
  earlyTenureRate: number;
  establishedTenureRate: number;
}

export interface BusinessQuestionAnswer {
  number: number;
  question: string;
  summaryMetric: string;
  answer: string;
  evidencePoints: string[];
}

export interface RecommendedAction {
  title: string;
  problemIdentified: string;
  supportingFigures: string;
  actionDetail: string;
  expectedBenefit: string;
  successMetric: string;
  monitoringPeriod: string;
}

export interface AttritionStory {
  headlineFinding: string;
  context: string;
  insight: string;
  insightHighlights: string[];
  actions: RecommendedAction[];
  managementTakeaway: string;
  ethicalNote: string;
}

export interface HighPerformerAnalytics {
  totalHighPerformers: number;
  highPerformerExits: number;
  highPerformerRetained: number;
  highPerformerAttritionRate: number;
  shareOfAllExitsPct: number;
  voluntaryExits: number;
  involuntaryExits: number;
  voluntaryExitPct: number;
  avgTenureLeavers: number | null;
  avgTenureRetained: number | null;
  avgYearsSincePromotionLeavers: number | null;
  avgYearsSincePromotionRetained: number | null;
  byDepartment: CategoryStat[];
  byJobLevel: CategoryStat[];
  byLocation: CategoryStat[];
  exitReasons: CategoryStat[];
}

export interface AnalyticsSnapshot {
  kpis: KpiMetrics;
  byDepartment: CategoryStat[];
  byJobLevel: CategoryStat[];
  byLocation: CategoryStat[];
  byWorkMode: CategoryStat[];
  byExitReason: CategoryStat[];
  byJobSatisfaction: CategoryStat[];
  byOvertime: CategoryStat[];
  byManagerRating: CategoryStat[];
  bySalaryBand: CategoryStat[];
  byTenureBand: CategoryStat[];
  byPromotionGap: CategoryStat[];
  byPerformanceRating: CategoryStat[];
  highPerformerExitReasons: CategoryStat[];
  highPerformer: HighPerformerAnalytics;
  factors: FactorComparisons;
  questions: BusinessQuestionAnswer[];
  story: AttritionStory;
}

export interface DatasetMetadata {
  sourceName: string;
  isBuiltIn: boolean;
  totalRows: number;
  warnings: string[];
  loadedAt: string;
}

export interface UploadParseResult {
  success: boolean;
  records: EmployeeRecord[];
  errors: string[];
  warnings: string[];
  fileName: string;
}
