import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { scaleLinear } from 'd3-scale';
import { area as d3Area, curveMonotoneX, line as d3Line } from 'd3-shape';
import { AlertCircle, Check, Copy, X } from 'lucide-react';
import { copyTextToClipboard } from '../../lib/clipboard';
import {
  formatDate,
  formatInt,
  formatNumber,
  formatSignedDelta,
  formatWibTime,
} from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type {
  BudgetKey,
  HourlySlot,
  Lang,
  NightRecord,
  ProbModelKey,
  ScopeId,
  SummaryData,
} from '../../types/research';
import { AccessibleDataToggle } from '../ui/AccessibleDataToggle';

export interface NightInspectorDrawerProps {
  night: NightRecord | null;
  hourlySlots: HourlySlot[];
  summary: SummaryData;
  scope: ScopeId;
  lang: Lang;
  isOpen: boolean;
  shareUrl: string;
  onClose: () => void;
}

const NIGHT_HOURS = [22, 23, 0, 1, 2, 3, 4, 5] as const;

const PROB_MODELS: readonly ProbModelKey[] = [
  'V2',
  'V1_B',
  'refit_B',
  'V2_raw',
  'V1_tree_B',
  'V1_A',
];

const BUDGET_KEYS: readonly BudgetKey[] = ['5', '10', '20'];

interface GridSlotPoint {
  index: number;
  hour: number;
  label: string;
  slot: HourlySlot | null;
}

function extractWibHour(slotTimestamp: string): number | null {
  const match = /\b(\d{2}):\d{2}/.exec(slotTimestamp);
  if (!match) {
    return null;
  }
  return Number(match[1]);
}

function getNightStatusBadge(night: NightRecord, lang: Lang) {
  const s = COPY[lang].inspector.statuses;
  if (!night.inputs) {
    return {
      label: s.missingInputs,
      bg: 'var(--color-muted-data-bg)',
      color: 'var(--ink-muted)',
    };
  }
  if (!night.risk) {
    return {
      label: s.afterHotNight,
      bg: 'var(--color-muted-data-bg)',
      color: 'var(--ink-secondary)',
    };
  }
  if (!night.verified) {
    return {
      label: s.unverifiedTarget,
      bg: 'var(--color-warning-bg)',
      color: 'var(--color-warning)',
    };
  }
  if (night.onset === 1) {
    return {
      label: s.onset,
      bg: 'var(--color-onset-bg)',
      color: 'var(--color-onset)',
    };
  }
  return {
    label: s.verifiedOrdinary,
    bg: 'var(--color-verified-ok-bg)',
    color: 'var(--color-verified-ok)',
  };
}

function getSignalValue(night: NightRecord, key: ProbModelKey): number | null {
  switch (key) {
    case 'V1_A':
      return night.signal_V1_A;
    case 'V1_B':
      return night.signal_V1_B;
    case 'V1_tree_B':
      return night.signal_V1_tree_B;
    case 'refit_B':
      return night.signal_refit_B;
    case 'V2_raw':
      return night.signal_V2_raw;
    case 'V2':
      return night.signal_V2;
  }
}

function getModelScoreValue(night: NightRecord, key: ProbModelKey): number | null {
  switch (key) {
    case 'V1_A':
      return night.V1_A;
    case 'V1_B':
      return night.V1_B;
    case 'V1_tree_B':
      return night.V1_tree_B;
    case 'refit_B':
      return night.refit_B;
    case 'V2_raw':
      return night.V2_raw;
    case 'V2':
      return night.V2;
  }
}

function getPickValue(
  night: NightRecord,
  key: ProbModelKey | 'persistence',
  budget: BudgetKey,
): number | null {
  const field = `pick_${key}_${budget}` as keyof NightRecord;
  const val = night[field];
  return typeof val === 'number' ? val : null;
}

export function NightInspectorDrawer({
  night,
  hourlySlots,
  summary,
  scope,
  lang,
  isOpen,
  shareUrl,
  onClose,
}: NightInspectorDrawerProps) {
  const t = COPY[lang].inspector;
  const scopeInfo = COPY[lang].scopeRibbon.scopes[scope];
  const titleId = useId();
  const areaGradId = useId().replace(/:/g, '');
  const lineGlowId = useId().replace(/:/g, '');
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const raf = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', handleKeyDown);
      const prev = previousFocusRef.current;
      if (prev && typeof prev.focus === 'function') {
        window.requestAnimationFrame(() => prev.focus());
      }
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    setCopied(false);
    setHoveredHour(null);
  }, [night?.date]);

  const gridPoints: GridSlotPoint[] = useMemo(() => {
    const byHour = new Map<number, HourlySlot>();
    for (const slot of hourlySlots) {
      const hour = extractWibHour(slot.slot);
      if (hour !== null && !byHour.has(hour)) {
        byHour.set(hour, slot);
      }
    }
    return NIGHT_HOURS.map((hour, index) => ({
      index,
      hour,
      label: `${String(hour).padStart(2, '0')}.00`,
      slot: byHour.get(hour) ?? null,
    }));
  }, [hourlySlots]);

  const chartGeometry = useMemo(() => {
    const width = 408;
    const height = 186;
    const margin = { top: 24, right: 18, bottom: 28, left: 40 };
    const baselineY = height - margin.bottom;

    const observedHeats = gridPoints
      .map((p) => p.slot?.heat)
      .filter((v): v is number => typeof v === 'number');
    const threshold = night?.threshold ?? 25.8;
    const allValues = [...observedHeats, threshold];
    const minVal = Math.min(...allValues);
    const maxVal = Math.max(...allValues);
    const pad = Math.max(0.5, (maxVal - minVal) * 0.26);

    const xScale = scaleLinear().domain([0, 7]).range([margin.left, width - margin.right]);
    const yScale = scaleLinear()
      .domain([minVal - pad, maxVal + pad])
      .nice(4)
      .range([baselineY, margin.top]);

    const lineBuilder = d3Line<GridSlotPoint>()
      .defined((d) => d.slot !== null)
      .curve(curveMonotoneX)
      .x((d) => xScale(d.index))
      .y((d) => yScale(d.slot ? d.slot.heat : threshold));

    const areaBuilder = d3Area<GridSlotPoint>()
      .defined((d) => d.slot !== null)
      .curve(curveMonotoneX)
      .x((d) => xScale(d.index))
      .y0(baselineY)
      .y1((d) => yScale(d.slot ? d.slot.heat : threshold));

    const pathD = lineBuilder(gridPoints) ?? '';
    const areaD = areaBuilder(gridPoints) ?? '';
    const yTicks = yScale.ticks(4);
    const thresholdY = yScale(threshold);

    // Sample curve segments densely so P90 pill picks the cleanest uncluttered corner
    const curveSamples: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < gridPoints.length; i += 1) {
      const curr = gridPoints[i];
      if (!curr?.slot) continue;
      const x1 = xScale(curr.index);
      const y1 = yScale(curr.slot.heat);
      curveSamples.push({ x: x1, y: y1 });

      const next = gridPoints[i + 1];
      if (next?.slot) {
        const x2 = xScale(next.index);
        const y2 = yScale(next.slot.heat);
        for (let step = 1; step <= 8; step += 1) {
          const ratio = step / 9;
          curveSamples.push({
            x: x1 + (x2 - x1) * ratio,
            y: y1 + (y2 - y1) * ratio,
          });
        }
      }
    }

    const halfW = 38;
    const halfH = 8.5;
    const minAnchorY = margin.top + 9;
    const maxAnchorY = baselineY - 10;
    const rawCandidates = [
      { cx: width - margin.right - halfW, cy: thresholdY - 13, pref: 4 },
      { cx: width - margin.right - halfW, cy: thresholdY + 13, pref: 3 },
      { cx: margin.left + 4 + halfW, cy: thresholdY - 13, pref: 2 },
      { cx: margin.left + 4 + halfW, cy: thresholdY + 13, pref: 1 },
    ];

    let bestLabelX = width - margin.right - halfW;
    let bestLabelY = Math.max(minAnchorY, Math.min(maxAnchorY, thresholdY - 13));
    let bestScore = -Infinity;

    for (const cand of rawCandidates) {
      const cy = Math.max(minAnchorY, Math.min(maxAnchorY, cand.cy));
      const overlapsLine = Math.abs(cy - thresholdY) < 7;
      let minDist = Infinity;
      for (const pt of curveSamples) {
        const dx = Math.max(0, Math.abs(pt.x - cand.cx) - halfW);
        const dy = Math.max(0, Math.abs(pt.y - cy) - halfH);
        const d = Math.hypot(dx, dy);
        if (d < minDist) {
          minDist = d;
        }
      }
      const linePenalty = overlapsLine ? -100 : 0;
      const score = Math.min(minDist, 36) + linePenalty + cand.pref * 0.01;
      if (score > bestScore) {
        bestScore = score;
        bestLabelX = cand.cx;
        bestLabelY = cy;
      }
    }

    return {
      width,
      height,
      margin,
      baselineY,
      xScale,
      yScale,
      pathD,
      areaD,
      yTicks,
      thresholdY,
      labelX: bestLabelX,
      labelY: bestLabelY,
    };
  }, [gridPoints, night?.threshold]);

  const handleCopyLink = async () => {
    const ok = await copyTextToClipboard(shareUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      setCopied(false);
    }
  };

  const activeHoverPoint =
    hoveredHour !== null
      ? gridPoints.find((p) => p.hour === hoveredHour) ?? null
      : null;

  const statusBadge = night ? getNightStatusBadge(night, lang) : null;
  const priorMargin =
    night && night.previous !== null ? night.previous - night.prev_threshold : null;

  return (
    <AnimatePresence>
      {isOpen && night && (
        <div className="fixed inset-0 z-50 flex items-end justify-end md:items-stretch">
          {/* Ambient Scrim */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          {/* Detached Floating Frosted Glass Drawer */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={shouldReduceMotion ? false : { opacity: 0, x: 40, y: 12 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, x: 40, y: 12 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 340, damping: 32 }
            }
            className="optical-glass-sheet fixed inset-x-2 bottom-2 z-10 flex max-h-[86dvh] flex-col overflow-hidden rounded-[28px] md:inset-x-auto md:top-4 md:right-4 md:bottom-4 md:max-h-none md:w-[460px] md:max-w-[calc(100vw-2rem)]"
            style={{ color: 'var(--ink-primary)' }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4">
              <div className="min-w-0">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    {t.titlePrefix} · {scopeInfo.name}
                  </span>
                  {statusBadge && (
                    <span
                      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: statusBadge.bg,
                        color: statusBadge.color,
                      }}
                    >
                      {statusBadge.label}
                    </span>
                  )}
                </div>

                <h2 id={titleId} className="font-editorial text-xl font-semibold sm:text-2xl">
                  {formatDate(night.date, lang, 'withWeekday')}
                </h2>
                <p className="tabular-nums mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
                  {night.night_id}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {/* Liquid Copy Micro-Interaction */}
                <motion.button
                  type="button"
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                  onClick={handleCopyLink}
                  className="optical-glass-pill inline-flex h-8 items-center gap-1.5 px-3 text-xs font-medium transition-colors"
                  style={
                    copied
                      ? {
                          background: 'var(--color-verified-ok-bg)',
                          borderColor: 'var(--color-verified-ok)',
                          color: 'var(--color-verified-ok)',
                          boxShadow: '0 0 18px rgba(94, 234, 212, 0.22)',
                        }
                      : {
                          color: 'var(--ink-secondary)',
                        }
                  }
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {copied ? (
                      <motion.span
                        key="copied"
                        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.14 }}
                        className="inline-flex items-center gap-1.5 font-semibold"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.copiedLink}</span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="copy"
                        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.14 }}
                        className="inline-flex items-center gap-1.5"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">{t.copyLink}</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>

                <button
                  ref={closeButtonRef}
                  type="button"
                  aria-label={t.closeAria}
                  onClick={onClose}
                  className="optical-glass-pill inline-flex h-8 w-8 items-center justify-center transition-opacity hover:opacity-85"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="specular-divider" />

            {/* Scrollable Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* Boxless Typographic 16:00 WIB Decision Context */}
              <section aria-label={t.decisionContextHeading}>
                <h3
                  className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {t.decisionContextHeading}
                </h3>

                <div className="grid grid-cols-2 gap-y-4">
                  <div className="pr-4">
                    <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      {t.priorNightLabel}
                    </div>
                    <div className="tabular-nums mt-0.5 text-lg font-semibold">
                      {formatNumber(night.previous, lang, 2)}
                    </div>
                    <div
                      className="tabular-nums mt-0.5 text-[11px]"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {t.priorThresholdLabel}: {formatNumber(night.prev_threshold, lang, 2)}
                      {' · '}
                      {formatSignedDelta(priorMargin, lang, 2)}
                    </div>
                  </div>

                  <div
                    className="border-l pl-4"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      {t.afternoonObsLabel} ({formatWibTime(night.time_16)})
                    </div>
                    <div className="tabular-nums mt-0.5 text-lg font-semibold">
                      {night.afternoon_t !== null
                        ? `${formatNumber(night.afternoon_t, lang, 1)}°`
                        : '—'}
                      <span
                        className="mx-1.5 text-xs font-normal"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        /
                      </span>
                      {night.afternoon_td !== null
                        ? `${formatNumber(night.afternoon_td, lang, 1)}°`
                        : '—'}
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      T / Td (°C)
                    </div>
                  </div>
                </div>

                <div className="specular-divider my-3.5" />

                <div className="grid grid-cols-2">
                  <div className="pr-4">
                    <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      {t.nightTargetLabel}
                    </div>
                    <div
                      className="tabular-nums mt-0.5 text-lg font-semibold"
                      style={{
                        color:
                          night.hot === 1 ? 'var(--color-onset)' : 'var(--ink-primary)',
                      }}
                    >
                      {formatNumber(night.target, lang, 3)}
                    </div>
                    <div
                      className="tabular-nums mt-0.5 text-[11px]"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {t.nightThresholdLabel}: {formatNumber(night.threshold, lang, 3)}
                    </div>
                  </div>

                  <div
                    className="border-l pl-4"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      {t.completenessLabel}
                    </div>
                    <div className="tabular-nums mt-0.5 text-lg font-semibold">
                      {formatInt(night.n_hours, lang)}{' '}
                      <span className="text-xs font-normal" style={{ color: 'var(--ink-muted)' }}>
                        / 8
                      </span>
                    </div>
                    <div className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      {t.slotsUnit}
                    </div>
                  </div>
                </div>
              </section>

              <div className="specular-divider" />

              {/* Luminous Smooth Area-Gradient Thermal Wave (22:00-05:00 WIB) */}
              <section aria-label={t.curveHeading}>
                <div className="mb-2.5 flex items-start justify-between gap-2">
                  <div>
                    <h3
                      className="text-[11px] font-semibold uppercase tracking-[0.14em]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {t.curveHeading}
                    </h3>
                    <p className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                      {t.curveSubtitle}
                    </p>
                  </div>
                  {activeHoverPoint?.slot && (
                    <div
                      className="optical-glass-pill tabular-nums shrink-0 px-2.5 py-0.5 text-[11px]"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      {activeHoverPoint.label} · {formatNumber(activeHoverPoint.slot.heat, lang, 2)} (
                      {activeHoverPoint.slot.t_type})
                    </div>
                  )}
                </div>

                {night.n_hours < 8 && (
                  <div
                    className="mb-3 flex items-start gap-2 rounded-2xl px-3 py-2 text-[11px]"
                    style={{
                      backgroundColor: 'var(--color-warning-bg)',
                      color: 'var(--color-warning)',
                    }}
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.missingSlotsWarning}</span>
                  </div>
                )}

                {hourlySlots.length === 0 ? (
                  <p className="py-6 text-center text-xs" style={{ color: 'var(--ink-muted)' }}>
                    {t.noHourlyRows}
                  </p>
                ) : (
                  <svg
                    viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                    className="w-full overflow-visible"
                    role="img"
                    aria-label={`${t.curveHeading} — ${formatDate(night.date, lang, 'long')}`}
                  >
                    <defs>
                      <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-model-ridge)" stopOpacity={0.34} />
                        <stop offset="70%" stopColor="var(--color-model-ridge)" stopOpacity={0.08} />
                        <stop offset="100%" stopColor="var(--color-model-ridge)" stopOpacity={0.0} />
                      </linearGradient>
                      <filter id={lineGlowId} x="-10%" y="-20%" width="120%" height="140%">
                        <feDropShadow
                          dx="0"
                          dy="2"
                          stdDeviation="2.5"
                          floodColor="var(--color-model-ridge)"
                          floodOpacity="0.45"
                        />
                      </filter>
                    </defs>

                    {/* Subtle Y-axis gridlines & labels */}
                    {chartGeometry.yTicks.map((tick) => {
                      const y = chartGeometry.yScale(tick);
                      return (
                        <g key={tick}>
                          <line
                            x1={chartGeometry.margin.left}
                            x2={chartGeometry.width - chartGeometry.margin.right}
                            y1={y}
                            y2={y}
                            stroke="var(--border-hairline)"
                            strokeWidth={1}
                          />
                          <text
                            x={chartGeometry.margin.left - 8}
                            y={y + 3}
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

                    {/* Uninterpolated Luminous Area Fill */}
                    {chartGeometry.areaD && (
                      <path d={chartGeometry.areaD} fill={`url(#${areaGradId})`} />
                    )}

                    {/* Missing Slot Vertical Gap Guides */}
                    {gridPoints.map((pt) => {
                      if (pt.slot !== null) {
                        return null;
                      }
                      const x = chartGeometry.xScale(pt.index);
                      return (
                        <g key={`gap-${pt.hour}`}>
                          <line
                            x1={x}
                            x2={x}
                            y1={chartGeometry.margin.top}
                            y2={chartGeometry.baselineY}
                            stroke="var(--color-muted-data)"
                            strokeWidth={1}
                            strokeDasharray="2 3"
                            opacity={0.5}
                          />
                          <circle
                            cx={x}
                            cy={chartGeometry.baselineY - 6}
                            r={3}
                            fill="var(--bg-canvas)"
                            stroke="var(--color-muted-data)"
                            strokeWidth={1.25}
                          />
                        </g>
                      );
                    })}

                    {/* Monthly P90 Threshold Line + Collision-Free Haloed Label */}
                    <line
                      x1={chartGeometry.margin.left}
                      x2={chartGeometry.width - chartGeometry.margin.right}
                      y1={chartGeometry.thresholdY}
                      y2={chartGeometry.thresholdY}
                      stroke="var(--color-onset)"
                      strokeWidth={1.4}
                      strokeDasharray="4 4"
                      opacity={0.88}
                    />
                    <g
                      transform={`translate(${chartGeometry.labelX}, ${chartGeometry.labelY})`}
                    >
                      <rect
                        x={-38}
                        y={-8.5}
                        width={76}
                        height={17}
                        rx={8.5}
                        fill="var(--bg-canvas)"
                        fillOpacity={0.94}
                        stroke="var(--color-onset)"
                        strokeOpacity={0.5}
                        strokeWidth={0.85}
                      />
                      <text
                        x={0}
                        y={3}
                        textAnchor="middle"
                        fontSize={9.5}
                        fontWeight={600}
                        fontFamily="var(--font-mono)"
                        fill="var(--color-onset)"
                      >
                        P90 {formatNumber(night.threshold, lang, 2)}
                      </text>
                    </g>

                    {/* Smooth Thermal Wave Curve (with explicit .defined() gaps) */}
                    {chartGeometry.pathD && (
                      <path
                        d={chartGeometry.pathD}
                        fill="none"
                        stroke="var(--color-model-ridge)"
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        filter={`url(#${lineGlowId})`}
                      />
                    )}

                    {/* Glowing Node Rings & X-Axis Labels */}
                    {gridPoints.map((pt) => {
                      const x = chartGeometry.xScale(pt.index);
                      const y = pt.slot ? chartGeometry.yScale(pt.slot.heat) : null;
                      const aboveCutoff =
                        pt.slot !== null && pt.slot.heat > night.threshold;
                      const nodeColor = aboveCutoff
                        ? 'var(--color-onset)'
                        : 'var(--color-model-ridge)';
                      return (
                        <g key={pt.hour}>
                          <text
                            x={x}
                            y={chartGeometry.height - 8}
                            textAnchor="middle"
                            fontSize={9.5}
                            fontFamily="var(--font-mono)"
                            fill={pt.slot ? 'var(--ink-secondary)' : 'var(--ink-muted)'}
                          >
                            {String(pt.hour).padStart(2, '0')}
                          </text>
                          {pt.slot !== null && y !== null && (
                            <g
                              className="cursor-pointer"
                              onMouseEnter={() => setHoveredHour(pt.hour)}
                              onMouseLeave={() => setHoveredHour(null)}
                            >
                              <circle
                                cx={x}
                                cy={y}
                                r={hoveredHour === pt.hour ? 8.5 : 6.5}
                                fill={nodeColor}
                                fillOpacity={hoveredHour === pt.hour ? 0.28 : 0.16}
                              />
                              <circle
                                cx={x}
                                cy={y}
                                r={hoveredHour === pt.hour ? 4.5 : 3.4}
                                fill={nodeColor}
                                stroke="var(--bg-canvas)"
                                strokeWidth={1.5}
                              >
                                <title>
                                  {`${pt.label} · THI ${formatNumber(pt.slot.heat, lang, 2)} · T ${formatNumber(pt.slot.t, lang, 1)}°C · Td ${formatNumber(pt.slot.td, lang, 1)}°C (${pt.slot.t_type})`}
                                </title>
                              </circle>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                )}

                <AccessibleDataToggle
                  lang={lang}
                  caption={`${t.curveHeading} — ${night.date}`}
                  columns={[
                    { key: 'slot', label: t.hourSlotCol },
                    { key: 't', label: t.tempCol, align: 'right' },
                    { key: 'td', label: t.dewPointCol, align: 'right' },
                    { key: 'heat', label: t.thiCol, align: 'right' },
                    { key: 'type', label: t.reportTypeCol },
                  ]}
                  rows={gridPoints.map((pt) => ({
                    id: String(pt.hour),
                    cells: {
                      slot: pt.label,
                      t: pt.slot ? formatNumber(pt.slot.t, lang, 1) : '—',
                      td: pt.slot ? formatNumber(pt.slot.td, lang, 1) : '—',
                      heat: pt.slot ? formatNumber(pt.slot.heat, lang, 3) : '—',
                      type: pt.slot ? pt.slot.t_type : '—',
                    },
                  }))}
                />
              </section>

              <div className="specular-divider" />

              {/* Elastic Liquid-Fill Glass Probability Bars */}
              <section aria-label={t.modelsHeading}>
                <h3
                  className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {t.modelsHeading}
                </h3>
                <p className="mb-4 text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {t.probabilityScaleNote}
                </p>

                <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
                  {PROB_MODELS.map((key) => {
                    const score = getModelScoreValue(night, key);
                    const cutoff = summary.daily[key].cutoff;
                    const signal = getSignalValue(night, key);
                    const color = getModelColor(key);
                    const label = getModelLabel(key, lang, 'short');
                    const fullLabel = getModelLabel(key, lang, 'full');
                    const pct = score !== null ? Math.min(100, Math.max(0, score * 100)) : 0;

                    return (
                      <div key={key} className="py-3 first:pt-0">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{
                                backgroundColor: color,
                                boxShadow: `0 0 8px ${color}`,
                              }}
                              aria-hidden="true"
                            />
                            <span className="truncate text-xs font-semibold" title={fullLabel}>
                              {label}
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span className="tabular-nums text-xs font-semibold">
                              {formatNumber(score, lang, 3)}
                            </span>
                            {signal !== null && (
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                style={
                                  signal === 1
                                    ? {
                                        backgroundColor: 'var(--color-onset-bg)',
                                        color: 'var(--color-onset)',
                                      }
                                    : {
                                        backgroundColor: 'var(--color-muted-data-bg)',
                                        color: 'var(--ink-muted)',
                                      }
                                }
                              >
                                {signal === 1 ? t.signalTriggered : t.signalSilent}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Elastic Liquid-Fill Glass Progress Track */}
                        <div
                          className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.22)',
                          }}
                        >
                          {score !== null && (
                            <motion.div
                              key={`${night.date}-${key}`}
                              initial={shouldReduceMotion ? false : { width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={
                                shouldReduceMotion
                                  ? { duration: 0 }
                                  : { type: 'spring', stiffness: 220, damping: 28 }
                              }
                              className="h-full rounded-full"
                              style={{
                                backgroundColor: color,
                                boxShadow: `0 0 12px ${color}`,
                              }}
                            />
                          )}
                          <div
                            title={`${t.dailyCutoffLabel}: ${formatNumber(cutoff, lang, 3)}`}
                            className="absolute top-0 bottom-0 w-0.5"
                            style={{
                              left: `${Math.min(99, Math.max(1, cutoff * 100))}%`,
                              backgroundColor: 'var(--ink-primary)',
                            }}
                          />
                        </div>

                        <div
                          className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px]"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          <span className="tabular-nums">
                            {t.dailyCutoffLabel}: {formatNumber(cutoff, lang, 3)}
                          </span>
                          <div className="flex items-center gap-1">
                            <span>{t.budgetPicksLabel}:</span>
                            {BUDGET_KEYS.map((b) => {
                              const picked = getPickValue(night, key, b);
                              return (
                                <span
                                  key={b}
                                  className="tabular-nums rounded-full px-2 py-0.5 font-medium"
                                  style={
                                    picked === 1
                                      ? {
                                          backgroundColor: 'var(--color-verified-ok-bg)',
                                          color: 'var(--color-verified-ok)',
                                        }
                                      : {
                                          backgroundColor: 'var(--bg-subtle)',
                                          color: 'var(--ink-muted)',
                                        }
                                  }
                                >
                                  {b}%:{' '}
                                  {picked === null
                                    ? '—'
                                    : picked === 1
                                      ? t.pickedLabel
                                      : t.notPickedLabel}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Persistence (index-point margin, separate scale from 0–1 probabilities) */}
                  <div className="pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: getModelColor('persistence') }}
                          aria-hidden="true"
                        />
                        <span className="truncate text-xs font-semibold">
                          {getModelLabel('persistence', lang, 'short')}
                        </span>
                      </div>
                      <span className="tabular-nums text-xs font-semibold">
                        {formatSignedDelta(night.persistence, lang, 3, ' THI')}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                      {t.persistenceNote}
                    </p>
                    <div
                      className="mt-2 flex flex-wrap items-center justify-end gap-1 text-[10px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <span>{t.budgetPicksLabel}:</span>
                      {BUDGET_KEYS.map((b) => {
                        const picked = getPickValue(night, 'persistence', b);
                        return (
                          <span
                            key={b}
                            className="tabular-nums rounded-full px-2 py-0.5 font-medium"
                            style={
                              picked === 1
                                ? {
                                    backgroundColor: 'var(--color-verified-ok-bg)',
                                    color: 'var(--color-verified-ok)',
                                  }
                                : {
                                    backgroundColor: 'var(--bg-subtle)',
                                    color: 'var(--ink-muted)',
                                  }
                            }
                          >
                            {b}%:{' '}
                            {picked === null
                              ? '—'
                              : picked === 1
                                ? t.pickedLabel
                                : t.notPickedLabel}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
