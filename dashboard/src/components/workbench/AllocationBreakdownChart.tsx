import { useId, useMemo, useState } from 'react';
import { scaleBand, scaleLinear } from 'd3-scale';
import { AlertCircle } from 'lucide-react';
import { formatInt, formatPercent } from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type {
  AllNightsStrategyKey,
  Lang,
  MetaPayload,
  ScopeId,
  ScopePayload,
  Theme,
} from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface AllocationBreakdownChartProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  meta: MetaPayload;
  lang: Lang;
  theme: Theme;
}

type AllocSeriesKey = 'V1_original' | 'V1_onsets_only' | 'V2_onsets_only';
const ALLOC_SERIES: readonly AllocSeriesKey[] = [
  'V1_original',
  'V1_onsets_only',
  'V2_onsets_only',
];

const STRATEGY_KEYS: readonly AllNightsStrategyKey[] = ['V1_B', 'V2_only', 'hybrid'];

export function AllocationBreakdownChart({
  scope,
  scopeData,
  meta,
  lang,
  theme,
}: AllocationBreakdownChartProps) {
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);
  const uid = useId().replace(/:/g, '');

  const l2Short = getModelLabel('V1_B', lang, 'short');
  const ridgeShort = getModelLabel('V2', lang, 'short');

  const partAGeometry = useMemo(() => {
    const width = 640;
    const height = 272;
    const margin = { top: 28, right: 20, bottom: 54, left: 48 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const years = meta.allocation.map((r) => String(r.year));
    const maxHits = Math.max(
      1,
      ...meta.allocation.flatMap((r) => [r.V1_original, r.V1_onsets_only, r.V2_onsets_only]),
    );

    const xGroup = scaleBand<string>()
      .domain(years)
      .range([margin.left, margin.left + innerWidth])
      .paddingInner(0.24)
      .paddingOuter(0.12);

    const xSub = scaleBand<AllocSeriesKey>()
      .domain(ALLOC_SERIES)
      .range([0, xGroup.bandwidth()])
      .padding(0.16);

    // Bar baseline strictly at 0
    const yScale = scaleLinear()
      .domain([0, Math.ceil((maxHits + 3) / 5) * 5])
      .range([margin.top + innerHeight, margin.top]);

    const yTicks = yScale.ticks(5);
    const dev2025X = xGroup('2025') ?? margin.left;
    const test2026X = xGroup('2026') ?? margin.left + innerWidth;
    const dividerX = (dev2025X + xGroup.bandwidth() + test2026X) / 2;

    return {
      width,
      height,
      margin,
      innerWidth,
      innerHeight,
      xGroup,
      xSub,
      yScale,
      yTicks,
      dividerX,
    };
  }, [meta.allocation]);

  const partBGeometry = useMemo(() => {
    const width = 640;
    const rowHeight = 52;
    const margin = { top: 24, right: 136, bottom: 32, left: 196 };
    const height = margin.top + margin.bottom + STRATEGY_KEYS.length * rowHeight;

    const allNights = scopeData.summary.all_nights;
    const maxSelections = Math.max(
      1,
      ...STRATEGY_KEYS.map((k) => allNights[k].selections),
    );

    // Baseline strictly at 0
    const xScale = scaleLinear()
      .domain([0, Math.max(maxSelections, 6)])
      .nice(5)
      .range([margin.left, width - margin.right]);

    const ticks = xScale.ticks(5);

    return {
      width,
      height,
      rowHeight,
      margin,
      xScale,
      ticks,
      maxSelections,
    };
  }, [scopeData.summary.all_nights]);

  const l2Hex = getModelColor('V1_B', theme);
  const ridgeHex = getModelColor('V2', theme);
  const origHex = theme === 'dark' ? '#94A3B8' : '#647080';
  const onsetHex = theme === 'dark' ? '#F87171' : '#B42318';
  const hybridHex = getModelColor('hybrid', theme);

  const seriesMeta: Record<AllocSeriesKey, { label: string; colorHex: string }> = {
    V1_original: {
      label: getModelLabel('V1_original', lang, 'short'),
      colorHex: origHex,
    },
    V1_onsets_only: {
      label: getModelLabel('V1_onsets_only', lang, 'short'),
      colorHex: l2Hex,
    },
    V2_onsets_only: {
      label: getModelLabel('V2_onsets_only', lang, 'short'),
      colorHex: ridgeHex,
    },
  };

  const hoveredAllocRow =
    hoveredYear !== null
      ? meta.allocation.find((r) => r.year === hoveredYear) ?? null
      : null;

  const allNights = scopeData.summary.all_nights;
  const totalCompleteNights = allNights.V1_B.n;
  const totalHotNights = allNights.V1_B.events;
  const allNightsK = allNights.V1_B.selections;

  const title =
    lang === 'id'
      ? 'Diagnostik Alokasi: Memisahkan Pemfokusan Sasaran dari Perubahan Model'
      : 'Allocation Diagnostic: Separating Target Focusing from Model Architecture';

  const subtitle =
    lang === 'id'
      ? 'Membandingkan perolehan awal episode saat jatah pilihan difokuskan ke malam setelah malam biasa (A) dan pertukaran antara awal vs lanjutan pada seluruh malam (B).'
      : 'Contrasting onset gains from restricting fixed budgets to post-ordinary nights (A) and the onset-versus-continuation trade-off across all nights (B).';

  return (
    <ChartCard
      figureNumber="05"
      title={title}
      subtitle={subtitle}
      scope={scope}
      lang={lang}
      sourceNote={`${COPY[lang].brand.stationLabel} · allocation & all-nights`}
      footerNote={
        <span>
          {lang === 'id'
            ? 'Jatah pada seluruh malam berbeda penyebut dari uji utama khusus malam berisiko.'
            : 'All-nights budget uses a different denominator than the post-ordinary onset scope.'}
        </span>
      }
      accessibleTable={{
        caption: title,
        columns: [
          { key: 'year', label: lang === 'id' ? 'Tahun / Sumber' : 'Year / Source' },
          { key: 'k', label: lang === 'id' ? 'Jatah (k)' : 'Budget (k)', align: 'right' },
          { key: 'events', label: lang === 'id' ? 'Awal Episode' : 'Onsets', align: 'right' },
          { key: 'v1orig', label: seriesMeta.V1_original.label, align: 'right' },
          { key: 'v1ons', label: seriesMeta.V1_onsets_only.label, align: 'right' },
          { key: 'v2ons', label: seriesMeta.V2_onsets_only.label, align: 'right' },
        ],
        rows: meta.allocation.map((r) => ({
          id: String(r.year),
          cells: {
            year: `${r.year} (${r.source === 'development' ? (lang === 'id' ? 'Pengembangan' : 'Development') : 'Sensitivitas 413'})`,
            k: r.k,
            events: r.events,
            v1orig: r.V1_original,
            v1ons: r.V1_onsets_only,
            v2ons: r.V2_onsets_only,
          },
        })),
      }}
    >
      <div className="space-y-6">
        {/* Part A: Development (2023-2025) vs Sensitivity 413 (2026) */}
        <section
          aria-label={
            lang === 'id'
              ? 'Bagian A: Pengaruh pemfokusan awal episode per tahun'
              : 'Part A: Yearly impact of onset-focused allocation'
          }
          className="space-y-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-xs font-semibold">
                  {lang === 'id'
                    ? 'Bagian A · Lonjakan 7 → 23 → 25 Berasal Terutama dari Pemfokusan Sasaran'
                    : 'Part A · Most of the 7 → 23 → 25 Gain Comes from Target Focusing'}
                </h4>
                <span className="optical-glass-pill px-2 py-0.5 text-[10px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
                  {lang === 'id' ? 'Pengembangan 2023–2025' : 'Development 2023–2025'}
                </span>
                <span
                  className="optical-glass-pill px-2 py-0.5 text-[10px] font-medium"
                  style={{ color: 'var(--color-warning)' }}
                >
                  {lang === 'id' ? 'Sensitivitas 2026' : 'Sensitivity 2026'}
                </span>
              </div>
              <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                {lang === 'id'
                  ? 'Pada pengembangan 2024–2025 (64 pilihan), mengarahkan jatah hanya ke malam setelah malam biasa menaikkan temuan Logistik L2 dari 7 (3+4) menjadi 23 (16+7); Ridge THI mencapai 25 (18+7). Pada 2026 (28 pilihan): 6 → 20 vs 17.'
                  : 'In 2024–2025 development (64 picks), focusing the budget solely on post-ordinary nights lifts Logistic L2 hits from 7 (3+4) to 23 (16+7); Ridge THI reaches 25 (18+7). In 2026 (28 picks): 6 → 20 vs 17.'}
              </p>
            </div>

            {hoveredAllocRow && (
              <div
                className="optical-glass-pill tabular-nums px-3 py-1 text-[11px]"
                style={{ color: 'var(--ink-primary)' }}
              >
                {hoveredAllocRow.year} ({hoveredAllocRow.source}) · k={hoveredAllocRow.k} ·{' '}
                {hoveredAllocRow.V1_original} → {hoveredAllocRow.V1_onsets_only} vs{' '}
                {hoveredAllocRow.V2_onsets_only}
              </div>
            )}
          </div>

          {/* Series Legend */}
          <div className="flex flex-wrap items-center gap-4 text-[11px]">
            {ALLOC_SERIES.map((sk) => (
              <span key={sk} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: seriesMeta[sk].colorHex,
                    boxShadow: sk !== 'V1_original' ? `0 0 8px ${seriesMeta[sk].colorHex}` : 'none',
                  }}
                  aria-hidden="true"
                />
                <span>{seriesMeta[sk].label}</span>
              </span>
            ))}
          </div>

          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${partAGeometry.width} ${partAGeometry.height}`}
              className="block h-auto w-full min-w-[500px]"
              role="img"
              aria-label={
                lang === 'id'
                  ? 'Grafik batang kapsul alokasi awal episode 2023–2026'
                  : 'Grouped capsule bar chart of onset allocation 2023–2026'
              }
            >
              <defs>
                {ALLOC_SERIES.map((sk) => {
                  const hex = seriesMeta[sk].colorHex;
                  return (
                    <linearGradient
                      key={sk}
                      id={`alloc-grad-${sk}-${uid}`}
                      x1="0%"
                      y1="0%"
                      x2="0%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor={hex} stopOpacity="0.98" />
                      <stop offset="100%" stopColor={hex} stopOpacity="0.58" />
                    </linearGradient>
                  );
                })}
              </defs>

              {/* Y Gridlines */}
              {partAGeometry.yTicks.map((tick) => {
                const y = partAGeometry.yScale(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={partAGeometry.margin.left}
                      x2={partAGeometry.width - partAGeometry.margin.right}
                      y1={y}
                      y2={y}
                      stroke={tick === 0 ? 'var(--border-strong)' : 'var(--border-hairline)'}
                      strokeWidth={tick === 0 ? 1.25 : 0.85}
                    />
                    <text
                      x={partAGeometry.margin.left - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize={10}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink-muted)"
                    >
                      {formatInt(tick, lang)}
                    </text>
                  </g>
                );
              })}

              {/* Development vs Sensitivity 413 Denominator Split */}
              <line
                x1={partAGeometry.dividerX}
                x2={partAGeometry.dividerX}
                y1={partAGeometry.margin.top - 10}
                y2={partAGeometry.margin.top + partAGeometry.innerHeight}
                stroke="var(--border-strong)"
                strokeWidth={1.25}
                strokeDasharray="4 4"
              />
              <text
                x={(partAGeometry.margin.left + partAGeometry.dividerX) / 2}
                y={14}
                textAnchor="middle"
                fontSize={10}
                fontWeight={600}
                fill="var(--ink-secondary)"
              >
                {lang === 'id'
                  ? 'Pengembangan (2023–2025 · penyebut latih)'
                  : 'Development (2023–2025 · dev denominator)'}
              </text>
              <text
                x={(partAGeometry.dividerX + partAGeometry.width - partAGeometry.margin.right) / 2}
                y={14}
                textAnchor="middle"
                fontSize={10}
                fontWeight={600}
                fill="var(--color-warning)"
              >
                {lang === 'id' ? 'Sensitivitas 413 (2026)' : 'Sensitivity 413 (2026)'}
              </text>

              {/* Grouped Rounded Glowing Gradient Capsule Bars */}
              {meta.allocation.map((row) => {
                const gx = partAGeometry.xGroup(String(row.year)) ?? 0;
                const bandW = partAGeometry.xGroup.bandwidth();
                const zeroY = partAGeometry.yScale(0);

                return (
                  <g
                    key={row.year}
                    onMouseEnter={() => setHoveredYear(row.year)}
                    onMouseLeave={() => setHoveredYear(null)}
                  >
                    {ALLOC_SERIES.map((sk) => {
                      const val = row[sk];
                      const sx = gx + (partAGeometry.xSub(sk) ?? 0);
                      const sw = partAGeometry.xSub.bandwidth();
                      const yTop = partAGeometry.yScale(val);
                      const barH = Math.max(0, zeroY - yTop);
                      const metaS = seriesMeta[sk];

                      return (
                        <g key={sk}>
                          {barH > 0 && sk !== 'V1_original' && (
                            <rect
                              x={sx - 2}
                              y={yTop - 2}
                              width={sw + 4}
                              height={barH + 2}
                              rx={7}
                              fill={metaS.colorHex}
                              fillOpacity={0.14}
                              pointerEvents="none"
                            />
                          )}
                          <rect
                            x={sx}
                            y={yTop}
                            width={sw}
                            height={barH}
                            rx={6}
                            fill={`url(#alloc-grad-${sk}-${uid})`}
                          >
                            <title>
                              {`${row.year} (${row.source}) · ${metaS.label}: ${val} ${lang === 'id' ? 'awal episode' : 'onsets'} (k=${row.k}, events=${row.events})`}
                            </title>
                          </rect>
                          <text
                            x={sx + sw / 2}
                            y={yTop - 6}
                            textAnchor="middle"
                            fontSize={10}
                            fontFamily="var(--font-mono)"
                            fontWeight={600}
                            fill="var(--ink-primary)"
                          >
                            {formatInt(val, lang)}
                          </text>
                        </g>
                      );
                    })}

                    <text
                      x={gx + bandW / 2}
                      y={zeroY + 16}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={600}
                      fill="var(--ink-primary)"
                    >
                      {row.year}
                    </text>
                    <text
                      x={gx + bandW / 2}
                      y={zeroY + 30}
                      textAnchor="middle"
                      fontSize={9}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink-muted)"
                    >
                      k={row.k} · ev={row.events}
                    </text>
                  </g>
                );
              })}

              <text
                x={14}
                y={partAGeometry.margin.top + partAGeometry.innerHeight / 2}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={600}
                fill="var(--ink-secondary)"
                transform={`rotate(-90 14 ${partAGeometry.margin.top + partAGeometry.innerHeight / 2})`}
              >
                {lang === 'id' ? 'Awal episode ditemukan' : 'Onsets captured'}
              </text>
            </svg>
          </div>
        </section>

        <div className="specular-divider" />

        {/* Part B: All-Nights Stacked Rounded Capsules */}
        <section
          aria-label={
            lang === 'id'
              ? 'Bagian B: Awal episode vs lanjutan pada seluruh malam lengkap'
              : 'Part B: Onset vs continuation breakdown on all complete nights'
          }
          className="space-y-3"
        >
          <div>
            <h4 className="text-xs font-semibold">
              {lang === 'id'
                ? `Bagian B · Pertukaran Awal Episode vs Lanjutan pada Seluruh Malam (${formatInt(totalCompleteNights, lang)} malam, jatah k=${formatInt(allNightsK, lang)})`
                : `Part B · Onset vs Continuation Trade-Off Across All Nights (${formatInt(totalCompleteNights, lang)} nights, budget k=${formatInt(allNightsK, lang)})`}
            </h4>
            <p className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
              {lang === 'id'
                ? `Dari ${formatInt(totalHotNights, lang)} total malam gerah di cakupan aktif, memusatkan seluruh ${formatInt(allNightsK, lang)} pilihan ke malam berisiko awal episode melepas seluruh slot lanjutan episode.`
                : `Out of ${formatInt(totalHotNights, lang)} total hot nights in this scope, focusing all ${formatInt(allNightsK, lang)} picks onto onset candidates drops all multi-night continuations.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: onsetHex, boxShadow: `0 0 8px ${onsetHex}` }}
                aria-hidden="true"
              />
              <span>{lang === 'id' ? 'Awal episode (TP)' : 'Episode onsets (TP)'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: hybridHex, boxShadow: `0 0 8px ${hybridHex}` }}
                aria-hidden="true"
              />
              <span>{lang === 'id' ? 'Lanjutan episode (TP)' : 'Continuations (TP)'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-strong)',
                }}
                aria-hidden="true"
              />
              <span>{lang === 'id' ? 'Pilihan bukan malam gerah (FP)' : 'Non-hot picks (FP)'}</span>
            </span>
          </div>

          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${partBGeometry.width} ${partBGeometry.height}`}
              className="block h-auto w-full min-w-[500px]"
              role="img"
              aria-label={
                lang === 'id'
                  ? 'Diagram batang kapsul bertumpuk awal episode vs lanjutan'
                  : 'Stacked capsule bar chart of onsets vs continuations'
              }
            >
              <defs>
                <linearGradient id={`st-onset-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={onsetHex} stopOpacity="0.82" />
                  <stop offset="100%" stopColor={onsetHex} stopOpacity="1" />
                </linearGradient>
                <linearGradient id={`st-cont-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={hybridHex} stopOpacity="0.82" />
                  <stop offset="100%" stopColor={hybridHex} stopOpacity="1" />
                </linearGradient>
              </defs>

              {partBGeometry.ticks.map((tick) => {
                const x = partBGeometry.xScale(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={x}
                      x2={x}
                      y1={partBGeometry.margin.top - 4}
                      y2={partBGeometry.height - partBGeometry.margin.bottom}
                      stroke={tick === 0 ? 'var(--border-strong)' : 'var(--border-hairline)'}
                      strokeWidth={tick === 0 ? 1.25 : 0.85}
                    />
                    <text
                      x={x}
                      y={partBGeometry.height - 10}
                      textAnchor="middle"
                      fontSize={9.5}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink-muted)"
                    >
                      {formatInt(tick, lang)}
                    </text>
                  </g>
                );
              })}

              {/* Budget Limit Line */}
              <line
                x1={partBGeometry.xScale(allNightsK)}
                x2={partBGeometry.xScale(allNightsK)}
                y1={partBGeometry.margin.top - 8}
                y2={partBGeometry.height - partBGeometry.margin.bottom}
                stroke="var(--ink-primary)"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <text
                x={partBGeometry.xScale(allNightsK)}
                y={12}
                textAnchor="middle"
                fontSize={9.5}
                fontFamily="var(--font-mono)"
                fontWeight={600}
                fill="var(--ink-primary)"
              >
                k={formatInt(allNightsK, lang)}
              </text>

              {STRATEGY_KEYS.map((sk, idx) => {
                const st = allNights[sk];
                const cy =
                  partBGeometry.margin.top +
                  idx * partBGeometry.rowHeight +
                  partBGeometry.rowHeight / 2;
                const barH = 22;
                const yTop = cy - barH / 2;
                const x0 = partBGeometry.xScale(0);
                const xOnsets = partBGeometry.xScale(st.onsets);
                const xCont = partBGeometry.xScale(st.onsets + st.continuations);
                const xEnd = partBGeometry.xScale(st.selections);

                const labelText =
                  sk === 'V1_B'
                    ? `${l2Short} (${lang === 'id' ? 'semua malam' : 'all nights'})`
                    : sk === 'V2_only'
                      ? getModelLabel('V2_only', lang, 'short')
                      : getModelLabel('hybrid', lang, 'short');

                return (
                  <g key={sk}>
                    <text
                      x={partBGeometry.margin.left - 12}
                      y={cy + 3.5}
                      textAnchor="end"
                      fontSize={11}
                      fontWeight={600}
                      fill="var(--ink-primary)"
                    >
                      {labelText}
                    </text>

                    {/* Full Selections Capsule Track (FP remainder) */}
                    <rect
                      x={x0}
                      y={yTop}
                      width={Math.max(0, xEnd - x0)}
                      height={barH}
                      rx={8}
                      fill="var(--bg-subtle)"
                      stroke="var(--border-hairline)"
                      strokeWidth={1}
                    />

                    {/* Onsets Capsule */}
                    {st.onsets > 0 && (
                      <rect
                        x={x0}
                        y={yTop}
                        width={Math.max(0, xOnsets - x0)}
                        height={barH}
                        rx={st.continuations > 0 ? 4 : 8}
                        fill={`url(#st-onset-${uid})`}
                      >
                        <title>
                          {`${labelText} · ${lang === 'id' ? 'Awal episode' : 'Onsets'}: ${st.onsets}`}
                        </title>
                      </rect>
                    )}

                    {/* Continuations Capsule */}
                    {st.continuations > 0 && (
                      <rect
                        x={xOnsets}
                        y={yTop}
                        width={Math.max(0, xCont - xOnsets)}
                        height={barH}
                        rx={6}
                        fill={`url(#st-cont-${uid})`}
                      >
                        <title>
                          {`${labelText} · ${lang === 'id' ? 'Lanjutan' : 'Continuations'}: ${st.continuations}`}
                        </title>
                      </rect>
                    )}

                    {st.onsets > 0 && xOnsets - x0 > 18 && (
                      <text
                        x={(x0 + xOnsets) / 2}
                        y={cy + 3.5}
                        textAnchor="middle"
                        fontSize={10}
                        fontFamily="var(--font-mono)"
                        fontWeight={600}
                        fill="#FFFFFF"
                      >
                        {formatInt(st.onsets, lang)}
                      </text>
                    )}
                    {st.continuations > 0 && xCont - xOnsets > 18 && (
                      <text
                        x={(xOnsets + xCont) / 2}
                        y={cy + 3.5}
                        textAnchor="middle"
                        fontSize={10}
                        fontFamily="var(--font-mono)"
                        fontWeight={600}
                        fill="#FFFFFF"
                      >
                        {formatInt(st.continuations, lang)}
                      </text>
                    )}

                    <text
                      x={xEnd + 12}
                      y={cy - 1}
                      textAnchor="start"
                      fontSize={10.5}
                      fontFamily="var(--font-mono)"
                      fontWeight={600}
                      fill="var(--ink-primary)"
                    >
                      {formatInt(st.tp, lang)}/{formatInt(st.selections, lang)} TP
                    </text>
                    <text
                      x={xEnd + 12}
                      y={cy + 12}
                      textAnchor="start"
                      fontSize={9.5}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink-muted)"
                    >
                      {formatPercent(st.precision, lang, 1)} P · {formatInt(st.onsets, lang)}+
                      {formatInt(st.continuations, lang)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div
            className="flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-[11px]"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--ink-secondary)',
            }}
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'id'
                ? `Keputusan riset: pertahankan ${l2Short} dan ${ridgeShort} berdampingan. Keduanya memiliki keunggulan terpisah tergantung apakah sasaran berfokus pada awal episode saja atau total malam gerah.`
                : `Research decision: retain ${l2Short} and ${ridgeShort} side by side. Each answers a distinct operational question depending on whether onset-only capture or total hot-night capture matters more.`}
            </span>
          </div>
        </section>
      </div>
    </ChartCard>
  );
}
