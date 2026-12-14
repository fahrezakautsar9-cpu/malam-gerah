import { useId, useMemo, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  formatInt,
  formatInterval,
  formatNumber,
  formatPercent,
  formatSignedDelta,
} from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type {
  BlockDays,
  BudgetKey,
  Lang,
  ScopeId,
  ScopePayload,
  Theme,
  UncertaintyMetricKey,
} from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface BootstrapForestPlotProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  lang: Lang;
  theme: Theme;
}

interface ForestItem {
  key: UncertaintyMetricKey;
  label: string;
  point: number;
  interval: [number, number];
  validCount: number;
  decimals: number;
}

const BLOCK_OPTIONS: readonly BlockDays[] = [7, 14, 28];
const BUDGET_OPTIONS: readonly BudgetKey[] = ['5', '10', '20'];

export function BootstrapForestPlot({
  scope,
  scopeData,
  lang,
  theme,
}: BootstrapForestPlotProps) {
  const [blockDays, setBlockDays] = useState<BlockDays>(14);
  const [budgetKey, setBudgetKey] = useState<BudgetKey>('10');
  const shouldReduceMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 28 };

  const l2Short = getModelLabel('V1_B', lang, 'short');
  const ridgeShort = getModelLabel('V2', lang, 'short');
  const refitShort = getModelLabel('refit_B', lang, 'short');
  const treeShort = getModelLabel('V1_tree_B', lang, 'short');
  const noTdShort = getModelLabel('V1_A', lang, 'short');

  const activeBlock = useMemo(() => {
    return (
      scopeData.summary.uncertainty.find((u) => u.block_days === blockDays) ??
      scopeData.summary.uncertainty[0]
    );
  }, [scopeData.summary.uncertainty, blockDays]);

  const summary = scopeData.summary;

  const { pickItems, rateItems, brierItem } = useMemo(() => {
    if (!activeBlock) {
      return { pickItems: [], rateItems: [], brierItem: null };
    }

    const f5 = summary.fixed['5'];
    const f10 = summary.fixed['10'];
    const f20 = summary.fixed['20'];

    const diffPer100 = (tpA: number, tpB: number, k: number) =>
      k > 0 ? ((tpA - tpB) / k) * 100 : 0;

    const pItems: ForestItem[] = [
      {
        key: 'delta_10',
        label:
          lang === 'id'
            ? `Jatah 10% (${ridgeShort} vs ${l2Short})`
            : `10% Budget (${ridgeShort} vs ${l2Short})`,
        point: diffPer100(f10.models.V2.tp, f10.models.V1_B.tp, f10.k),
        interval: activeBlock.intervals.delta_10,
        validCount: activeBlock.valid_by_metric.delta_10,
        decimals: 1,
      },
      {
        key: 'delta_5',
        label:
          lang === 'id'
            ? `Jatah 5% (${ridgeShort} vs ${l2Short})`
            : `5% Budget (${ridgeShort} vs ${l2Short})`,
        point: diffPer100(f5.models.V2.tp, f5.models.V1_B.tp, f5.k),
        interval: activeBlock.intervals.delta_5,
        validCount: activeBlock.valid_by_metric.delta_5,
        decimals: 1,
      },
      {
        key: 'delta_20',
        label:
          lang === 'id'
            ? `Jatah 20% (${ridgeShort} vs ${l2Short})`
            : `20% Budget (${ridgeShort} vs ${l2Short})`,
        point: diffPer100(f20.models.V2.tp, f20.models.V1_B.tp, f20.k),
        interval: activeBlock.intervals.delta_20,
        validCount: activeBlock.valid_by_metric.delta_20,
        decimals: 1,
      },
      {
        key: 'delta_vs_refit',
        label:
          lang === 'id'
            ? `Jatah 10% (${ridgeShort} vs ${refitShort})`
            : `10% Budget (${ridgeShort} vs ${refitShort})`,
        point: diffPer100(f10.models.V2.tp, f10.models.refit_B.tp, f10.k),
        interval: activeBlock.intervals.delta_vs_refit,
        validCount: activeBlock.valid_by_metric.delta_vs_refit,
        decimals: 1,
      },
      {
        key: 'delta_vs_tree',
        label:
          lang === 'id'
            ? `Jatah 10% (${ridgeShort} vs ${treeShort})`
            : `10% Budget (${ridgeShort} vs ${treeShort})`,
        point: diffPer100(f10.models.V2.tp, f10.models.V1_tree_B.tp, f10.k),
        interval: activeBlock.intervals.delta_vs_tree,
        validCount: activeBlock.valid_by_metric.delta_vs_tree,
        decimals: 1,
      },
      {
        key: 'delta_vs_A',
        label:
          lang === 'id'
            ? `Jatah 10% (${ridgeShort} vs ${noTdShort})`
            : `10% Budget (${ridgeShort} vs ${noTdShort})`,
        point: diffPer100(f10.models.V2.tp, f10.models.V1_A.tp, f10.k),
        interval: activeBlock.intervals.delta_vs_A,
        validCount: activeBlock.valid_by_metric.delta_vs_A,
        decimals: 1,
      },
    ];

    const nDaily = summary.daily.V2.n;
    const rItems: ForestItem[] = [
      {
        key: 'daily_fp_per100',
        label:
          lang === 'id'
            ? 'Selisih alarm keliru harian (16.00 WIB)'
            : 'Daily 16:00 false-alarm diff',
        point: nDaily > 0 ? ((summary.daily.V2.fp - summary.daily.V1_B.fp) / nDaily) * 100 : 0,
        interval: activeBlock.intervals.daily_fp_per100,
        validCount: activeBlock.valid_by_metric.daily_fp_per100,
        decimals: 2,
      },
      {
        key: 'daily_fn_per100',
        label:
          lang === 'id'
            ? 'Selisih awal episode terlewat (16.00 WIB)'
            : 'Daily 16:00 missed-onset diff',
        point: nDaily > 0 ? ((summary.daily.V2.fn - summary.daily.V1_B.fn) / nDaily) * 100 : 0,
        interval: activeBlock.intervals.daily_fn_per100,
        validCount: activeBlock.valid_by_metric.daily_fn_per100,
        decimals: 2,
      },
    ];

    const bItem: ForestItem = {
      key: 'brier_change',
      label:
        lang === 'id'
          ? `Perubahan Brier (${ridgeShort} − ${l2Short})`
          : `Brier Difference (${ridgeShort} − ${l2Short})`,
      point: summary.metrics.V2.brier - summary.metrics.V1_B.brier,
      interval: activeBlock.intervals.brier_change,
      validCount: activeBlock.valid_by_metric.brier_change,
      decimals: 4,
    };

    return { pickItems: pItems, rateItems: rItems, brierItem: bItem };
  }, [
    activeBlock,
    summary,
    lang,
    ridgeShort,
    l2Short,
    refitShort,
    treeShort,
    noTdShort,
  ]);

  const buildSubPanelScale = (items: ForestItem[], minAbsSpan: number) => {
    let minVal = -minAbsSpan;
    let maxVal = minAbsSpan;
    for (const item of items) {
      minVal = Math.min(minVal, item.interval[0], item.point);
      maxVal = Math.max(maxVal, item.interval[1], item.point);
    }
    const pad = Math.max((maxVal - minVal) * 0.08, minAbsSpan * 0.15);
    return {
      domain: [minVal - pad, maxVal + pad] as [number, number],
    };
  };

  const renderForestSubPanel = (
    panelId: string,
    panelTitle: string,
    panelSubtitle: string,
    items: ForestItem[],
    minAbsSpan: number,
    negativeGood: boolean,
  ) => {
    const svgWidth = 780;
    const rowHeight = 42;
    const margin = { top: 26, right: 185, bottom: 28, left: 280 };
    const height = margin.top + margin.bottom + items.length * rowHeight;
    const { domain } = buildSubPanelScale(items, minAbsSpan);

    const xScale = scaleLinear()
      .domain(domain)
      .nice(5)
      .range([margin.left, svgWidth - margin.right]);

    const zeroX = xScale(0);
    const ticks = xScale.ticks(5);
    const okColor = theme === 'dark' ? '#5EEAD4' : '#1E6B47';
    const ridgeColor = getModelColor('V2', theme);
    const neutralColor = theme === 'dark' ? '#94A3B8' : '#4F5C6E';

    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-xs font-semibold">{panelTitle}</h4>
          <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
            {panelSubtitle}
          </span>
        </div>

        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgWidth} ${height}`}
            className="block h-auto w-full min-w-[600px]"
            role="img"
            aria-label={panelTitle}
          >
            <defs>
              <filter id={`zero-glow-${panelId}-${uid}`} x="-30%" y="-10%" width="160%" height="120%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Tick Gridlines */}
            {ticks.map((tick) => {
              const x = xScale(tick);
              const isZero = Math.abs(tick) < 1e-9;
              return (
                <g key={tick}>
                  <line
                    x1={x}
                    x2={x}
                    y1={margin.top - 6}
                    y2={height - margin.bottom}
                    stroke="var(--border-hairline)"
                    strokeWidth={0.85}
                    strokeDasharray={isZero ? undefined : '2 3'}
                    opacity={isZero ? 0 : 0.75}
                  />
                  <text
                    x={x}
                    y={height - 8}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontFamily="var(--font-mono)"
                    fontWeight={isZero ? 600 : 400}
                    fill={isZero ? 'var(--ink-primary)' : 'var(--ink-muted)'}
                  >
                    {formatNumber(tick, lang, items[0]?.decimals === 4 ? 3 : 1)}
                  </text>
                </g>
              );
            })}

            {/* Bold Glowing Vertical Zero Reference Line */}
            <line
              x1={zeroX}
              x2={zeroX}
              y1={margin.top - 10}
              y2={height - margin.bottom}
              stroke="var(--ink-primary)"
              strokeWidth={1.6}
              strokeDasharray="4 3"
              filter={`url(#zero-glow-${panelId}-${uid})`}
            />
            <text
              x={zeroX}
              y={12}
              textAnchor="middle"
              fontSize={9.5}
              fontFamily="var(--font-mono)"
              fontWeight={600}
              fill="var(--ink-primary)"
            >
              0 ({lang === 'id' ? 'tanpa selisih' : 'no diff'})
            </text>

            {/* Glowing Capsule CI Rows */}
            {items.map((item, idx) => {
              const cy = margin.top + idx * rowHeight + rowHeight / 2;
              const xLow = xScale(item.interval[0]);
              const xHigh = xScale(item.interval[1]);
              const xPoint = xScale(item.point);
              const spansZero = item.interval[0] <= 0 && item.interval[1] >= 0;
              const strictlyFavorsRidge = negativeGood
                ? item.interval[1] < 0
                : item.interval[0] > 0;

              const barColor = spansZero
                ? neutralColor
                : strictlyFavorsRidge
                  ? okColor
                  : ridgeColor;

              const capsuleX = Math.min(xLow, xHigh);
              const capsuleW = Math.max(4, Math.abs(xHigh - xLow));

              return (
                <g key={item.key}>
                  {idx > 0 && (
                    <line
                      x1={0}
                      x2={svgWidth}
                      y1={margin.top + idx * rowHeight}
                      y2={margin.top + idx * rowHeight}
                      stroke="var(--border-hairline)"
                      strokeWidth={0.75}
                      opacity={0.55}
                    />
                  )}

                  {/* Left Row Label (280px gutter ensures zero clipping) */}
                  <text
                    x={margin.left - 14}
                    y={cy - 2}
                    textAnchor="end"
                    fontSize={10.5}
                    fontWeight={500}
                    fill="var(--ink-primary)"
                  >
                    {item.label}
                  </text>
                  <text
                    x={margin.left - 14}
                    y={cy + 11}
                    textAnchor="end"
                    fontSize={9}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-muted)"
                  >
                    n={formatInt(item.validCount, lang)} ·{' '}
                    {spansZero
                      ? lang === 'id'
                        ? 'meliputi 0'
                        : 'spans 0'
                      : negativeGood && item.interval[1] < 0
                        ? lang === 'id'
                          ? 'seluruhnya < 0'
                          : 'strictly < 0'
                        : lang === 'id'
                          ? 'seluruhnya ≠ 0'
                          : 'excludes 0'}
                  </text>

                  {/* Soft Outer Glow Halo Capsule */}
                  <rect
                    x={capsuleX - 2}
                    y={cy - 6}
                    width={capsuleW + 4}
                    height={12}
                    rx={6}
                    fill={barColor}
                    fillOpacity={0.18}
                  />

                  {/* Crisp 6px Rounded CI Capsule Track */}
                  <rect
                    x={capsuleX}
                    y={cy - 3}
                    width={capsuleW}
                    height={6}
                    rx={3}
                    fill={barColor}
                    fillOpacity={0.78}
                  >
                    <title>
                      {`${item.label}: ${formatSignedDelta(item.point, lang, item.decimals)} (95% CI: ${formatInterval(item.interval, lang, item.decimals)})`}
                    </title>
                  </rect>

                  {/* Bright Center Diamond Point Estimate */}
                  <polygon
                    points={`${xPoint},${cy - 6} ${xPoint + 5.5},${cy} ${xPoint},${cy + 6} ${xPoint - 5.5},${cy}`}
                    fill={barColor}
                    stroke="var(--bg-surface)"
                    strokeWidth={1.5}
                  >
                    <title>
                      {`${item.label}: ${formatSignedDelta(item.point, lang, item.decimals)} (95% CI: ${formatInterval(item.interval, lang, item.decimals)})`}
                    </title>
                  </polygon>

                  {/* Right Numerical CI Readout */}
                  <text
                    x={svgWidth - margin.right + 14}
                    y={cy - 2}
                    textAnchor="start"
                    fontSize={10.5}
                    fontFamily="var(--font-mono)"
                    fontWeight={600}
                    fill={barColor}
                  >
                    {formatSignedDelta(item.point, lang, item.decimals)}
                  </text>
                  <text
                    x={svgWidth - margin.right + 14}
                    y={cy + 11}
                    textAnchor="start"
                    fontSize={9.5}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-secondary)"
                  >
                    [{formatInterval(item.interval, lang, item.decimals)}]
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    );
  };

  const selectedBudget = summary.fixed[budgetKey];
  const anyPickSpansZero = pickItems.some(
    (it) => it.interval[0] <= 0 && it.interval[1] >= 0,
  );
  const brierStrictlyNegative = brierItem !== null && brierItem.interval[1] < 0;

  const title =
    lang === 'id'
      ? 'Evaluasi Jatah Tetap & Ketidakpastian Bootstrap Blok Berpasangan'
      : 'Fixed-Budget Evaluation & Paired Block-Bootstrap Uncertainty';

  const subtitle =
    lang === 'id'
      ? 'Perbandingan pada jatah pilihan tetap (5/10/20%), simulasi sinyal 16.00 WIB, dan interval kepercayaan 95% dari 2.000 ulangan blok kalender bergerak.'
      : 'Side-by-side fixed selection budgets (5/10/20%), daily 16:00 WIB signal trade-offs, and 95% CIs across 2,000 paired moving-block bootstrap replicates.';

  return (
    <ChartCard
      figureNumber="04"
      title={title}
      subtitle={subtitle}
      scope={scope}
      lang={lang}
      sourceNote={`${COPY[lang].brand.stationLabel} · ${
        activeBlock
          ? `${lang === 'id' ? 'Blok' : 'Block'} ${activeBlock.block_days}d · seed ${activeBlock.seed}`
          : ''
      }`}
      footerNote={
        <span>
          {lang === 'id'
            ? 'Interval bersyarat pada parameter model yang telah dikunci (tidak mencakup ragam pemilihan model).'
            : 'Intervals are conditional on fixed locked models (excluding model-selection variance).'}
        </span>
      }
      headerAction={
        <div
          role="group"
          aria-label={COPY[lang].workbench.filters.blockDaysLabel}
          className="optical-glass-pill inline-flex items-center p-1"
        >
          {BLOCK_OPTIONS.map((days) => {
            const active = blockDays === days;
            const isPrimary = days === 14;
            return (
              <button
                key={days}
                type="button"
                aria-pressed={active}
                onClick={() => setBlockDays(days)}
                className="relative rounded-full px-3 py-1 text-xs font-medium transition-colors"
                style={{
                  color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="bootstrap-block-pill"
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
                <span className="relative z-10 whitespace-nowrap">
                  {days} {lang === 'id' ? 'hari' : 'd'}
                  {isPrimary ? (lang === 'id' ? ' (Utama)' : ' (Primary)') : ''}
                </span>
              </button>
            );
          })}
        </div>
      }
      accessibleTable={{
        caption: title,
        columns: [
          { key: 'metric', label: lang === 'id' ? 'Metrik' : 'Metric' },
          { key: 'point', label: lang === 'id' ? 'Estimasi Titik' : 'Point Est.', align: 'right' },
          { key: 'ci', label: '95% CI', align: 'right' },
          { key: 'valid', label: lang === 'id' ? 'Valid' : 'Valid Reps', align: 'right' },
          { key: 'status', label: lang === 'id' ? 'Posisi thd 0' : 'Zero Check' },
        ],
        rows: [...pickItems, ...rateItems, ...(brierItem ? [brierItem] : [])].map((it) => {
          const spansZero = it.interval[0] <= 0 && it.interval[1] >= 0;
          return {
            id: it.key,
            cells: {
              metric: it.label,
              point: formatSignedDelta(it.point, lang, it.decimals),
              ci: formatInterval(it.interval, lang, it.decimals),
              valid: formatInt(it.validCount, lang),
              status: spansZero
                ? lang === 'id'
                  ? 'Meliputi 0'
                  : 'Spans 0'
                : lang === 'id'
                  ? 'Tidak meliputi 0'
                  : 'Excludes 0',
            },
          };
        }),
      }}
    >
      {/* Borderless Hairline Paired Budget & Daily Signal Strip */}
      <div className="mb-4 grid gap-6 lg:grid-cols-2">
        {/* Fixed Budget Section */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold">
              {COPY[lang].workbench.filters.budgetLabel} (k ={' '}
              <span className="tabular-nums">{formatInt(selectedBudget.k, lang)}</span>)
            </span>
            <div className="optical-glass-pill inline-flex items-center p-0.5">
              {BUDGET_OPTIONS.map((b) => {
                const active = budgetKey === b;
                return (
                  <button
                    key={b}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setBudgetKey(b)}
                    className="tabular-nums relative rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors"
                    style={{
                      color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="evaluation-budget-pill"
                        transition={springTransition}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full"
                        style={{
                          background: 'var(--glass-pill-active-bg)',
                          boxShadow: 'var(--glass-pill-active-shadow)',
                        }}
                      />
                    )}
                    <span className="relative z-10">{b}%</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            {(['V1_B', 'V2'] as const).map((mk) => {
              const st = selectedBudget.models[mk];
              const colorHex = getModelColor(mk, theme);
              return (
                <div key={mk} className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: colorHex,
                        boxShadow: `0 0 8px ${colorHex}`,
                      }}
                      aria-hidden="true"
                    />
                    <span>{getModelLabel(mk, lang, 'short')}</span>
                  </div>
                  <div className="tabular-nums text-xl font-semibold">
                    {formatInt(st.tp, lang)} / {formatInt(summary.onsets, lang)}{' '}
                    <span className="text-[11px] font-normal" style={{ color: 'var(--ink-muted)' }}>
                      ({formatPercent(st.precision, lang, 1)} P)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="tabular-nums text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
            {lang === 'id'
              ? `Bersama: ${formatInt(selectedBudget.both, lang)} · Tambahan ${ridgeShort}: +${formatInt(selectedBudget.extra, lang)} · Hanya ${l2Short}: +${formatInt(selectedBudget.lost, lang)}`
              : `Shared hits: ${formatInt(selectedBudget.both, lang)} · ${ridgeShort} unique: +${formatInt(selectedBudget.extra, lang)} · ${l2Short} unique: +${formatInt(selectedBudget.lost, lang)}`}
          </p>
        </div>

        {/* Daily 16:00 WIB Signal Comparison */}
        <div className="space-y-3">
          <div className="text-xs font-semibold">
            {lang === 'id'
              ? 'Simulasi Sinyal Harian Pukul 16.00 WIB (P90 Validasi Maju)'
              : 'Daily 16:00 WIB Signal Simulation (Forward P90 Cutoffs)'}
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            {(['V1_B', 'V2'] as const).map((mk) => {
              const d = summary.daily[mk];
              const colorHex = getModelColor(mk, theme);
              return (
                <div key={mk} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: colorHex,
                          boxShadow: `0 0 8px ${colorHex}`,
                        }}
                        aria-hidden="true"
                      />
                      <span>{getModelLabel(mk, lang, 'short')}</span>
                    </span>
                    <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                      ≥ {formatNumber(d.cutoff, lang, 3)}
                    </span>
                  </div>
                  <div className="tabular-nums flex flex-wrap items-baseline gap-x-1.5 text-[15px] font-semibold">
                    <span className="whitespace-nowrap">
                      {formatInt(d.tp, lang)} {lang === 'id' ? 'tepat' : 'hits'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap" style={{ color: 'var(--color-fp)' }}>
                      {formatInt(d.fp, lang)} {lang === 'id' ? 'keliru' : 'FP'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>
                      {formatInt(d.fn, lang)} {lang === 'id' ? 'lewat' : 'FN'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="tabular-nums text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
            {lang === 'id'
              ? `Ambang bawaan ${getModelLabel('V1_B_original_threshold', lang, 'short')}: ${formatInt(summary.daily.V1_B_original_threshold.selections, lang)} sinyal (${formatInt(summary.daily.V1_B_original_threshold.tp, lang)} tepat, ${formatInt(summary.daily.V1_B_original_threshold.fp, lang)} keliru).`
              : `Reference ${getModelLabel('V1_B_original_threshold', lang, 'short')}: ${formatInt(summary.daily.V1_B_original_threshold.selections, lang)} signals (${formatInt(summary.daily.V1_B_original_threshold.tp, lang)} hits, ${formatInt(summary.daily.V1_B_original_threshold.fp, lang)} FP).`}
          </p>
        </div>
      </div>

      {/* Zero-Crossing vs Strictly Negative Brier Callouts */}
      <div className="mb-4 grid gap-2.5 sm:grid-cols-2">
        <div
          className="flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor: anyPickSpansZero
              ? 'var(--color-warning-bg)'
              : 'var(--bg-subtle)',
            color: anyPickSpansZero ? 'var(--color-warning)' : 'var(--ink-secondary)',
          }}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <span className="font-semibold">
              {lang === 'id'
                ? 'Interval jatah tetap & sinyal meliputi nol:'
                : 'Fixed-budget & signal CIs span zero:'}
            </span>{' '}
            {scope === 'strict'
              ? lang === 'id'
                ? 'Uji Utama Ketat hanya memiliki 1 awal episode sehingga batas bawah interval dimulai dari 0 dan sangat bergantung pada satu malam.'
                : 'Strict Primary Test has only 1 onset, so interval lower bounds start at 0 and depend heavily on a single case.'
              : lang === 'id'
                ? `Pada blok ${blockDays} hari, seluruh interval selisih temuan per 100 pilihan dan laju sinyal harian masih mencakup 0 — arah keunggulan peringkat jatah belum pasti.`
                : `At ${blockDays}-day blocks, all fixed-budget hit differences per 100 picks and daily signal rate differences include 0 — ranking superiority remains uncertain.`}
          </div>
        </div>

        <div
          className="flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor: brierStrictlyNegative
              ? 'var(--color-verified-ok-bg)'
              : 'var(--bg-subtle)',
            color: brierStrictlyNegative
              ? 'var(--color-verified-ok)'
              : 'var(--ink-secondary)',
          }}
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <span className="font-semibold">
              {lang === 'id'
                ? 'Perubahan Brier seluruhnya negatif:'
                : 'Brier change strictly negative:'}
            </span>{' '}
            {brierItem && (
              <span className="tabular-nums">
                {formatSignedDelta(brierItem.point, lang, 4)} (95% CI:{' '}
                {formatInterval(brierItem.interval, lang, 4)}) —{' '}
                {lang === 'id'
                  ? `${ridgeShort} konsisten menurunkan galat kuadrat probabilitas.`
                  : `${ridgeShort} consistently lowers quadratic probability error.`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Block Metadata Strip */}
      {activeBlock && (
        <div
          className="tabular-nums mb-3 flex flex-wrap items-center gap-3 text-[11px]"
          style={{ color: 'var(--ink-muted)' }}
        >
          <span>
            {lang === 'id' ? 'Panjang blok:' : 'Block length:'}{' '}
            <strong style={{ color: 'var(--ink-primary)' }}>
              {activeBlock.block_days} {lang === 'id' ? 'hari' : 'days'}
            </strong>
          </span>
          <span>·</span>
          <span>
            Seed: <strong style={{ color: 'var(--ink-primary)' }}>{activeBlock.seed}</strong>
          </span>
          <span>·</span>
          <span>
            {lang === 'id' ? 'Replika valid keseluruhan:' : 'Overall valid replicates:'}{' '}
            <strong style={{ color: 'var(--ink-primary)' }}>
              {formatInt(activeBlock.valid, lang)} / 2.000
            </strong>
          </span>
        </div>
      )}

      {/* Three Cleanly Scaled Diverging Forest Sub-Panels with Specular Dividers */}
      <div className="space-y-4">
        <div className="specular-divider" />
        {renderForestSubPanel(
          'picks',
          lang === 'id'
            ? 'Selisih Temuan Jatah Tetap (per 100 pilihan)'
            : 'Fixed-Budget Hit Differences (per 100 picks)',
          lang === 'id'
            ? `Nilai > 0 berarti ${ridgeShort} menangkap lebih banyak awal episode`
            : `Values > 0 indicate more onsets captured by ${ridgeShort}`,
          pickItems,
          20,
          false,
        )}

        <div className="specular-divider" />
        {renderForestSubPanel(
          'rates',
          lang === 'id'
            ? 'Laju Sinyal Harian 16.00 WIB (per 100 malam)'
            : 'Daily 16:00 WIB Rate Differences (per 100 nights)',
          lang === 'id'
            ? 'FP > 0 = lebih banyak alarm keliru; FN < 0 = lebih sedikit kejadian terlewat'
            : 'FP > 0 = more false alarms; FN < 0 = fewer missed onsets',
          rateItems,
          4,
          false,
        )}

        <div className="specular-divider" />
        {brierItem &&
          renderForestSubPanel(
            'brier',
            lang === 'id'
              ? 'Perubahan Skor Brier (Kalibrasi Probabilitas)'
              : 'Brier Score Difference (Probability Accuracy)',
            lang === 'id'
              ? `Nilai < 0 berarti ${ridgeShort} memiliki galat Brier lebih kecil`
              : `Values < 0 mean ${ridgeShort} achieves lower Brier error`,
            [brierItem],
            0.02,
            true,
          )}
      </div>
    </ChartCard>
  );
}
