export type ScopeId = 'sensitivity' | 'strict';
export type AppMode = 'monograph' | 'workbench';
export type WorkbenchTab = 'explorer' | 'evaluation' | 'predictors' | 'audit';
export type Lang = 'id' | 'en';
export type Theme = 'light' | 'dark';
export type BudgetKey = '5' | '10' | '20';
export type BlockDays = 7 | 14 | 28;

export type CoreModelKey =
  | 'persistence'
  | 'V1_A'
  | 'V1_B'
  | 'V1_tree_B'
  | 'refit_B'
  | 'V2_raw'
  | 'V2';

export type ProbModelKey = Exclude<CoreModelKey, 'persistence'>;

export type DailyModelKey = ProbModelKey | 'V1_B_original_threshold';

export type AllNightsStrategyKey = 'V1_B' | 'V2_only' | 'hybrid';

export type ModelDisplayKey =
  | CoreModelKey
  | 'weather_ridge75'
  | 'V1_B_original_threshold'
  | 'V2_only'
  | 'hybrid'
  | 'V1_original'
  | 'V1_onsets_only'
  | 'V2_onsets_only';

export type UncertaintyMetricKey =
  | 'delta_5'
  | 'delta_10'
  | 'delta_20'
  | 'delta_vs_refit'
  | 'delta_vs_tree'
  | 'delta_vs_A'
  | 'daily_fp_per100'
  | 'daily_fn_per100'
  | 'brier_change';

export interface DailyModelStats {
  cutoff: number;
  n: number;
  events: number;
  selections: number;
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  precision: number | null;
  recall: number;
  total?: number;
  unverified?: number;
}

export interface FixedBudgetModelStats {
  n: number;
  events: number;
  selections: number;
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  precision: number;
  recall: number;
}

export interface FixedBudgetEntry {
  budget: number;
  k: number;
  models: Record<CoreModelKey, FixedBudgetModelStats>;
  extra: number;
  lost: number;
  both: number;
  missed: number;
  delta: number;
}

export interface AllNightsStrategy {
  n: number;
  events: number;
  selections: number;
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  precision: number;
  recall: number;
  onsets: number;
  continuations: number;
}

export interface ProbMetrics {
  n: number;
  prevalence: number;
  brier: number;
  average_precision: number;
  pr_auc_trapezoid: number;
  roc_auc: number;
  mean_prediction: number;
}

export interface CalibrationBin {
  model: ProbModelKey;
  bin: number;
  lower: number | null;
  upper: number | null;
  n: number;
  predicted: number;
  observed: number;
}

export interface UncertaintyBlock {
  block_days: BlockDays;
  seed: number;
  valid: number;
  valid_by_metric: Record<UncertaintyMetricKey, number>;
  intervals: Record<UncertaintyMetricKey, [number, number]>;
}

export interface SummaryData {
  calendar: number;
  inputs: number;
  at_risk: number;
  target_complete: number;
  verified: number;
  onsets: number;
  start: string;
  end: string;
  daily: Record<DailyModelKey, DailyModelStats>;
  fixed: Record<BudgetKey, FixedBudgetEntry>;
  all_nights: Record<AllNightsStrategyKey, AllNightsStrategy>;
  metrics: Record<ProbModelKey, ProbMetrics>;
  calibration: CalibrationBin[];
  uncertainty: UncertaintyBlock[];
  evidence: string;
  winner: string;
  protocol_lock_sha256?: string;
  policy_sha256?: string;
  source_doc_sha256?: string;
}

export interface CoverageMonthRow {
  month: number;
  calendar: number;
  inputs: number;
  at_risk: number;
  verified: number;
  events: number;
  signals_V1_B: number;
  signals_V2: number;
}

export interface NightRecord {
  date: string;
  night_id: string;
  time_16: string | null;
  previous: number | null;
  prev_threshold: number;
  afternoon_t: number | null;
  afternoon_td: number | null;
  target: number | null;
  threshold: number;
  n_hours: number;
  hot: number | null;
  inputs: boolean;
  risk: boolean;
  verified: boolean;
  onset: number | null;
  V1_A: number | null;
  V1_B: number | null;
  V1_tree_B: number | null;
  refit_B: number | null;
  V2_raw: number | null;
  V2: number | null;
  persistence: number | null;
  tie: number;
  signal_V1_A: number | null;
  signal_V1_B: number | null;
  signal_V1_tree_B: number | null;
  signal_refit_B: number | null;
  signal_V2: number | null;
  signal_V2_raw: number | null;
  pick_persistence_5: number | null;
  pick_V1_A_5: number | null;
  pick_V1_B_5: number | null;
  pick_V1_tree_B_5: number | null;
  pick_refit_B_5: number | null;
  pick_V2_raw_5: number | null;
  pick_V2_5: number | null;
  pick_persistence_10: number | null;
  pick_V1_A_10: number | null;
  pick_V1_B_10: number | null;
  pick_V1_tree_B_10: number | null;
  pick_refit_B_10: number | null;
  pick_V2_raw_10: number | null;
  pick_V2_10: number | null;
  pick_persistence_20: number | null;
  pick_V1_A_20: number | null;
  pick_V1_B_20: number | null;
  pick_V1_tree_B_20: number | null;
  pick_refit_B_20: number | null;
  pick_V2_raw_20: number | null;
  pick_V2_20: number | null;
  all_pick_V1_B: number | null;
  all_pick_V2_only: number | null;
  all_pick_hybrid: number | null;
}

export interface HourlySlot {
  night: string;
  slot: string;
  time: string;
  t: number;
  td: number;
  heat: number;
  t_type: string;
}

export interface ScopePayload {
  scope: ScopeId;
  summary: SummaryData;
  coverage: CoverageMonthRow[];
  nights: NightRecord[];
  hourlyByDate: Record<string, HourlySlot[]>;
}

export interface ManifestFileEntry {
  sha256: string;
  bytes: number;
}

export interface ManifestData {
  version: string;
  evidence: string;
  station: string;
  label: string;
  timezone: string;
  target: string;
  decision_time: string;
  test: string;
  primary: string;
  secondary: string;
  status: string;
  winner: string;
  model_sha256: string;
  source: string;
  files: Record<string, ManifestFileEntry>;
}

export interface DevelopmentRow {
  year: number;
  model: Exclude<ProbModelKey, 'V2'>;
  n: number;
  prevalence: number;
  brier: number;
  average_precision: number;
  pr_auc_trapezoid: number;
  roc_auc: number;
  events: number;
  k: number;
  tp: number;
  precision_10: number;
  precision_20: number;
  objective: number;
}

export interface AllocationRow {
  year: number;
  source: string;
  k: number;
  events: number;
  V1_original: number;
  V1_onsets_only: number;
  V2_onsets_only: number;
}

export interface RidgeCoefficientRow {
  feature: string;
  median: number;
  mean: number;
  sd: number;
  coefficient_thi_per_sd: number;
}

export interface SourceAuditRow {
  month: number;
  temperature_Source_Code: string | null;
  temperature_Quality_Code: string | null;
  temperature_Report_Type: string | null;
  temperature_Source_Station_ID: string | null;
  observations: number;
}

export interface ChangedChoiceRow {
  date: string;
  target: number;
  threshold: number;
  previous: number;
  prev_threshold: number;
  onset: number;
  V1_B: number;
  V2: number;
  signal_V1_B: number;
  signal_V2: number;
  pick_V1_B_10: number;
  pick_V2_10: number;
}

export interface AprilNovemberComparisonEntry {
  metrics: Omit<ProbMetrics, 'mean_prediction'>;
  daily: Omit<DailyModelStats, 'cutoff' | 'total' | 'unverified'>;
}

export interface AprilNovemberData {
  budget: FixedBudgetEntry;
  comparison: Record<'V1_B' | 'refit_B' | 'V2', AprilNovemberComparisonEntry>;
  note: string;
}

export interface VerificationData {
  passed: number;
  checks: string[];
}

export interface MetaPayload {
  manifest: ManifestData;
  manifestVerifiedFiles: number;
  development: DevelopmentRow[];
  allocation: AllocationRow[];
  ridgeCoefficients: RidgeCoefficientRow[];
  sourceAudit: SourceAuditRow[];
  changedChoices413: ChangedChoiceRow[];
  aprilNovember: AprilNovemberData;
  verification: VerificationData;
}

export interface ResearchDataset {
  strict: ScopePayload;
  sensitivity: ScopePayload;
  meta: MetaPayload;
}
