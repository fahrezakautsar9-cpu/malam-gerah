import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { MetaPayload, ScopePayload } from '../../types/research';
import { formatDate, formatNumber, formatPercent, formatSignedDelta } from '../format';
import { COPY } from '../i18n';
import { getModelLabel, MODEL_LABELS } from '../modelLabels';

const DASHBOARD_ROOT = path.resolve(__dirname, '../../..');

function readBundle<T>(filename: string): T {
  const raw = readFileSync(path.join(DASHBOARD_ROOT, 'public', 'data', filename), 'utf8');
  return JSON.parse(raw) as T;
}

const FORBIDDEN_VERSION_LEAK_RE =
  /\b(V1|V2|Version\s*[12]|Model\s*(Lama|Baru)|Old\s*Model|New\s*Model)\b/i;

function collectLeafStrings(node: unknown, trail = 'root'): Array<{ path: string; value: string }> {
  if (typeof node === 'string') {
    return [{ path: trail, value: node }];
  }
  if (Array.isArray(node)) {
    return node.flatMap((item, idx) => collectLeafStrings(item, `${trail}[${idx}]`));
  }
  if (node && typeof node === 'object') {
    return Object.entries(node).flatMap(([k, v]) => collectLeafStrings(v, `${trail}.${k}`));
  }
  return [];
}

describe('Astra research bundle contract & integrity', () => {
  const sensitivity = readBundle<ScopePayload>('sensitivity.json');
  const strict = readBundle<ScopePayload>('strict.json');
  const meta = readBundle<MetaPayload>('meta.json');

  it('matches all Sensitivity 413 contract figures', () => {
    const { summary, nights, hourlyByDate } = sensitivity;
    expect(sensitivity.scope).toBe('sensitivity');
    expect(summary.verified).toBe(180);
    expect(summary.onsets).toBe(40);
    expect(summary.fixed['10'].k).toBe(18);
    expect(summary.fixed['10'].models.V1_B.tp).toBe(12);
    expect(summary.fixed['10'].models.V2.tp).toBe(12);

    expect(summary.daily.V1_B.selections).toBe(22);
    expect(summary.daily.V1_B.tp).toBe(14);
    expect(summary.daily.V1_B.fp).toBe(8);
    expect(summary.daily.V1_B.fn).toBe(26);

    expect(summary.daily.V2.selections).toBe(32);
    expect(summary.daily.V2.tp).toBe(20);
    expect(summary.daily.V2.fp).toBe(12);
    expect(summary.daily.V2.fn).toBe(20);

    expect(summary.metrics.V1_B.brier).toBeCloseTo(0.1372558562, 6);
    expect(summary.metrics.V2.brier).toBeCloseTo(0.1114874481, 6);
    expect(summary.metrics.V1_B.roc_auc).toBeCloseTo(0.8644642857, 6);
    expect(summary.metrics.V2.roc_auc).toBeCloseTo(0.9046428572, 6);
    expect(summary.metrics.V1_B.average_precision).toBeCloseTo(0.6441897823, 6);
    expect(summary.metrics.V2.average_precision).toBeCloseTo(0.6908925457, 6);

    expect(nights).toHaveLength(334);
    expect(nights[0]?.date).toBe('2026-01-01');
    expect(nights[333]?.date).toBe('2026-11-30');

    // Missingness preservation: 2026-01-03 has 7 slots (missing 04:00) so target/hot/onset must remain null
    const jan3 = nights.find((n) => n.date === '2026-01-03');
    expect(jan3).toBeDefined();
    expect(jan3?.n_hours).toBe(7);
    expect(jan3?.target).toBeNull();
    expect(jan3?.hot).toBeNull();
    expect(jan3?.onset).toBeNull();
    expect(jan3?.verified).toBe(false);
    expect(hourlyByDate['2026-01-03']).toHaveLength(7);

    // Case studies in sensitivity scope
    const oct1 = nights.find((n) => n.date === '2026-10-01');
    const may15 = nights.find((n) => n.date === '2026-05-15');
    expect(oct1?.onset).toBe(1);
    expect(oct1?.signal_V2).toBe(1);
    expect(oct1?.signal_V1_B).toBe(0);
    expect(may15?.onset).toBe(1);
    expect(may15?.signal_V1_B).toBe(1);
    expect(may15?.signal_V2).toBe(0);
  });

  it('matches all Strict Primary Test contract figures and preserves scope isolation', () => {
    const { summary, nights } = strict;
    expect(strict.scope).toBe('strict');
    expect(summary.verified).toBe(60);
    expect(summary.onsets).toBe(1);
    expect(summary.fixed['10'].k).toBe(6);
    expect(summary.fixed['10'].models.V1_B.tp).toBe(0);
    expect(summary.fixed['10'].models.V2.tp).toBe(1);
    expect(nights).toHaveLength(334);

    // After source change, strict scope keeps missing values as null (never 0)
    const oct1Strict = nights.find((n) => n.date === '2026-10-01');
    expect(oct1Strict?.inputs).toBe(false);
    expect(oct1Strict?.V1_B).toBeNull();
    expect(oct1Strict?.V2).toBeNull();
    expect(oct1Strict?.target).toBeNull();
  });

  it('matches meta.json verification, manifest, and 37 Ridge predictors', () => {
    expect(meta.manifestVerifiedFiles).toBe(11);
    expect(meta.verification.passed).toBe(28);
    expect(meta.ridgeCoefficients).toHaveLength(37);
    expect(meta.development).toHaveLength(15);
    expect(meta.allocation).toHaveLength(4);
    expect(meta.changedChoices413).toHaveLength(12);

    // Every Ridge feature key has bilingual metadata in i18n
    for (const row of meta.ridgeCoefficients) {
      expect(COPY.id.predictors[row.feature]).toBeDefined();
      expect(COPY.en.predictors[row.feature]).toBeDefined();
    }
  });
});

describe('Zero version leakage & localization formatting guards', () => {
  it('contains zero V1/V2/Version/Old/New Model strings in any leaf of MODEL_LABELS', () => {
    const leaves = collectLeafStrings(MODEL_LABELS, 'MODEL_LABELS');
    expect(leaves.length).toBeGreaterThan(20);
    const leaks = leaves.filter((leaf) => FORBIDDEN_VERSION_LEAK_RE.test(leaf.value));
    expect(leaks).toEqual([]);
  });

  it('contains zero V1/V2/Version/Old/New Model strings in any leaf of i18n COPY (excluding external URLs)', () => {
    const leaves = collectLeafStrings(COPY, 'COPY').filter(
      (leaf) => !leaf.path.endsWith('.url'),
    );
    expect(leaves.length).toBeGreaterThan(100);
    const leaks = leaves.filter((leaf) => FORBIDDEN_VERSION_LEAK_RE.test(leaf.value));
    expect(leaks).toEqual([]);
  });

  it('returns clean technical labels via getModelLabel across all keys and variants', () => {
    const keys = [
      'V1_B',
      'V2',
      'weather_ridge75',
      'V2_raw',
      'refit_B',
      'V1_A',
      'V1_tree_B',
      'persistence',
      'V1_B_original_threshold',
      'V2_only',
      'hybrid',
    ] as const;

    for (const lang of ['id', 'en'] as const) {
      for (const key of keys) {
        for (const variant of ['full', 'short', 'approach'] as const) {
          const label = getModelLabel(key, lang, variant);
          expect(label.length).toBeGreaterThan(2);
          expect(FORBIDDEN_VERSION_LEAK_RE.test(label)).toBe(false);
        }
      }
    }
  });

  it('formats numbers, dates, and nulls accurately per locale', () => {
    expect(formatNumber(null, 'id', 2)).toBe('—');
    expect(formatNumber(0.1115, 'id', 4)).toBe('0,1115');
    expect(formatNumber(0.1115, 'en', 4)).toBe('0.1115');
    expect(formatNumber(-0, 'id', 1)).toBe('0,0');
    expect(formatPercent(0.625, 'id', 1)).toBe('62,5%');
    expect(formatPercent(0.625, 'en', 1)).toBe('62.5%');
    expect(formatSignedDelta(-20, 'id', 1)).toBe('−20,0');
    expect(formatSignedDelta(27.8, 'en', 1)).toBe('+27.8');
    expect(formatDate('2026-10-01', 'id', 'long')).toBe('1 Okt 2026');
    expect(formatDate('2026-10-01', 'en', 'long')).toBe('Oct 1, 2026');
  });
});
