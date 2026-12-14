import type {
  CoreModelKey,
  Lang,
  ModelDisplayKey,
  ProbModelKey,
  Theme,
} from '../types/research';

export type ModelLabelVariant = 'full' | 'short' | 'approach';

interface ModelLabelEntry {
  full: string;
  short: string;
  approach: string;
}

type CanonicalDisplayKey = Exclude<ModelDisplayKey, 'weather_ridge75'>;

export const CORE_MODEL_KEYS: readonly CoreModelKey[] = [
  'V2',
  'V1_B',
  'refit_B',
  'V2_raw',
  'V1_tree_B',
  'V1_A',
  'persistence',
];

export const PROB_MODEL_KEYS: readonly ProbModelKey[] = [
  'V2',
  'V1_B',
  'refit_B',
  'V2_raw',
  'V1_tree_B',
  'V1_A',
];

export const MODEL_LABELS: Record<Lang, Record<CanonicalDisplayKey, ModelLabelEntry>> = {
  id: {
    V1_B: {
      full: 'Regresi Logistik L2',
      short: 'Logistik L2',
      approach:
        'Mengestimasi peluang malam gerah secara langsung dari musim, kondisi malam sebelumnya, suhu dan titik embun 16.00 WIB; dilatih pada seluruh malam yang memenuhi syarat 2019–2022.',
    },
    V2: {
      full: 'Regresi Ridge THI',
      short: 'Ridge THI',
      approach:
        'Mengestimasi rata-rata indeks suhu–kelembapan (THI) malam dari 37 prediktor lokal, mengonversi jarak terhadap ambang P90 bulanan menjadi peluang, lalu mengkalibrasinya; dilatih pada malam setelah malam biasa 2019–2025.',
    },
    V2_raw: {
      full: 'Ridge THI sebelum kalibrasi',
      short: 'Ridge THI pra-kalibrasi',
      approach:
        'Peluang awal yang diturunkan dari estimasi THI Regresi Ridge dan simpangan baku residu latih sebelum tahap kalibrasi logistik.',
    },
    refit_B: {
      full: 'Logistik L2 khusus awal episode',
      short: 'Logistik L2 refit',
      approach:
        'Model pembanding dengan fitur dasar yang sama seperti Regresi Logistik L2, tetapi dilatih ulang khusus pada tanggal setelah malam biasa 2019–2025.',
    },
    V1_A: {
      full: 'Logistik L2 tanpa titik embun sore',
      short: 'Logistik L2 tanpa Td',
      approach:
        'Model pembanding regresi logistik dengan musim, THI malam sebelumnya, dan suhu 16.00 WIB tanpa titik embun sore (dilatih pada malam layak 2019–2022).',
    },
    V1_tree_B: {
      full: 'Histogram Gradient Boosting',
      short: 'Hist. GBDT',
      approach:
        'Pembanding berbasis pohon berbatas daun (max_leaf_nodes=7) dengan fitur dasar lengkap yang dilatih pada malam layak 2019–2022.',
    },
    persistence: {
      full: 'Persistensi THI malam sebelumnya',
      short: 'Persistensi THI',
      approach:
        'Acuan dasar non-parametrik berupa selisih indeks THI malam sebelumnya (D−1) terhadap ambang P90 bulannya sendiri.',
    },
    V1_B_original_threshold: {
      full: 'Logistik L2 (ambang awal)',
      short: 'Logistik L2 (0,373)',
      approach:
        'Simulasi sinyal harian Regresi Logistik L2 memakai ambang kuantil 90% bawaan studi terdahulu (0,3731) pada tanggal terverifikasi.',
    },
    V2_only: {
      full: 'Alokasi khusus awal episode (Ridge THI)',
      short: 'Ridge THI (awal saja)',
      approach:
        'Strategi alokasi yang memusatkan seluruh jatah pilihan hanya pada malam berisiko awal episode menggunakan peringkat Regresi Ridge THI.',
    },
    hybrid: {
      full: 'Strategi gabungan (lanjutan + awal)',
      short: 'Gabungan',
      approach:
        'Mempertahankan slot Regresi Logistik L2 bagi kelanjutan episode gerah dan menata ulang sisa jatah untuk kandidat awal episode memakai Regresi Ridge THI.',
    },
    V1_original: {
      full: 'Regresi Logistik L2 (semua malam)',
      short: 'Logistik L2 (semua malam)',
      approach:
        'Peringkat Regresi Logistik L2 tanpa menyaring malam sebelumnya yang sudah gerah.',
    },
    V1_onsets_only: {
      full: 'Regresi Logistik L2 (fokus awal episode)',
      short: 'Logistik L2 (fokus awal)',
      approach:
        'Menggunakan jatah pilihan seluruh malam dari Regresi Logistik L2 tetapi memusatkannya hanya pada tanggal setelah malam biasa.',
    },
    V2_onsets_only: {
      full: 'Regresi Ridge THI (fokus awal episode)',
      short: 'Ridge THI (fokus awal)',
      approach:
        'Menggunakan jatah pilihan seluruh malam yang sama tetapi memusatkannya pada tanggal setelah malam biasa memakai Regresi Ridge THI.',
    },
  },
  en: {
    V1_B: {
      full: 'L2-Regularized Logistic Regression',
      short: 'Logistic L2',
      approach:
        'Directly estimates humid-heat probability from seasonality, prior-night THI, and 16:00 WIB temperature & dew point; trained on all eligible nights in 2019–2022.',
    },
    V2: {
      full: 'Ridge Regression with Probability Calibration',
      short: 'Ridge THI',
      approach:
        'Predicts continuous 8-hour nighttime THI from 37 local weather predictors, converts distance above the monthly P90 threshold into a probability, and applies logistic calibration; trained on post-ordinary nights in 2019–2025.',
    },
    V2_raw: {
      full: 'Uncalibrated Ridge THI',
      short: 'Ridge THI pre-cal',
      approach:
        'Raw onset probability derived from the Ridge THI prediction and training residual standard deviation prior to logistic recalibration.',
    },
    refit_B: {
      full: 'Onset-Refit L2 Logistic Regression',
      short: 'Onset-Refit Log. L2',
      approach:
        'Baseline logistic feature set refitted exclusively on post-ordinary at-risk nights across 2019–2025.',
    },
    V1_A: {
      full: 'L2 Logistic Regression (No 16:00 Dew Point)',
      short: 'Logistic L2 no Td',
      approach:
        'Ablation logistic model using seasonality, prior-night THI, and 16:00 WIB air temperature without afternoon dew point (trained on eligible nights in 2019–2022).',
    },
    V1_tree_B: {
      full: 'Histogram Gradient Boosting',
      short: 'Hist. GBDT',
      approach:
        'Constrained tree-based comparator (max_leaf_nodes=7) using the base feature set trained on eligible nights in 2019–2022.',
    },
    persistence: {
      full: 'Previous-Night THI Persistence',
      short: 'Persistence',
      approach:
        'Non-parametric baseline measuring prior-night (D−1) THI margin relative to its own monthly P90 threshold.',
    },
    V1_B_original_threshold: {
      full: 'L2 Logistic Regression (Initial Cutoff)',
      short: 'Logistic L2 (0.373)',
      approach:
        'Daily signal simulation for L2-Regularized Logistic Regression using its original 90th-percentile threshold (0.3731) on verified nights.',
    },
    V2_only: {
      full: 'Onset-Only Allocation (Ridge THI)',
      short: 'Ridge THI (onsets only)',
      approach:
        'Allocation rule directing the entire all-nights budget strictly toward onset-eligible nights ranked by calibrated Ridge THI.',
    },
    hybrid: {
      full: 'Hybrid Strategy (Continuations + Onsets)',
      short: 'Hybrid',
      approach:
        'Preserves L2 Logistic selections for multi-night continuations while re-ranking remaining slots for onset candidates with Ridge THI.',
    },
    V1_original: {
      full: 'L2-Regularized Logistic (All Nights)',
      short: 'Logistic L2 (all nights)',
      approach:
        'Full all-night ranking from L2-Regularized Logistic Regression without restricting to ordinary prior nights.',
    },
    V1_onsets_only: {
      full: 'L2-Regularized Logistic (Onset-Focused)',
      short: 'Logistic L2 (onset-focused)',
      approach:
        'Redirects the all-nights selection quota exclusively to post-ordinary nights using L2-Regularized Logistic scores.',
    },
    V2_onsets_only: {
      full: 'Ridge THI (Onset-Focused)',
      short: 'Ridge THI (onset-focused)',
      approach:
        'Redirects the all-nights selection quota exclusively to post-ordinary nights using calibrated Ridge THI scores.',
    },
  },
};

function normalizeKey(key: ModelDisplayKey): CanonicalDisplayKey {
  return key === 'weather_ridge75' ? 'V2' : key;
}

export function getModelLabel(
  key: ModelDisplayKey,
  lang: Lang,
  variant: ModelLabelVariant = 'full',
): string {
  const canonical = normalizeKey(key);
  return MODEL_LABELS[lang][canonical][variant];
}

const MODEL_CSS_VARS: Record<CanonicalDisplayKey, string> = {
  V1_B: 'var(--color-model-l2)',
  V2: 'var(--color-model-ridge)',
  V2_raw: 'var(--color-model-ridge-raw)',
  refit_B: 'var(--color-model-refit)',
  V1_A: 'var(--color-model-notd)',
  V1_tree_B: 'var(--color-model-tree)',
  persistence: 'var(--color-model-persistence)',
  V1_B_original_threshold: 'var(--color-model-l2)',
  V2_only: 'var(--color-model-ridge)',
  hybrid: 'var(--color-model-hybrid)',
  V1_original: 'var(--color-model-l2)',
  V1_onsets_only: 'var(--color-model-l2)',
  V2_onsets_only: 'var(--color-model-ridge)',
};

const MODEL_HEX_BY_THEME: Record<'light' | 'dark', Record<CanonicalDisplayKey, string>> = {
  light: {
    V1_B: '#1D56B8',
    V2: '#B84A14',
    V2_raw: '#8F380C',
    refit_B: '#0E6F6C',
    V1_A: '#4B5B70',
    V1_tree_B: '#734296',
    persistence: '#665E52',
    V1_B_original_threshold: '#1D56B8',
    V2_only: '#B84A14',
    hybrid: '#2D6A4F',
    V1_original: '#1D56B8',
    V1_onsets_only: '#1D56B8',
    V2_onsets_only: '#B84A14',
  },
  dark: {
    V1_B: '#6BA6FF',
    V2: '#FF8A4C',
    V2_raw: '#FDA474',
    refit_B: '#4FD1C5',
    V1_A: '#9BB0C9',
    V1_tree_B: '#C095EA',
    persistence: '#B6ADA0',
    V1_B_original_threshold: '#6BA6FF',
    V2_only: '#FF8A4C',
    hybrid: '#6EE7B7',
    V1_original: '#6BA6FF',
    V1_onsets_only: '#6BA6FF',
    V2_onsets_only: '#FF8A4C',
  },
};

export function getModelColor(key: ModelDisplayKey, theme?: Theme | 'dusk'): string {
  const canonical = normalizeKey(key);
  if (!theme) {
    return MODEL_CSS_VARS[canonical];
  }
  const resolvedTheme = theme === 'dusk' ? 'dark' : theme;
  return MODEL_HEX_BY_THEME[resolvedTheme][canonical];
}
