import { useId, useMemo, useState } from 'react';
import { scaleBand, scaleLinear } from 'd3-scale';
import { motion, useReducedMotion } from 'framer-motion';
import { ShieldAlert } from 'lucide-react';
import { formatInt, formatNumber } from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type { DevelopmentRow, Lang, MetaPayload, ScopeId, Theme } from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface DevelopmentValidationChartProps {
  scope: ScopeId;
  meta: MetaPayload;
  lang: Lang;
  theme: Theme;
}

type DevModelKey = DevelopmentRow['model'];
type DevMetricKey = 'tp' | 'objective' | 'roc_auc' | 'average_precision' | 'brier';

const DEV_MODELS: readonly DevModelKey[] = [
  'V1_A',
  'V1_B',
  'V1_tree_B',
  'refit_B',
  'V2_raw',
];

const METRIC_OPTIONS: readonly DevMetricKey[] = [
  'tp',
  'objective',
  'roc_auc',
  'average_precision',
  'brier',
];

function getMetricLabel(metric: DevMetricKey, lang: Lang): string {
  switch (metric) {
    case 'tp':
      return lang === 'id' ? 'Temuan 10% (TP)' : '10% Hits (TP)';
    case 'objective':
      return lang === 'id' ? 'Objective' : 'Objective';
    case 'roc_auc':
      return 'ROC-AUC';
    case 'average_precision':
      return 'AP';
    case 'brier':
      return 'Brier ↓';
  }
}

export function DevelopmentValidationChart({
  scope,
  meta,
  lang,
  theme,
}: DevelopmentValidationChartProps) {
  const [metric, setMetric] = useState<DevMetricKey>('tp');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 28 };

  const l2Short = getModelLabel('V1_B', lang, 'short');
  const ridgePreShort = getModelLabel('V2_raw', lang, 'short');

  const years = useMemo(
    () => Array.from(new Set(meta.development.map((r) => r.year))).sort((a, b) => a - b),
    [meta.development],
  );

  const yearMeta = useMemo(() => {
    const map = new Map<number, { n: number; k: number; events: number }>();
    for (const row of meta.development) {
      if (!map.has(row.year)) {
        map.set(row.year, { n: row.n, k: row.k, events: row.events });
      }
    }
    return map;
  }, [meta.development]);

  const pooledSummary = useMemo(() => {
    const totalN = years.reduce((acc, y) => acc + (yearMeta.get(y)?.n ?? 0), 0);
    const totalK = years.reduce((acc, y) => acc + (yearMeta.get(y)?.k ?? 0), 0);
    const totalEvents = years.reduce((acc, y) => acc + (yearMeta.get(y)?.events ?? 0), 0);

    const byModel = DEV_MODELS.map((mk) => {
      const rows = meta.development.filter((r) => r.model === mk);
      const totalTp = rows.reduce((acc, r) => acc + r.tp, 0);
      const meanObjective =
        rows.length > 0 ? rows.reduce((acc, r) => acc + r.objective, 0) / rows.length : 0;
      const meanRoc =
        rows.length > 0 ? rows.reduce((acc, r) => acc + r.roc_auc, 0) / rows.length : 0;
      const meanAp =
        rows.length > 0
          ? rows.reduce((acc, r) => acc + r.average_precision, 0) / rows.length
          : 0;
      const meanBrier =
        rows.length > 0 ? rows.reduce((acc, r) => acc + r.brier, 0) / rows.length : 0;

      return {
        model: mk,
        totalTp,
        meanObjective,
        meanRoc,
        meanAp,
        meanBrier,
      };
    });

    return { totalN, totalK, totalEvents, byModel };
  }, [meta.development, years, yearMeta]);

  const geometry = useMemo(() => {
    const width = 660;
    const height = 276;
    const margin = { top: 24, right: 20, bottom: 52, left: 52 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const yearStrings = years.map(String);
    const xYear = scaleBand<string>()
      .domain(yearStrings)
      .range([margin.left, margin.left + innerWidth])
      .paddingInner(0.22)
      .paddingOuter(0.1);

    const xModel = scaleBand<DevModelKey>()
      .domain(DEV_MODELS)
      .range([0, xYear.bandwidth()])
      .padding(0.16);

    const maxVal = Math.max(
      metric === 'tp' ? 16 : metric === 'brier' ? 0.2 : 1,
      ...meta.development.map((r) => r[metric]),
    );
    const domainMax =
      metric === 'tp'
        ? Math.ceil((maxVal + 2) / 5) * 5
        : metric === 'brier'
          ? Math.ceil((maxVal + 0.02) * 20) / 20
          : Math.min(1, Math.ceil((maxVal + 0.08) * 10) / 10);

    // Bar chart baseline strictly at 0
    const yScale = scaleLinear()
      .domain([0, domainMax])
      .range([margin.top + innerHeight, margin.top]);

    const yTicks = yScale.ticks(5);

    return {
      width,
      height,
      margin,
      innerWidth,
      innerHeight,
      xYear,
      xModel,
      yScale,
      yTicks,
    };
  }, [years, meta.development, metric]);

  const hoveredRow = useMemo(() => {
    if (!hoveredKey) return null;
    const [yrStr, mk] = hoveredKey.split(':');
    return (
      meta.development.find((r) => r.year === Number(yrStr) && r.model === mk) ?? null
    );
  }, [hoveredKey, meta.development]);

  const l2TotalTp =
    pooledSummary.byModel.find((m) => m.model === 'V1_B')?.totalTp ?? 0;
  const ridgeTotalTp =
    pooledSummary.byModel.find((m) => m.model === 'V2_raw')?.totalTp ?? 0;
  const ridgeMeanObj =
    pooledSummary.byModel.find((m) => m.model === 'V2_raw')?.meanObjective ?? 0;

  const title =
    lang === 'id'
      ? 'Validasi Maju Pengembangan 2023–2025 (Seleksi 27 Kandidat)'
      : '2023–2025 Forward Development Validation (Candidate Selection)';

  const subtitle =
    lang === 'id'
      ? `Setiap tahun validasi dilatih ketat hanya pada data tahun-tahun sebelumnya. Total ${formatInt(pooledSummary.totalN, lang)} malam, ${formatInt(pooledSummary.totalEvents, lang)} awal episode, ${formatInt(pooledSummary.totalK, lang)} pilihan jatah 10% (${formatInt(l2TotalTp, lang)} ${l2Short} vs ${formatInt(ridgeTotalTp, lang)} ${ridgePreShort}).`
      : `Each validation year trained strictly on prior years only. Total ${formatInt(pooledSummary.totalN, lang)} nights, ${formatInt(pooledSummary.totalEvents, lang)} onsets, ${formatInt(pooledSummary.totalK, lang)} 10%-budget picks (${formatInt(l2TotalTp, lang)} ${l2Short} vs ${formatInt(ridgeTotalTp, lang)} ${ridgePreShort}).`;

  return (
    <ChartCard
      figureNumber="07"
      title={title}
      subtitle={subtitle}
      scope={scope}
      lang={lang}
      sourceNote={`${COPY[lang].brand.stationLabel} · development 2023–2025`}
      footerNote={
        <span>
          {lang === 'id'
            ? 'Skor seleksi: 0,50 × P@10 + 0,30 × AP + 0,20 × P@20 (rata-rata 3 tahun).'
            : 'Selection objective: 0.50 × P@10 + 0.30 × AP + 0.20 × P@20 (3-year mean).'}
        </span>
      }
      headerAction={
        <div
          role="group"
          aria-label={lang === 'id' ? 'Pilih metrik validasi maju' : 'Select forward validation metric'}
          className="optical-glass-pill flex flex-wrap items-center p-1"
        >
          {METRIC_OPTIONS.map((m) => {
            const active = metric === m;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={active}
                onClick={() => setMetric(m)}
                className="relative rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors"
                style={{
                  color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="dev-metric-pill"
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
                <span className="relative z-10">{getMetricLabel(m, lang)}</span>
              </button>
            );
          })}
        </div>
      }
      accessibleTable={{
        caption: title,
        columns: [
          { key: 'year', label: lang === 'id' ? 'Tahun' : 'Year' },
          { key: 'model', label: lang === 'id' ? 'Model' : 'Model' },
          { key: 'tp', label: 'TP / k', align: 'right' },
          { key: 'obj', label: 'Objective', align: 'right' },
          { key: 'roc', label: 'ROC-AUC', align: 'right' },
          { key: 'ap', label: 'AP', align: 'right' },
          { key: 'brier', label: 'Brier', align: 'right' },
        ],
        rows: meta.development.map((r) => ({
          id: `${r.year}-${r.model}`,
          cells: {
            year: r.year,
            model: getModelLabel(r.model, lang, 'short'),
            tp: `${r.tp} / ${r.k}`,
            obj: formatNumber(r.objective, lang, 3),
            roc: formatNumber(r.roc_auc, lang, 3),
            ap: formatNumber(r.average_precision, lang, 3),
            brier: formatNumber(r.brier, lang, 4),
          },
        })),
      }}
    >
      {/* Prominent Editorial Guardrail Banner */}
      <div
        role="note"
        className="mb-4 flex items-start gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs"
        style={{
          backgroundColor: 'var(--color-warning-bg)',
          color: 'var(--color-warning)',
        }}
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="font-semibold leading-relaxed">
          {lang === 'id'
            ? 'Validasi pengembangan 2023–2025 dipakai memilih kandidat — tidak digunakan untuk mengklaim performa uji independen.'
            : '2023–2025 forward validation was used for candidate selection — not to claim independent test performance.'}
        </p>
      </div>

      {/* Model Legend & Hovered Readout */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3.5">
          {DEV_MODELS.map((mk) => {
            const hex = getModelColor(mk, theme);
            return (
              <span key={mk} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: hex,
                    boxShadow: mk === 'V2_raw' ? `0 0 8px ${hex}` : 'none',
                  }}
                  aria-hidden="true"
                />
                <span>{getModelLabel(mk, lang, 'short')}</span>
              </span>
            );
          })}
        </div>

        <div className="tabular-nums text-[11px]" style={{ color: 'var(--ink-muted)' }}>
          {hoveredRow ? (
            <span className="font-medium" style={{ color: 'var(--ink-primary)' }}>
              {hoveredRow.year} · {getModelLabel(hoveredRow.model, lang, 'short')} · TP{' '}
              {hoveredRow.tp}/{hoveredRow.k} · Obj {formatNumber(hoveredRow.objective, lang, 3)} ·
              ROC {formatNumber(hoveredRow.roc_auc, lang, 3)}
            </span>
          ) : (
            <span>
              {lang === 'id'
                ? `Rata-rata objective ${ridgePreShort}: ${formatNumber(ridgeMeanObj, lang, 3)}`
                : `${ridgePreShort} mean objective: ${formatNumber(ridgeMeanObj, lang, 3)}`}
            </span>
          )}
        </div>
      </div>

      {/* Grouped Rounded Capsule Bar Chart */}
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
          className="block h-auto w-full min-w-[520px]"
          role="img"
          aria-label={title}
        >
          <defs>
            {DEV_MODELS.map((mk) => {
              const hex = getModelColor(mk, theme);
              return (
                <linearGradient
                  key={mk}
                  id={`dev-grad-${mk}-${uid}`}
                  x1="0%"
                  y1="0%"
                  x2="0%"
                  y2="100%"
                >
                  <stop offset="0%" stopColor={hex} stopOpacity="0.98" />
                  <stop offset="100%" stopColor={hex} stopOpacity="0.56" />
                </linearGradient>
              );
            })}
          </defs>

          {geometry.yTicks.map((tick) => {
            const y = geometry.yScale(tick);
            return (
              <g key={tick}>
                <line
                  x1={geometry.margin.left}
                  x2={geometry.width - geometry.margin.right}
                  y1={y}
                  y2={y}
                  stroke={tick === 0 ? 'var(--border-strong)' : 'var(--border-hairline)'}
                  strokeWidth={tick === 0 ? 1.25 : 0.85}
                />
                <text
                  x={geometry.margin.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-muted)"
                >
                  {formatNumber(tick, lang, metric === 'tp' ? 0 : 2)}
                </text>
              </g>
            );
          })}

          {years.map((year) => {
            const gx = geometry.xYear(String(year)) ?? 0;
            const bw = geometry.xYear.bandwidth();
            const zeroY = geometry.yScale(0);
            const info = yearMeta.get(year);

            return (
              <g key={year}>
                {DEV_MODELS.map((mk) => {
                  const row = meta.development.find((r) => r.year === year && r.model === mk);
                  if (!row) return null;
                  const val = row[metric];
                  const sx = gx + (geometry.xModel(mk) ?? 0);
                  const sw = geometry.xModel.bandwidth();
                  const yTop = geometry.yScale(val);
                  const barH = Math.max(0, zeroY - yTop);
                  const hex = getModelColor(mk, theme);
                  const keyId = `${year}:${mk}`;
                  const isHov = hoveredKey === keyId;

                  return (
                    <g
                      key={keyId}
                      onMouseEnter={() => setHoveredKey(keyId)}
                      onMouseLeave={() => setHoveredKey(null)}
                    >
                      {(mk === 'V2_raw' || isHov) && barH > 0 && (
                        <rect
                          x={sx - 1.5}
                          y={yTop - 1.5}
                          width={sw + 3}
                          height={barH + 1.5}
                          rx={6}
                          fill={hex}
                          fillOpacity={isHov ? 0.24 : 0.14}
                          pointerEvents="none"
                        />
                      )}
                      <rect
                        x={sx}
                        y={yTop}
                        width={sw}
                        height={barH}
                        rx={5}
                        fill={`url(#dev-grad-${mk}-${uid})`}
                        stroke={isHov ? 'var(--ink-primary)' : 'none'}
                        strokeWidth={1.2}
                      >
                        <title>
                          {`${year} · ${getModelLabel(mk, lang, 'short')}: ${formatNumber(val, lang, metric === 'tp' ? 0 : metric === 'brier' ? 4 : 3)}`}
                        </title>
                      </rect>
                      <text
                        x={sx + sw / 2}
                        y={yTop - 5}
                        textAnchor="middle"
                        fontSize={9}
                        fontFamily="var(--font-mono)"
                        fontWeight={mk === 'V2_raw' ? 600 : 400}
                        fill="var(--ink-primary)"
                      >
                        {metric === 'tp'
                          ? formatInt(val, lang)
                          : formatNumber(val, lang, metric === 'brier' ? 3 : 2)}
                      </text>
                    </g>
                  );
                })}

                <text
                  x={gx + bw / 2}
                  y={zeroY + 16}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={600}
                  fill="var(--ink-primary)"
                >
                  {year}
                </text>
                {info && (
                  <text
                    x={gx + bw / 2}
                    y={zeroY + 30}
                    textAnchor="middle"
                    fontSize={9}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-muted)"
                  >
                    n={info.n} · k={info.k} · ev={info.events}
                  </text>
                )}
              </g>
            );
          })}

          <text
            x={14}
            y={geometry.margin.top + geometry.innerHeight / 2}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={600}
            fill="var(--ink-secondary)"
            transform={`rotate(-90 14 ${geometry.margin.top + geometry.innerHeight / 2})`}
          >
            {getMetricLabel(metric, lang)}
          </text>
        </svg>
      </div>

      {/* Borderless Hairline 3-Year Pooled Summary Strip */}
      <div className="specular-divider mt-4 mb-3" />
      <div className="grid grid-cols-2 gap-y-3 sm:grid-cols-5">
        {pooledSummary.byModel.map((m, idx) => {
          const hex = getModelColor(m.model, theme);
          return (
            <div key={m.model} className="relative flex">
              {idx > 0 && (
                <div
                  aria-hidden="true"
                  className="specular-divider-v hidden self-stretch sm:block"
                />
              )}
              <div className="flex-1 px-2.5 py-1 text-xs">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: hex,
                      boxShadow: m.model === 'V2_raw' ? `0 0 8px ${hex}` : 'none',
                    }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{getModelLabel(m.model, lang, 'short')}</span>
                </div>
                <div className="tabular-nums mt-1 text-base font-semibold">
                  {formatInt(m.totalTp, lang)}/{formatInt(pooledSummary.totalK, lang)}
                </div>
                <div className="tabular-nums text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                  Obj {formatNumber(m.meanObjective, lang, 3)} · ROC {formatNumber(m.meanRoc, lang, 3)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}
