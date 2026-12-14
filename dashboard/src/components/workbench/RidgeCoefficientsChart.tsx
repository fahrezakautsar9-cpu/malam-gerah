import { useId, useMemo, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Search } from 'lucide-react';
import { formatInt, formatNumber, formatSignedDelta } from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type { Lang, MetaPayload, ScopeId, Theme } from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface RidgeCoefficientsChartProps {
  scope: ScopeId;
  meta: MetaPayload;
  lang: Lang;
  theme: Theme;
}

type CategoryKey =
  | 'all'
  | 'temp'
  | 'humidity'
  | 'wind'
  | 'pressure_cloud'
  | 'thi_history'
  | 'season';

const FEATURE_CATEGORY: Record<string, Exclude<CategoryKey, 'all'>> = {
  afternoon_t: 'temp',
  max_t: 'temp',
  morning_t: 'temp',
  previous_temp: 'temp',
  t_16_12: 'temp',
  t_16_14: 'temp',
  t_16_24: 'temp',
  prev_cooling: 'temp',

  afternoon_td: 'humidity',
  previous_td: 'humidity',
  td_16_14: 'humidity',
  td_16_12: 'humidity',
  td_16_24: 'humidity',
  spread: 'humidity',

  east: 'wind',
  wind: 'wind',
  wind_16: 'wind',
  wind_shift_e: 'wind',
  wind_shift_n: 'wind',
  north: 'wind',

  storm_report: 'pressure_cloud',
  pressure: 'pressure_cloud',
  pressure_24h: 'pressure_cloud',
  cloud: 'pressure_cloud',
  pressure_6h: 'pressure_cloud',
  cloud_mean: 'pressure_cloud',
  rain_report: 'pressure_cloud',
  visibility: 'pressure_cloud',

  heat_16: 'thi_history',
  mean_margin_7: 'thi_history',
  mean_margin_21: 'thi_history',
  mean_heat: 'thi_history',
  previous: 'thi_history',
  threshold: 'thi_history',
  margin: 'thi_history',

  sin_month: 'season',
  cos_month: 'season',
};

const CATEGORY_ORDER: readonly CategoryKey[] = [
  'all',
  'temp',
  'humidity',
  'wind',
  'pressure_cloud',
  'thi_history',
  'season',
];

function getCategoryLabel(cat: CategoryKey, lang: Lang): string {
  if (lang === 'id') {
    switch (cat) {
      case 'all':
        return 'Semua';
      case 'temp':
        return 'Suhu';
      case 'humidity':
        return 'Kelembapan';
      case 'wind':
        return 'Angin';
      case 'pressure_cloud':
        return 'Tekanan & Awan';
      case 'thi_history':
        return 'Riwayat THI';
      case 'season':
        return 'Musim';
    }
  }
  switch (cat) {
    case 'all':
      return 'All';
    case 'temp':
      return 'Temperature';
    case 'humidity':
      return 'Humidity';
    case 'wind':
      return 'Wind';
    case 'pressure_cloud':
      return 'Pressure & Cloud';
    case 'thi_history':
      return 'THI History';
    case 'season':
      return 'Seasonality';
  }
}

export function RidgeCoefficientsChart({
  scope,
  meta,
  lang,
  theme,
}: RidgeCoefficientsChartProps) {
  const [category, setCategory] = useState<CategoryKey>('all');
  const [query, setQuery] = useState('');
  const [activeFeature, setActiveFeature] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 28 };

  const ridgeFull = getModelLabel('V2', lang, 'full');
  const ridgeShort = getModelLabel('V2', lang, 'short');
  const predictorDict = COPY[lang].predictors;

  const sortedAll = useMemo(
    () =>
      [...meta.ridgeCoefficients]
        .map((row) => ({
          ...row,
          meta: predictorDict[row.feature],
          category: FEATURE_CATEGORY[row.feature] ?? 'pressure_cloud',
        }))
        .sort(
          (a, b) =>
            Math.abs(b.coefficient_thi_per_sd) - Math.abs(a.coefficient_thi_per_sd),
        ),
    [meta.ridgeCoefficients, predictorDict],
  );

  const rankByFeature = useMemo(() => {
    const map = new Map<string, number>();
    sortedAll.forEach((item, idx) => {
      map.set(item.feature, idx + 1);
    });
    return map;
  }, [sortedAll]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedAll.filter((row) => {
      if (category !== 'all' && row.category !== category) return false;
      if (!q) return true;
      const label = row.meta?.label.toLowerCase() ?? '';
      const unit = row.meta?.unit.toLowerCase() ?? '';
      const desc = row.meta?.description.toLowerCase() ?? '';
      return (
        label.includes(q) ||
        unit.includes(q) ||
        desc.includes(q) ||
        row.feature.toLowerCase().includes(q)
      );
    });
  }, [sortedAll, category, query]);

  const top3 = sortedAll.slice(0, 3);

  const geometry = useMemo(() => {
    const width = 760;
    const rowHeight = 28;
    const margin = { top: 28, right: 92, bottom: 30, left: 268 };
    const count = Math.max(1, filteredRows.length);
    const height = margin.top + margin.bottom + count * rowHeight;

    let maxAbs = 0.05;
    for (const row of sortedAll) {
      maxAbs = Math.max(maxAbs, Math.abs(row.coefficient_thi_per_sd));
    }
    const domainBound = Math.ceil((maxAbs + 0.015) * 20) / 20;

    // Diverging bar scale with crisp 0 baseline
    const xScale = scaleLinear()
      .domain([-domainBound, domainBound])
      .range([margin.left, width - margin.right]);

    const ticks = xScale.ticks(6);
    const zeroX = xScale(0);

    return {
      width,
      height,
      rowHeight,
      margin,
      xScale,
      ticks,
      zeroX,
    };
  }, [filteredRows.length, sortedAll]);

  const inspectedRow = useMemo(() => {
    if (activeFeature) {
      return sortedAll.find((r) => r.feature === activeFeature) ?? sortedAll[0] ?? null;
    }
    return sortedAll[0] ?? null;
  }, [activeFeature, sortedAll]);

  const posHex = getModelColor('V2', theme);
  const negHex = theme === 'dark' ? '#4FD1C5' : '#1D56B8';

  const title =
    lang === 'id'
      ? `37 Prediktor Lokal Terstandar pada ${ridgeFull}`
      : `All 37 Standardized Predictors in ${ridgeFull}`;

  const subtitle =
    lang === 'id'
      ? 'Diurutkan menurut besar absolut bobot regresi (Δ perkiraan THI malam per +1 simpangan baku prediktor) pada model latih 2019–2025 (α = 75).'
      : 'Sorted by absolute standardized Ridge coefficient (Δ predicted nighttime THI per +1 SD of predictor) from the 2019–2025 final fit (α = 75).';

  return (
    <ChartCard
      figureNumber="06"
      title={title}
      subtitle={subtitle}
      scope={scope}
      lang={lang}
      sourceNote={`${COPY[lang].brand.stationLabel} · ${formatInt(meta.ridgeCoefficients.length, lang)} ${lang === 'id' ? 'prediktor terstandar' : 'standardized predictors'}`}
      footerNote={
        <span>
          {lang === 'id'
            ? 'Semua nilai rata-rata/median/SD berasal dari subhimpunan latih layak 2019–2025.'
            : 'All means, medians, and SDs are frozen from the 2019–2025 eligible training subset.'}
        </span>
      }
      accessibleTable={{
        caption: title,
        columns: [
          { key: 'rank', label: '#', align: 'right' },
          { key: 'label', label: lang === 'id' ? 'Prediktor' : 'Predictor' },
          { key: 'unit', label: lang === 'id' ? 'Satuan' : 'Unit' },
          { key: 'coef', label: 'THI / SD', align: 'right' },
          { key: 'mean', label: lang === 'id' ? 'Rata-rata Latih' : 'Train Mean', align: 'right' },
          { key: 'sd', label: 'SD', align: 'right' },
        ],
        rows: sortedAll.map((r, i) => ({
          id: r.feature,
          cells: {
            rank: i + 1,
            label: r.meta?.label ?? r.feature,
            unit: r.meta?.unit ?? '—',
            coef: formatSignedDelta(r.coefficient_thi_per_sd, lang, 3),
            mean: formatNumber(r.mean, lang, 2),
            sd: formatNumber(r.sd, lang, 2),
          },
        })),
      }}
    >
      {/* Explicit Non-Causal Collinearity Warning */}
      <div
        role="note"
        className="mb-4 flex items-start gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs"
        style={{
          backgroundColor: 'var(--color-warning-bg)',
          color: 'var(--color-warning)',
        }}
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div>
          <span className="font-semibold">
            {lang === 'id'
              ? 'Peringatan Kolinearitas Non-Kausal:'
              : 'Non-Causal Collinearity Caveat:'}
          </span>{' '}
          <span className="opacity-95">{COPY[lang].caveats.nonCausalRidge}</span>
        </div>
      </div>

      {/* Borderless Hairline Top-3 Predictors Highlight Strip */}
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        {top3.map((row, idx) => {
          const isPositive = row.coefficient_thi_per_sd >= 0;
          const accent = isPositive ? posHex : negHex;
          const isSelected = activeFeature === row.feature;
          return (
            <button
              key={row.feature}
              type="button"
              onClick={() => setActiveFeature(row.feature)}
              className="rounded-2xl px-3.5 py-2.5 text-left transition-colors"
              style={{
                backgroundColor: isSelected ? 'var(--bg-subtle)' : 'transparent',
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: accent }}>
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: accent, boxShadow: `0 0 8px ${accent}` }}
                  />
                  <span>
                    #{idx + 1} · {getCategoryLabel(row.category, lang)}
                  </span>
                </span>
                <span className="tabular-nums font-semibold" style={{ color: accent }}>
                  {formatSignedDelta(row.coefficient_thi_per_sd, lang, 3)}
                </span>
              </div>
              <div className="mt-1 text-xs font-semibold">
                {row.meta?.label ?? row.feature}
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                <span>{row.meta?.unit}</span>
                <span className="font-mono">{row.feature}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="specular-divider mb-4" />

      {/* Stretchy Elastic Category Filter Pills + Glass Pill Search */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="group"
          aria-label={lang === 'id' ? 'Filter kategori prediktor' : 'Predictor category filter'}
          className="optical-glass-pill inline-flex max-w-full flex-wrap items-center gap-1 p-1"
        >
          {CATEGORY_ORDER.map((cat) => {
            const active = category === cat;
            const count =
              cat === 'all'
                ? sortedAll.length
                : sortedAll.filter((r) => r.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className="relative inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
                style={{
                  color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="ridge-cat-pill"
                    transition={springTransition}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'var(--glass-pill-active-bg)',
                      boxShadow: 'var(--glass-pill-active-shadow)',
                      borderTop: '1px solid var(--border-specular)',
                    }}
                  />
                )}
                <span className="relative z-10">{getCategoryLabel(cat, lang)}</span>
                <span className="tabular-nums relative z-10 text-[10.5px] opacity-75">
                  ({formatInt(count, lang)})
                </span>
              </button>
            );
          })}
        </div>

        <div className="optical-glass-pill relative flex w-full items-center px-3 py-1.5 sm:w-56">
          <Search
            className="mr-2 h-3.5 w-3.5 shrink-0"
            style={{ color: 'var(--ink-muted)' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'id' ? 'Cari prediktor…' : 'Filter predictors…'}
            aria-label={lang === 'id' ? 'Cari prediktor' : 'Search predictors'}
            className="w-full bg-transparent text-xs focus:outline-none"
            style={{ color: 'var(--ink-primary)' }}
          />
        </div>
      </div>

      {/* Main Chart + Borderless Side Detail Column */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_250px] lg:items-start">
        <div className="overflow-x-auto">
          {filteredRows.length === 0 ? (
            <p className="py-8 text-center text-xs" style={{ color: 'var(--ink-muted)' }}>
              {lang === 'id'
                ? 'Tidak ada prediktor yang cocok dengan pencarian Anda.'
                : 'No predictors match your filter.'}
            </p>
          ) : (
            <svg
              viewBox={`0 0 ${geometry.width} ${geometry.height}`}
              className="block h-auto w-full min-w-[600px]"
              role="img"
              aria-label={title}
            >
              <defs>
                <linearGradient id={`ridge-pos-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={posHex} stopOpacity="0.62" />
                  <stop offset="100%" stopColor={posHex} stopOpacity="1" />
                </linearGradient>
                <linearGradient id={`ridge-neg-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={negHex} stopOpacity="1" />
                  <stop offset="100%" stopColor={negHex} stopOpacity="0.62" />
                </linearGradient>
              </defs>

              {geometry.ticks.map((tick) => {
                const x = geometry.xScale(tick);
                const isZero = Math.abs(tick) < 1e-9;
                return (
                  <g key={tick}>
                    <line
                      x1={x}
                      x2={x}
                      y1={geometry.margin.top - 4}
                      y2={geometry.height - geometry.margin.bottom}
                      stroke={isZero ? 'var(--ink-primary)' : 'var(--border-hairline)'}
                      strokeWidth={isZero ? 1.5 : 0.85}
                    />
                    <text
                      x={x}
                      y={geometry.height - 8}
                      textAnchor="middle"
                      fontSize={9.5}
                      fontFamily="var(--font-mono)"
                      fontWeight={isZero ? 600 : 400}
                      fill={isZero ? 'var(--ink-primary)' : 'var(--ink-muted)'}
                    >
                      {formatNumber(tick, lang, 2)}
                    </text>
                  </g>
                );
              })}

              <text
                x={geometry.zeroX - 8}
                y={14}
                textAnchor="end"
                fontSize={9.5}
                fontWeight={600}
                fill={negHex}
              >
                ← {lang === 'id' ? 'THI malam lebih rendah' : 'Lower night THI'}
              </text>
              <text
                x={geometry.zeroX + 8}
                y={14}
                textAnchor="start"
                fontSize={9.5}
                fontWeight={600}
                fill={posHex}
              >
                {lang === 'id' ? 'THI malam lebih tinggi' : 'Higher night THI'} →
              </text>

              {filteredRows.map((row, idx) => {
                const coef = row.coefficient_thi_per_sd;
                const isPos = coef >= 0;
                const rank = rankByFeature.get(row.feature) ?? idx + 1;
                const isTop3 = rank <= 3;
                const isFocused = activeFeature === row.feature;
                const cy = geometry.margin.top + idx * geometry.rowHeight + geometry.rowHeight / 2;
                const barH = isTop3 ? 14 : 11;
                const xVal = geometry.xScale(coef);
                const xLeft = isPos ? geometry.zeroX : xVal;
                const barW = Math.max(3, Math.abs(xVal - geometry.zeroX));
                const barColor = isPos ? posHex : negHex;
                const label = row.meta?.label ?? row.feature;

                return (
                  <g
                    key={row.feature}
                    role="button"
                    tabIndex={0}
                    aria-label={`#${rank} ${label} (${row.meta?.unit ?? ''}): ${formatSignedDelta(coef, lang, 3)} THI/SD`}
                    className="cursor-pointer focus:outline-none"
                    onMouseEnter={() => setActiveFeature(row.feature)}
                    onFocus={() => setActiveFeature(row.feature)}
                    onClick={() => setActiveFeature(row.feature)}
                  >
                    <rect
                      x={0}
                      y={geometry.margin.top + idx * geometry.rowHeight}
                      width={geometry.width}
                      height={geometry.rowHeight}
                      rx={8}
                      fill={isFocused ? 'var(--bg-subtle)' : 'transparent'}
                      fillOpacity={0.75}
                    />

                    <text
                      x={geometry.margin.left - 12}
                      y={cy + 3.5}
                      textAnchor="end"
                      fontSize={10.5}
                      fontWeight={isTop3 || isFocused ? 600 : 400}
                      fill={isFocused ? 'var(--ink-primary)' : 'var(--ink-secondary)'}
                    >
                      #{rank} {label}
                    </text>

                    {/* Subtle Glow Aura for Top 3 / Focused */}
                    {(isTop3 || isFocused) && (
                      <rect
                        x={xLeft - 1.5}
                        y={cy - barH / 2 - 2}
                        width={barW + 3}
                        height={barH + 4}
                        rx={7}
                        fill={barColor}
                        fillOpacity={0.18}
                      />
                    )}

                    {/* Rounded Capsule Diverging Bar */}
                    <rect
                      x={xLeft}
                      y={cy - barH / 2}
                      width={barW}
                      height={barH}
                      rx={5}
                      fill={isPos ? `url(#ridge-pos-${uid})` : `url(#ridge-neg-${uid})`}
                      fillOpacity={isTop3 || isFocused ? 1 : 0.84}
                    >
                      <title>
                        {`${label} (${row.feature}): ${formatSignedDelta(coef, lang, 3)} THI/SD · ${row.meta?.description ?? ''}`}
                      </title>
                    </rect>

                    <text
                      x={geometry.width - geometry.margin.right + 10}
                      y={cy + 3.5}
                      textAnchor="start"
                      fontSize={10}
                      fontFamily="var(--font-mono)"
                      fontWeight={isTop3 || isFocused ? 600 : 400}
                      fill={barColor}
                    >
                      {formatSignedDelta(coef, lang, 3)}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Side Detail Column */}
        <aside className="space-y-3 text-xs" aria-live="polite">
          <div
            className="text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--ink-muted)' }}
          >
            {lang === 'id' ? 'Rincian Prediktor' : 'Predictor Detail'}
          </div>

          {inspectedRow && (
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="optical-glass-pill tabular-nums px-2.5 py-0.5 text-[10px] font-semibold"
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    #{rankByFeature.get(inspectedRow.feature)} ·{' '}
                    {getCategoryLabel(inspectedRow.category, lang)}
                  </span>
                  <span className="font-mono text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    {inspectedRow.feature}
                  </span>
                </div>

                <h4 className="font-editorial mt-2 text-base font-semibold">
                  {inspectedRow.meta?.label ?? inspectedRow.feature}
                </h4>
                <p className="mt-1 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {inspectedRow.meta?.description}
                </p>
              </div>

              <div className="specular-divider" />

              <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                <div>
                  <dt className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    {lang === 'id' ? 'Bobot (THI/SD)' : 'Weight (THI/SD)'}
                  </dt>
                  <dd
                    className="tabular-nums font-semibold"
                    style={{
                      color:
                        inspectedRow.coefficient_thi_per_sd >= 0 ? posHex : negHex,
                    }}
                  >
                    {formatSignedDelta(inspectedRow.coefficient_thi_per_sd, lang, 4)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    {lang === 'id' ? 'Satuan' : 'Unit'}
                  </dt>
                  <dd className="font-medium">{inspectedRow.meta?.unit ?? '—'}</dd>
                </div>
                <div>
                  <dt className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    {lang === 'id' ? 'Rata-rata Latih' : 'Train Mean'}
                  </dt>
                  <dd className="tabular-nums font-medium">
                    {formatNumber(inspectedRow.mean, lang, 2)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    {lang === 'id' ? 'Median / SD' : 'Median / SD'}
                  </dt>
                  <dd className="tabular-nums font-medium">
                    {formatNumber(inspectedRow.median, lang, 2)} /{' '}
                    {formatNumber(inspectedRow.sd, lang, 2)}
                  </dd>
                </div>
              </dl>

              <div className="specular-divider" />

              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                {lang === 'id'
                  ? `Catatan: ${ridgeShort} menggabungkan ke-37 prediktor ini sekaligus dengan penalti Ridge α=75 sebelum mengonversi prediksi THI menjadi peluang terkalibrasi.`
                  : `Note: ${ridgeShort} combines all 37 predictors under Ridge regularization α=75 before converting predicted nighttime THI into calibrated risk.`}
              </p>
            </div>
          )}
        </aside>
      </div>
    </ChartCard>
  );
}
