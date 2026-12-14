import { useId, useMemo, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { formatDate, formatInt, formatNumber, formatPercent } from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type { Lang, NightRecord, ScopeId, ScopePayload, Theme } from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface PairedDivergenceScatterProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  lang: Lang;
  theme: Theme;
  onSelectDate: (date: string) => void;
}

type QuadrantId = 'both' | 'ridge_only' | 'l2_only' | 'calm';

interface QuadrantMeta {
  id: QuadrantId;
  label: string;
  rule: string;
  accentColor: string;
  total: number;
  onsets: number;
  falseAlarms: number;
}

function classifyQuadrant(
  v1b: number,
  v2: number,
  cutoffX: number,
  cutoffY: number,
): QuadrantId {
  const sigX = v1b >= cutoffX;
  const sigY = v2 >= cutoffY;
  if (sigX && sigY) return 'both';
  if (!sigX && sigY) return 'ridge_only';
  if (sigX && !sigY) return 'l2_only';
  return 'calm';
}

export function PairedDivergenceScatter({
  scope,
  scopeData,
  lang,
  theme,
  onSelectDate,
}: PairedDivergenceScatterProps) {
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [activeQuadrant, setActiveQuadrant] = useState<QuadrantId | 'all'>('all');
  const shouldReduceMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');

  const l2Short = getModelLabel('V1_B', lang, 'short');
  const l2Full = getModelLabel('V1_B', lang, 'full');
  const ridgeShort = getModelLabel('V2', lang, 'short');
  const ridgeFull = getModelLabel('V2', lang, 'full');

  const cutoffX = scopeData.summary.daily.V1_B.cutoff;
  const cutoffY = scopeData.summary.daily.V2.cutoff;

  const verifiedNights = useMemo(
    () =>
      scopeData.nights.filter(
        (n): n is NightRecord & { V1_B: number; V2: number } =>
          n.verified && n.V1_B !== null && n.V2 !== null,
      ),
    [scopeData.nights],
  );

  const highlightDates = useMemo(() => {
    if (scope === 'strict') {
      return new Set(['2026-02-21']);
    }
    return new Set(['2026-10-01', '2026-05-15']);
  }, [scope]);

  // Render non-onsets first, then actual onsets, and highlighted case studies on top
  const orderedNights = useMemo(
    () =>
      [...verifiedNights].sort((a, b) => {
        const oa = a.onset === 1 ? 1 : 0;
        const ob = b.onset === 1 ? 1 : 0;
        if (oa !== ob) return oa - ob;
        const ha = highlightDates.has(a.date) ? 1 : 0;
        const hb = highlightDates.has(b.date) ? 1 : 0;
        if (ha !== hb) return ha - hb;
        return a.date.localeCompare(b.date);
      }),
    [verifiedNights, highlightDates],
  );

  const quadrantStats = useMemo<QuadrantMeta[]>(() => {
    const counts: Record<QuadrantId, { total: number; onsets: number; falseAlarms: number }> = {
      both: { total: 0, onsets: 0, falseAlarms: 0 },
      ridge_only: { total: 0, onsets: 0, falseAlarms: 0 },
      l2_only: { total: 0, onsets: 0, falseAlarms: 0 },
      calm: { total: 0, onsets: 0, falseAlarms: 0 },
    };

    for (const n of verifiedNights) {
      const q = classifyQuadrant(n.V1_B, n.V2, cutoffX, cutoffY);
      counts[q].total += 1;
      if (n.onset === 1) {
        counts[q].onsets += 1;
      } else if (q !== 'calm') {
        counts[q].falseAlarms += 1;
      }
    }

    const cutXText = formatNumber(cutoffX, lang, 3);
    const cutYText = formatNumber(cutoffY, lang, 3);

    return [
      {
        id: 'both',
        label: lang === 'id' ? 'Sepakat Sinyal' : 'Both Signal',
        rule: `${l2Short} ≥ ${cutXText} · ${ridgeShort} ≥ ${cutYText}`,
        accentColor: 'var(--color-onset)',
        ...counts.both,
      },
      {
        id: 'ridge_only',
        label: lang === 'id' ? `Hanya ${ridgeShort}` : `${ridgeShort} Only`,
        rule: `${l2Short} < ${cutXText} · ${ridgeShort} ≥ ${cutYText}`,
        accentColor: getModelColor('V2'),
        ...counts.ridge_only,
      },
      {
        id: 'l2_only',
        label: lang === 'id' ? `Hanya ${l2Short}` : `${l2Short} Only`,
        rule: `${l2Short} ≥ ${cutXText} · ${ridgeShort} < ${cutYText}`,
        accentColor: getModelColor('V1_B'),
        ...counts.l2_only,
      },
      {
        id: 'calm',
        label: lang === 'id' ? 'Sepakat Tenang' : 'Both Calm',
        rule: `${l2Short} < ${cutXText} · ${ridgeShort} < ${cutYText}`,
        accentColor: 'var(--ink-muted)',
        ...counts.calm,
      },
    ];
  }, [verifiedNights, cutoffX, cutoffY, lang, l2Short, ridgeShort]);

  const geometry = useMemo(() => {
    const plotSize = 420;
    const margin = { top: 28, right: 28, bottom: 52, left: 58 };
    const width = plotSize + margin.left + margin.right;
    const height = plotSize + margin.top + margin.bottom;

    let maxProb = 0;
    for (const n of verifiedNights) {
      if (n.V1_B > maxProb) maxProb = n.V1_B;
      if (n.V2 > maxProb) maxProb = n.V2;
    }
    const rawMax = Math.max(maxProb + 0.04, cutoffX + 0.08, cutoffY + 0.08, 0.45);
    const axisMax = Math.min(1, Math.ceil(rawMax * 10) / 10);

    // Identical [0, axisMax] domain on equal square side length => exact 45-degree y = x line
    const xScale = scaleLinear()
      .domain([0, axisMax])
      .range([margin.left, margin.left + plotSize]);
    const yScale = scaleLinear()
      .domain([0, axisMax])
      .range([margin.top + plotSize, margin.top]);

    const ticks = xScale.ticks(5);
    const cutXPos = xScale(cutoffX);
    const cutYPos = yScale(cutoffY);

    return {
      width,
      height,
      plotSize,
      margin,
      axisMax,
      xScale,
      yScale,
      ticks,
      cutXPos,
      cutYPos,
    };
  }, [verifiedNights, cutoffX, cutoffY]);

  const hoveredNight = useMemo(
    () => (hoveredDate ? verifiedNights.find((n) => n.date === hoveredDate) ?? null : null),
    [hoveredDate, verifiedNights],
  );

  const quadrantById = useMemo(() => {
    const map = new Map<QuadrantId, QuadrantMeta>();
    for (const q of quadrantStats) {
      map.set(q.id, q);
    }
    return map;
  }, [quadrantStats]);

  const title =
    lang === 'id'
      ? `Kuadran Divergensi Skor Harian: ${l2Short} vs ${ridgeShort}`
      : `Daily Score Divergence Quadrants: ${l2Short} vs ${ridgeShort}`;

  const subtitle =
    lang === 'id'
      ? `Seluruh ${formatInt(verifiedNights.length, lang)} malam terverifikasi (${formatInt(scopeData.summary.onsets, lang)} awal episode). Garis putus-putus menandai ambang sinyal harian P90 validasi maju; garis diagonal adalah y = x.`
      : `All ${formatInt(verifiedNights.length, lang)} verified post-ordinary nights (${formatInt(scopeData.summary.onsets, lang)} episode onsets). Dashed cutoffs mark forward-validation P90 daily signal thresholds; diagonal is y = x.`;

  const onsetColor = getModelColor('V2', theme);
  const l2ColorHex = getModelColor('V1_B', theme);

  return (
    <ChartCard
      figureNumber="01"
      title={title}
      subtitle={subtitle}
      scope={scope}
      lang={lang}
      sourceNote={`${COPY[lang].brand.stationLabel} · ${scopeData.summary.start} – ${scopeData.summary.end}`}
      footerNote={
        <span>
          {lang === 'id'
            ? 'Klik titik atau tekan Enter untuk membuka inspeksi per jam.'
            : 'Click any point or press Enter to open hourly Night Inspector.'}
        </span>
      }
      headerAction={
        activeQuadrant !== 'all' ? (
          <button
            type="button"
            onClick={() => setActiveQuadrant('all')}
            className="optical-glass-pill px-3 py-1 text-xs font-medium transition-opacity hover:opacity-85"
            style={{ color: 'var(--ink-primary)' }}
          >
            {lang === 'id' ? 'Tampilkan semua kuadran' : 'Show all quadrants'}
          </button>
        ) : undefined
      }
      accessibleTable={{
        caption: title,
        columns: [
          { key: 'date', label: lang === 'id' ? 'Tanggal' : 'Date' },
          { key: 'outcome', label: lang === 'id' ? 'Hasil' : 'Outcome' },
          { key: 'target', label: lang === 'id' ? 'THI Malam / P90' : 'Night THI / P90', align: 'right' },
          { key: 'l2', label: l2Short, align: 'right' },
          { key: 'ridge', label: ridgeShort, align: 'right' },
          { key: 'quadrant', label: lang === 'id' ? 'Kuadran' : 'Quadrant' },
        ],
        rows: [...verifiedNights]
          .sort((a, b) => b.V2 - a.V2)
          .map((n) => {
            const q = classifyQuadrant(n.V1_B, n.V2, cutoffX, cutoffY);
            const qLabel = quadrantById.get(q)?.label ?? q;
            return {
              id: n.date,
              cells: {
                date: formatDate(n.date, lang, 'long'),
                outcome:
                  n.onset === 1
                    ? lang === 'id'
                      ? 'Awal episode'
                      : 'Onset'
                    : lang === 'id'
                      ? 'Biasa'
                      : 'Ordinary',
                target: `${formatNumber(n.target, lang, 2)} / ${formatNumber(n.threshold, lang, 2)}`,
                l2: formatNumber(n.V1_B, lang, 3),
                ridge: formatNumber(n.V2, lang, 3),
                quadrant: qLabel,
              },
            };
          }),
      }}
    >
      {/* Legend & Live Inspection Readout */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-3 w-3 rounded-full border"
              style={{
                backgroundColor: 'var(--color-onset)',
                borderColor: 'var(--bg-surface)',
                boxShadow: '0 0 10px var(--color-onset)',
              }}
            />
            <span className="font-medium">
              {lang === 'id' ? 'Awal episode aktual' : 'Actual episode onset'} (
              {formatInt(scopeData.summary.onsets, lang)})
            </span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full border"
              style={{
                backgroundColor: 'var(--color-muted-data-bg)',
                borderColor: 'var(--color-muted-data)',
              }}
            />
            <span style={{ color: 'var(--ink-secondary)' }}>
              {lang === 'id' ? 'Malam biasa terverifikasi' : 'Verified ordinary night'} (
              {formatInt(verifiedNights.length - scopeData.summary.onsets, lang)})
            </span>
          </span>
        </div>

        <div
          className="tabular-nums text-[11px]"
          style={{ color: 'var(--ink-muted)' }}
          aria-live="polite"
        >
          {hoveredNight ? (
            <span className="font-medium" style={{ color: 'var(--ink-primary)' }}>
              {formatDate(hoveredNight.date, lang, 'long')} · {l2Short}{' '}
              {formatNumber(hoveredNight.V1_B, lang, 3)} · {ridgeShort}{' '}
              {formatNumber(hoveredNight.V2, lang, 3)} · THI{' '}
              {formatNumber(hoveredNight.target, lang, 2)} /{' '}
              {formatNumber(hoveredNight.threshold, lang, 2)}
            </span>
          ) : (
            <span>
              {lang === 'id'
                ? 'Sorot atau tab ke titik malam untuk detail'
                : 'Hover or tab to any night point for details'}
            </span>
          )}
        </div>
      </div>

      {/* Main Responsive Scatter Layout */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_250px] lg:items-start">
        <div className="relative mx-auto w-full max-w-[560px]">
          <svg
            viewBox={`0 0 ${geometry.width} ${geometry.height}`}
            className="block h-auto w-full overflow-visible"
            role="img"
            aria-label={title}
          >
            <defs>
              <clipPath id={`stage-clip-${uid}`}>
                <rect
                  x={geometry.margin.left}
                  y={geometry.margin.top}
                  width={geometry.plotSize}
                  height={geometry.plotSize}
                  rx={16}
                />
              </clipPath>

              <radialGradient id={`wash-both-${uid}`} cx="85%" cy="15%" r="70%">
                <stop offset="0%" stopColor="var(--color-onset)" stopOpacity="0.16" />
                <stop offset="100%" stopColor="var(--color-onset)" stopOpacity="0.01" />
              </radialGradient>

              <radialGradient id={`wash-ridge-${uid}`} cx="18%" cy="18%" r="75%">
                <stop offset="0%" stopColor={onsetColor} stopOpacity="0.14" />
                <stop offset="100%" stopColor={onsetColor} stopOpacity="0.01" />
              </radialGradient>

              <radialGradient id={`wash-l2-${uid}`} cx="82%" cy="82%" r="75%">
                <stop offset="0%" stopColor={l2ColorHex} stopOpacity="0.14" />
                <stop offset="100%" stopColor={l2ColorHex} stopOpacity="0.01" />
              </radialGradient>

              <radialGradient id={`orb-halo-${uid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="var(--color-onset)" stopOpacity="0.45" />
                <stop offset="55%" stopColor="var(--color-onset)" stopOpacity="0.18" />
                <stop offset="100%" stopColor="var(--color-onset)" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Translucent Optical Glass Plot Stage */}
            <rect
              x={geometry.margin.left}
              y={geometry.margin.top}
              width={geometry.plotSize}
              height={geometry.plotSize}
              rx={16}
              fill={theme === 'dark' ? 'rgba(6, 10, 20, 0.56)' : 'rgba(255, 253, 249, 0.58)'}
              stroke="var(--border-hairline)"
              strokeWidth={1}
              pointerEvents="none"
            />

            {/* Clipped Radial Quadrant Washes & Gridlines */}
            <g clipPath={`url(#stage-clip-${uid})`} pointerEvents="none">
              <rect
                x={geometry.cutXPos}
                y={geometry.margin.top}
                width={geometry.margin.left + geometry.plotSize - geometry.cutXPos}
                height={geometry.cutYPos - geometry.margin.top}
                fill={`url(#wash-both-${uid})`}
              />
              <rect
                x={geometry.margin.left}
                y={geometry.margin.top}
                width={geometry.cutXPos - geometry.margin.left}
                height={geometry.cutYPos - geometry.margin.top}
                fill={`url(#wash-ridge-${uid})`}
              />
              <rect
                x={geometry.cutXPos}
                y={geometry.cutYPos}
                width={geometry.margin.left + geometry.plotSize - geometry.cutXPos}
                height={geometry.margin.top + geometry.plotSize - geometry.cutYPos}
                fill={`url(#wash-l2-${uid})`}
              />

              {geometry.ticks.map((tick) => {
                const x = geometry.xScale(tick);
                const y = geometry.yScale(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={x}
                      x2={x}
                      y1={geometry.margin.top}
                      y2={geometry.margin.top + geometry.plotSize}
                      stroke="var(--border-hairline)"
                      strokeWidth={0.85}
                      opacity={0.75}
                    />
                    <line
                      x1={geometry.margin.left}
                      x2={geometry.margin.left + geometry.plotSize}
                      y1={y}
                      y2={y}
                      stroke="var(--border-hairline)"
                      strokeWidth={0.85}
                      opacity={0.75}
                    />
                  </g>
                );
              })}

              {/* Diagonal y = x Reference Line */}
              <line
                x1={geometry.xScale(0)}
                y1={geometry.yScale(0)}
                x2={geometry.xScale(geometry.axisMax)}
                y2={geometry.yScale(geometry.axisMax)}
                stroke="var(--ink-muted)"
                strokeWidth={1}
                strokeDasharray="3 4"
                opacity={0.55}
              />

              {/* Vertical Cutoff Line: Logistik L2 */}
              <line
                x1={geometry.cutXPos}
                x2={geometry.cutXPos}
                y1={geometry.margin.top}
                y2={geometry.margin.top + geometry.plotSize}
                stroke="var(--color-model-l2)"
                strokeWidth={1.25}
                strokeDasharray="5 4"
                opacity={0.85}
              />

              {/* Horizontal Cutoff Line: Ridge THI */}
              <line
                x1={geometry.margin.left}
                x2={geometry.margin.left + geometry.plotSize}
                y1={geometry.cutYPos}
                y2={geometry.cutYPos}
                stroke="var(--color-model-ridge)"
                strokeWidth={1.25}
                strokeDasharray="5 4"
                opacity={0.85}
              />
            </g>

            {/* Axis Tick Labels */}
            {geometry.ticks.map((tick) => {
              const x = geometry.xScale(tick);
              const y = geometry.yScale(tick);
              return (
                <g key={`lbl-${tick}`} pointerEvents="none">
                  <text
                    x={x}
                    y={geometry.margin.top + geometry.plotSize + 17}
                    textAnchor="middle"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-muted)"
                  >
                    {formatNumber(tick, lang, 1)}
                  </text>
                  <text
                    x={geometry.margin.left - 9}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-muted)"
                  >
                    {formatNumber(tick, lang, 1)}
                  </text>
                </g>
              );
            })}

            {/* Cutoff & Diagonal Text Annotations */}
            <g pointerEvents="none">
              <text
                x={geometry.xScale(geometry.axisMax * 0.72) + 8}
                y={geometry.yScale(geometry.axisMax * 0.72) + 12}
                textAnchor="start"
                fontSize={9.5}
                fontFamily="var(--font-mono)"
                fill="var(--ink-muted)"
                stroke={theme === 'dark' ? '#070C17' : '#FDFBF7'}
                strokeWidth={3.5}
                paintOrder="stroke"
              >
                y = x
              </text>
              <text
                x={geometry.cutXPos + 6}
                y={geometry.margin.top + geometry.plotSize - 10}
                textAnchor="start"
                fontSize={9.5}
                fontFamily="var(--font-mono)"
                fill="var(--color-model-l2)"
                fontWeight={600}
              >
                {formatNumber(cutoffX, lang, 3)}
              </text>
              <text
                x={geometry.margin.left + 10}
                y={geometry.cutYPos - 6}
                textAnchor="start"
                fontSize={9.5}
                fontFamily="var(--font-mono)"
                fill="var(--color-model-ridge)"
                fontWeight={600}
              >
                {formatNumber(cutoffY, lang, 3)}
              </text>

              {/* Quadrant Corner Labels */}
              <text
                x={geometry.margin.left + geometry.plotSize - 12}
                y={geometry.margin.top + 18}
                textAnchor="end"
                fontSize={10}
                fontWeight={600}
                fill="var(--color-onset)"
              >
                {quadrantById.get('both')?.label}
              </text>
              <text
                x={geometry.margin.left + 12}
                y={geometry.margin.top + 18}
                textAnchor="start"
                fontSize={10}
                fontWeight={600}
                fill="var(--color-model-ridge)"
              >
                {quadrantById.get('ridge_only')?.label}
              </text>
              <text
                x={geometry.margin.left + geometry.plotSize - 12}
                y={geometry.margin.top + geometry.plotSize - 10}
                textAnchor="end"
                fontSize={10}
                fontWeight={600}
                fill="var(--color-model-l2)"
              >
                {quadrantById.get('l2_only')?.label}
              </text>
              <text
                x={geometry.cutXPos - 8}
                y={geometry.margin.top + geometry.plotSize - 10}
                textAnchor="end"
                fontSize={10}
                fontWeight={600}
                fill="var(--ink-secondary)"
                stroke={theme === 'dark' ? '#070C17' : '#FDFBF7'}
                strokeWidth={3.5}
                paintOrder="stroke"
              >
                {quadrantById.get('calm')?.label}
              </text>
            </g>

            {/* Interactive Night Orbs & Rings */}
            {orderedNights.map((n) => {
              const cx = geometry.xScale(n.V1_B);
              const cy = geometry.yScale(n.V2);
              const isOnset = n.onset === 1;
              const isHovered = hoveredDate === n.date;
              const isCase = highlightDates.has(n.date);
              const q = classifyQuadrant(n.V1_B, n.V2, cutoffX, cutoffY);
              const dimmed = activeQuadrant !== 'all' && activeQuadrant !== q && !isHovered;

              const ariaText = `${formatDate(n.date, lang, 'long')}: ${
                isOnset
                  ? lang === 'id'
                    ? 'Awal episode aktual'
                    : 'Actual onset'
                  : lang === 'id'
                    ? 'Malam biasa'
                    : 'Ordinary night'
              }, ${l2Short} ${formatNumber(n.V1_B, lang, 3)}, ${ridgeShort} ${formatNumber(n.V2, lang, 3)}, THI ${formatNumber(n.target, lang, 2)} (${lang === 'id' ? 'ambang' : 'cutoff'} ${formatNumber(n.threshold, lang, 2)})`;

              return (
                <g
                  key={n.date}
                  role="button"
                  tabIndex={0}
                  aria-label={ariaText}
                  className="cursor-pointer focus:outline-none"
                  style={{ opacity: dimmed ? 0.14 : 1, scrollMarginTop: '96px' }}
                  onClick={() => onSelectDate(n.date)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectDate(n.date);
                    }
                  }}
                  onMouseEnter={() => setHoveredDate(n.date)}
                  onMouseLeave={() => setHoveredDate(null)}
                  onFocus={() => setHoveredDate(n.date)}
                  onBlur={() => setHoveredDate(null)}
                >
                  {/* Generous invisible hit circle for crisp touch & click */}
                  <circle cx={cx} cy={cy} r={isCase ? 8 : 6} fill="transparent" />

                  {/* Luminous Onset Orb Halo */}
                  {isOnset && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 13 : 9.5}
                      fill={`url(#orb-halo-${uid})`}
                      pointerEvents="none"
                    />
                  )}

                  {/* Case Study Outer Ring */}
                  {isCase && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={9.5}
                      fill="none"
                      stroke="var(--ink-primary)"
                      strokeWidth={1.15}
                      strokeDasharray="2.5 2.5"
                      pointerEvents="none"
                    />
                  )}

                  {/* Hover Expansion Spring Ring */}
                  {isHovered && (
                    <motion.circle
                      cx={cx}
                      cy={cy}
                      initial={shouldReduceMotion ? false : { r: 6, opacity: 0.9 }}
                      animate={{ r: 12, opacity: 0.75 }}
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 24 }
                      }
                      fill="none"
                      stroke="var(--ink-primary)"
                      strokeWidth={1.5}
                      pointerEvents="none"
                    />
                  )}

                  {/* Core Dot / Ring */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isHovered ? 6.5 : isOnset ? 5.1 : 3.7}
                    fill={isOnset ? 'var(--color-onset)' : 'var(--bg-surface)'}
                    fillOpacity={isOnset ? 0.96 : 0.24}
                    stroke={
                      isHovered
                        ? 'var(--ink-primary)'
                        : isOnset
                          ? 'var(--bg-surface)'
                          : 'var(--color-muted-data)'
                    }
                    strokeWidth={isHovered ? 1.8 : isOnset ? 1.5 : 1.25}
                    pointerEvents="none"
                  />

                </g>
              );
            })}

            {/* Haloed Non-Overlapping Case Study Callouts (pointer-events-none overlay) */}
            <g pointerEvents="none" aria-hidden="true">
              {orderedNights
                .filter((n) => highlightDates.has(n.date))
                .map((n) => {
                  const cx = geometry.xScale(n.V1_B);
                  const cy = geometry.yScale(n.V2);
                  const isRightEdge = cx > geometry.margin.left + geometry.plotSize * 0.68;
                  const q = classifyQuadrant(n.V1_B, n.V2, cutoffX, cutoffY);
                  const dimmed =
                    activeQuadrant !== 'all' && activeQuadrant !== q && hoveredDate !== n.date;
                  return (
                    <text
                      key={`case-label-${n.date}`}
                      x={cx + (isRightEdge ? -11 : 11)}
                      y={n.date === '2026-05-15' ? cy + 12 : cy - 8}
                      textAnchor={isRightEdge ? 'end' : 'start'}
                      fontSize={9.5}
                      fontFamily="var(--font-mono)"
                      fontWeight={600}
                      fill="var(--ink-primary)"
                      stroke={theme === 'dark' ? '#070C17' : '#FDFBF7'}
                      strokeWidth={3.5}
                      paintOrder="stroke"
                      opacity={dimmed ? 0.14 : 1}
                    >
                      {formatDate(n.date, lang, 'short')}
                    </text>
                  );
                })}
            </g>

            {/* Axis Titles */}
            <g pointerEvents="none">
              <text
                x={geometry.margin.left + geometry.plotSize / 2}
                y={geometry.height - 8}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill="var(--color-model-l2)"
              >
                {l2Full} ({lang === 'id' ? 'peluang 16.00' : '16:00 probability'})
              </text>
              <text
                x={16}
                y={geometry.margin.top + geometry.plotSize / 2}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill="var(--color-model-ridge)"
                transform={`rotate(-90 16 ${geometry.margin.top + geometry.plotSize / 2})`}
              >
                {ridgeFull} ({lang === 'id' ? 'peluang 16.00' : '16:00 probability'})
              </text>
            </g>
          </svg>
        </div>

        {/* Sleek Borderless-Style Side Detail Column */}
        <div className="space-y-4">
          <div className="space-y-2.5">
            <div
              className="text-[11px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--ink-muted)' }}
            >
              {lang === 'id' ? 'Detail Titik Terpilih' : 'Hovered Night Detail'}
            </div>

            {hoveredNight ? (
              <div className="space-y-2.5 text-xs">
                <div>
                  <div className="font-editorial text-base font-semibold">
                    {formatDate(hoveredNight.date, lang, 'withWeekday')}
                  </div>
                  <span
                    className="mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                    style={
                      hoveredNight.onset === 1
                        ? {
                            backgroundColor: 'var(--color-onset-bg)',
                            color: 'var(--color-onset)',
                          }
                        : {
                            backgroundColor: 'var(--color-verified-ok-bg)',
                            color: 'var(--color-verified-ok)',
                          }
                    }
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor:
                          hoveredNight.onset === 1
                            ? 'var(--color-onset)'
                            : 'var(--color-verified-ok)',
                      }}
                    />
                    {hoveredNight.onset === 1
                      ? COPY[lang].inspector.statuses.onset
                      : COPY[lang].inspector.statuses.verifiedOrdinary}
                  </span>
                </div>

                <div className="specular-divider" />

                <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
                  <div>
                    <dt className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                      {lang === 'id' ? 'THI Malam' : 'Night THI'}
                    </dt>
                    <dd className="tabular-nums font-semibold">
                      {formatNumber(hoveredNight.target, lang, 3)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                      {lang === 'id' ? 'Ambang P90' : 'Monthly P90'}
                    </dt>
                    <dd className="tabular-nums font-semibold">
                      {formatNumber(hoveredNight.threshold, lang, 3)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px]" style={{ color: 'var(--color-model-l2)' }}>
                      {l2Short}
                    </dt>
                    <dd className="tabular-nums font-semibold">
                      {formatNumber(hoveredNight.V1_B, lang, 3)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px]" style={{ color: 'var(--color-model-ridge)' }}>
                      {ridgeShort}
                    </dt>
                    <dd className="tabular-nums font-semibold">
                      {formatNumber(hoveredNight.V2, lang, 3)}
                    </dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => onSelectDate(hoveredNight.date)}
                  className="optical-glass-pill inline-flex w-full items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-85"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <span>{lang === 'id' ? 'Buka Night Inspector' : 'Open Night Inspector'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                <p className="leading-relaxed">
                  {lang === 'id'
                    ? 'Pilih atau sorot satu titik pada diagram untuk memeriksa THI malam, skor probabilitas, dan selisih ambang.'
                    : 'Hover or focus a point on the scatter plot to examine nighttime THI, probabilities, and cutoffs.'}
                </p>
                {scope === 'sensitivity' ? (
                  <div className="flex flex-wrap gap-1.5">
                    {(['2026-10-01', '2026-05-15'] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => onSelectDate(d)}
                        className="optical-glass-pill px-2.5 py-1 text-[11px] font-medium transition-opacity hover:opacity-85"
                        style={{ color: 'var(--ink-primary)' }}
                      >
                        {formatDate(d, lang, 'short')}
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectDate('2026-02-21')}
                    className="optical-glass-pill px-2.5 py-1 text-[11px] font-medium transition-opacity hover:opacity-85"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    {formatDate('2026-02-21', lang, 'long')}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="specular-divider" />

          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            {scope === 'strict'
              ? lang === 'id'
                ? 'Pada Uji Utama Ketat (60 malam), seluruh titik berada di bawah ambang sinyal harian P90 masing-masing, tetapi awal episode 21 Feb berada di atas garis y = x.'
                : 'In the Strict Primary Test (60 nights), all nights sit below both P90 daily signal cutoffs, though the sole Feb 21 onset ranks above y = x.'
              : lang === 'id'
                ? `${ridgeShort} memicu 32 sinyal (20 tepat, 12 alarm keliru) vs 22 sinyal pada ${l2Short} (14 tepat, 8 alarm keliru). Titik di atas y = x mendapat skor risiko lebih tinggi dari ${ridgeShort}.`
                : `${ridgeShort} fires 32 daily signals (20 hits, 12 false alarms) vs 22 for ${l2Short} (14 hits, 8 false alarms). Points above y = x receive higher risk scores from ${ridgeShort}.`}
          </p>
        </div>
      </div>

      {/* Borderless Hairline-Separated Typographic 4-Quadrant Summary Strip */}
      <div className="specular-divider mt-5 mb-3" />
      <div className="grid grid-cols-1 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
        {quadrantStats.map((q, idx) => {
          const isSelected = activeQuadrant === q.id;
          const hitRate = q.total > 0 ? q.onsets / q.total : null;
          return (
            <div key={q.id} className="relative flex">
              {idx > 0 && (
                <div
                  aria-hidden="true"
                  className="specular-divider-v hidden self-stretch lg:block"
                />
              )}
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveQuadrant((prev) => (prev === q.id ? 'all' : q.id))}
                className="flex-1 rounded-xl px-3 py-2 text-left transition-colors"
                style={{
                  backgroundColor: isSelected ? 'var(--bg-subtle)' : 'transparent',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: q.accentColor }}>
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: q.accentColor }}
                    />
                    {q.label}
                  </span>
                  <span className="tabular-nums text-xs font-semibold">
                    {formatInt(q.total, lang)} {lang === 'id' ? 'mlm' : 'n'}
                  </span>
                </div>
                <div className="tabular-nums mt-1 text-[10.5px]" style={{ color: 'var(--ink-muted)' }}>
                  {q.rule}
                </div>
                <div className="tabular-nums mt-1.5 flex items-center justify-between text-[11px]">
                  <span style={{ color: 'var(--color-onset)' }}>
                    {formatInt(q.onsets, lang)} {lang === 'id' ? 'awal episode' : 'onsets'}
                  </span>
                  <span style={{ color: 'var(--ink-secondary)' }}>
                    {hitRate !== null ? formatPercent(hitRate, lang, 1) : '—'}
                  </span>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </ChartCard>
  );
}
