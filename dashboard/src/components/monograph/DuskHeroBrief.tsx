import { useId, useMemo, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { area as d3Area, curveMonotoneX, line as d3Line } from 'd3-shape';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, FlaskConical } from 'lucide-react';
import {
  formatDate,
  formatInt,
  formatNumber,
  formatSignedDelta,
} from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type {
  AppMode,
  HourlySlot,
  Lang,
  NightRecord,
  ScopeId,
  ScopePayload,
  WorkbenchTab,
} from '../../types/research';

export interface DuskHeroBriefProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  lang: Lang;
  onSwitchMode: (mode: AppMode, tab?: WorkbenchTab) => void;
  onSelectDate?: (date: string) => void;
}

type TelemetryFocus =
  | { kind: 'decision' }
  | { kind: 'threshold' }
  | { kind: 'hour'; hour: number };

const NIGHT_HOURS = [22, 23, 0, 1, 2, 3, 4, 5] as const;

function extractHour(slotStr: string): number | null {
  const m = /\b(\d{2}):\d{2}/.exec(slotStr);
  return m ? Number(m[1]) : null;
}

function pickHeroExampleNight(nights: NightRecord[], scope: ScopeId): NightRecord | null {
  const preferredOrder =
    scope === 'strict'
      ? ['2026-02-21']
      : ['2026-10-01', '2026-05-15', '2026-02-21'];

  for (const date of preferredOrder) {
    const found = nights.find((n) => n.date === date && n.verified && n.onset === 1);
    if (found) {
      return found;
    }
  }
  return (
    nights.find((n) => n.verified && n.onset === 1) ??
    nights.find((n) => n.verified) ??
    nights[0] ??
    null
  );
}

export function DuskHeroBrief({
  scope,
  scopeData,
  lang,
  onSwitchMode,
  onSelectDate,
}: DuskHeroBriefProps) {
  const shouldReduceMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const t = COPY[lang];
  const scopeMeta = t.scopeRibbon.scopes[scope];
  const { summary, nights, hourlyByDate } = scopeData;

  const exampleNight = useMemo(() => pickHeroExampleNight(nights, scope), [nights, scope]);
  const [focusItem, setFocusItem] = useState<TelemetryFocus>({ kind: 'decision' });

  const hourlySlots = useMemo(() => {
    if (!exampleNight) {
      return [];
    }
    return hourlyByDate[exampleNight.date] ?? [];
  }, [exampleNight, hourlyByDate]);

  const slotPoints = useMemo(() => {
    const byHour = new Map<number, HourlySlot>();
    for (const slot of hourlySlots) {
      const h = extractHour(slot.slot);
      if (h !== null && !byHour.has(h)) {
        byHour.set(h, slot);
      }
    }
    return NIGHT_HOURS.map((hour, idx) => ({
      idx,
      hour,
      label: `${String(hour).padStart(2, '0')}.00`,
      slot: byHour.get(hour) ?? null,
    }));
  }, [hourlySlots]);

  const diagram = useMemo(() => {
    const width = 540;
    const height = 224;
    const pad = { top: 28, right: 24, bottom: 36, left: 46 };
    const gateX = 112;
    const curveLeft = 154;
    const curveRight = width - pad.right;
    const baselineY = height - pad.bottom;

    const heatVals: number[] = [];
    if (exampleNight) {
      heatVals.push(exampleNight.threshold);
      if (exampleNight.previous !== null) {
        heatVals.push(exampleNight.previous);
      }
    }
    for (const pt of slotPoints) {
      if (pt.slot) {
        heatVals.push(pt.slot.heat);
      }
    }
    const minV = heatVals.length > 0 ? Math.min(...heatVals) : 23.8;
    const maxV = heatVals.length > 0 ? Math.max(...heatVals) : 26.8;
    const spanPad = Math.max(0.5, (maxV - minV) * 0.28);

    const xHour = scaleLinear().domain([0, 7]).range([curveLeft, curveRight]);
    const yScale = scaleLinear()
      .domain([minV - spanPad, maxV + spanPad])
      .nice(4)
      .range([baselineY, pad.top]);

    const lineGen = d3Line<(typeof slotPoints)[number]>()
      .defined((d) => d.slot !== null)
      .curve(curveMonotoneX)
      .x((d) => xHour(d.idx))
      .y((d) => yScale(d.slot ? d.slot.heat : minV));

    const areaGen = d3Area<(typeof slotPoints)[number]>()
      .defined((d) => d.slot !== null)
      .curve(curveMonotoneX)
      .x((d) => xHour(d.idx))
      .y0(baselineY)
      .y1((d) => yScale(d.slot ? d.slot.heat : minV));

    const thresholdY = exampleNight ? yScale(exampleNight.threshold) : yScale(25.8);
    const labelAbove = thresholdY > pad.top + 18;

    return {
      width,
      height,
      pad,
      gateX,
      curveLeft,
      curveRight,
      baselineY,
      xHour,
      yScale,
      yTicks: yScale.ticks(4),
      thresholdY,
      thresholdLabelY: labelAbove ? thresholdY - 8 : thresholdY + 14,
      pathD: lineGen(slotPoints) ?? '',
      areaD: areaGen(slotPoints) ?? '',
    };
  }, [exampleNight, slotPoints]);

  const brierRelChangePct = useMemo(() => {
    const b1 = summary.metrics.V1_B.brier;
    const b2 = summary.metrics.V2.brier;
    return b1 > 0 ? ((b2 - b1) / b1) * 100 : 0;
  }, [summary.metrics]);

  const ridgeShort = getModelLabel('V2', lang, 'short');
  const l2Short = getModelLabel('V1_B', lang, 'short');
  const ridgeColor = getModelColor('V2', 'dusk');
  const l2Color = getModelColor('V1_B', 'dusk');

  const handleScrollToMonograph = () => {
    const target = document.getElementById('chapter-1');
    if (target) {
      target.scrollIntoView({
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  const liveCaption = useMemo(() => {
    if (!exampleNight) {
      return '';
    }
    if (focusItem.kind === 'decision') {
      const margin =
        exampleNight.previous !== null
          ? exampleNight.previous - exampleNight.prev_threshold
          : null;
      return lang === 'id'
        ? `Pukul 16.00 WIB (${formatDate(exampleNight.date, lang, 'long')}): suhu ${formatNumber(exampleNight.afternoon_t, lang, 1)}°C, titik embun ${formatNumber(exampleNight.afternoon_td, lang, 1)}°C, malam D−1 ${formatNumber(exampleNight.previous, lang, 2)} (${formatSignedDelta(margin, lang, 2)} dari ambang).`
        : `16:00 WIB snapshot (${formatDate(exampleNight.date, lang, 'long')}): temp ${formatNumber(exampleNight.afternoon_t, lang, 1)}°C, dew point ${formatNumber(exampleNight.afternoon_td, lang, 1)}°C, prior night ${formatNumber(exampleNight.previous, lang, 2)} (${formatSignedDelta(margin, lang, 2)} vs cutoff).`;
    }
    if (focusItem.kind === 'threshold') {
      return lang === 'id'
        ? `Ambang bulanan P90 (${formatNumber(exampleNight.threshold, lang, 2)}): batas kuantil ke-90 periode acuan 2019–2022. Rata-rata aktual malam ini: ${formatNumber(exampleNight.target, lang, 2)}.`
        : `Monthly P90 cutoff (${formatNumber(exampleNight.threshold, lang, 2)}): 2019–2022 baseline threshold. Tonight's 8-hour mean THI: ${formatNumber(exampleNight.target, lang, 2)}.`;
    }
    const foundPt = slotPoints.find((p) => p.hour === focusItem.hour);
    if (!foundPt?.slot) {
      return lang === 'id'
        ? `Slot ${String(focusItem.hour).padStart(2, '0')}.00 WIB: data jam tidak tersedia.`
        : `Slot ${String(focusItem.hour).padStart(2, '0')}:00 WIB: hourly observation missing.`;
    }
    return lang === 'id'
      ? `${foundPt.label} WIB · THI ${formatNumber(foundPt.slot.heat, lang, 2)} · Suhu ${formatNumber(foundPt.slot.t, lang, 1)}°C · Titik embun ${formatNumber(foundPt.slot.td, lang, 1)}°C (${foundPt.slot.t_type})`
      : `${foundPt.label} WIB · THI ${formatNumber(foundPt.slot.heat, lang, 2)} · Temp ${formatNumber(foundPt.slot.t, lang, 1)}°C · Dew point ${formatNumber(foundPt.slot.td, lang, 1)}°C (${foundPt.slot.t_type})`;
  }, [exampleNight, focusItem, lang, slotPoints]);

  const areaGradId = `hero-wave-area-${uid}`;
  const lineGradId = `hero-wave-line-${uid}`;
  const glowFilterId = `hero-wave-glow-${uid}`;

  return (
    <section
      aria-label={lang === 'id' ? 'Ringkasan pembuka monograf' : 'Monograph opening brief'}
      className="relative overflow-hidden border-b"
      style={{
        backgroundColor: '#060A14',
        color: '#F4F1EA',
        borderColor: 'rgba(255, 255, 255, 0.1)',
      }}
    >
      {/* Full-bleed Jakarta Tropical Twilight Horizon */}
      <img
        src="./assets/hero-dusk-jakarta.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85"
      />

      {/* Cinematic Atmospheric Scrim (WCAG AA contrast in both light & dark themes) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(108deg, rgba(5, 8, 17, 0.90) 0%, rgba(7, 12, 23, 0.72) 48%, rgba(5, 8, 17, 0.86) 100%), linear-gradient(180deg, rgba(5, 8, 17, 0.45) 0%, rgba(5, 8, 17, 0.16) 45%, rgba(5, 8, 17, 0.92) 100%)',
        }}
      />

      <div className="relative mx-auto max-w-7xl px-4 pt-5 pb-8 sm:px-6 sm:pt-14 sm:pb-12 lg:px-8 lg:pt-16 lg:pb-14">
        <div className="grid items-center gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Editorial Display Lockup & Thesis */}
          <div className="lg:col-span-6">
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: '#94A3B8' }}
            >
              THE ARICH RESEARCH · Soekarno–Hatta · IDU096749-1
            </p>

            <h1 className="mt-2.5 text-[34px] leading-[1.04] tracking-tight sm:mt-4 sm:text-6xl lg:text-[64px] lg:leading-[1.02]">
              <span className="font-sans font-light text-[#F4F1EA]">Malam</span>{' '}
              <span
                className="font-editorial italic font-semibold bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    'linear-gradient(125deg, #FFF3DE 0%, #F5C38E 48%, #FF8A4C 100%)',
                }}
              >
                Gerah.
              </span>
            </h1>

            <p
              className="font-editorial mt-1.5 text-base italic leading-snug sm:mt-3 sm:text-xl"
              style={{ color: '#E2E8F0' }}
            >
              Can We Predict the First Uncomfortably Hot Night?
            </p>

            <p
              className="mt-3 max-w-xl text-sm leading-relaxed sm:mt-5 sm:text-[17px]"
              style={{ color: '#CBD5E1' }}
            >
              {t.monograph.heroQuestion}
            </p>

            <p className="mt-2.5 text-[11px] leading-relaxed sm:mt-4 sm:text-xs" style={{ color: '#94A3B8' }}>
              {lang === 'id'
                ? 'Evaluasi historis observasi 16.00 WIB · Mengukur indeks THI luar ruang stasiun · Bukan prakiraan operasional atau pengukuran tidur.'
                : 'Retrospective 16:00 WIB archive evaluation · Measures outdoor station THI only · Not a live forecast or indoor sleep measure.'}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
              <motion.button
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                onClick={handleScrollToMonograph}
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-95"
                style={{
                  background: 'linear-gradient(135deg, #F8E8D0 0%, #F4C48E 100%)',
                  color: '#0A0F1A',
                  boxShadow: '0 10px 28px -8px rgba(255, 138, 76, 0.45)',
                }}
              >
                <span>{lang === 'id' ? 'Mulai Baca Monograf' : 'Read Monograph'}</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </motion.button>

              <motion.button
                type="button"
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                onClick={() => onSwitchMode('workbench')}
                className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium backdrop-blur-xl transition-colors hover:bg-white/10"
                style={{
                  background: 'rgba(16, 23, 40, 0.56)',
                  borderColor: 'rgba(255, 255, 255, 0.2)',
                  color: '#F4F1EA',
                }}
              >
                <FlaskConical className="h-4 w-4" aria-hidden="true" />
                <span>{lang === 'id' ? 'Buka Workbench' : 'Open Workbench'}</span>
              </motion.button>
            </div>
          </div>

          {/* Right Column: Floating Solis-Style Smoked Optical Glass Telemetry Slab */}
          <div className="lg:col-span-6">
            <div
              className="rounded-[28px] p-5 sm:p-6 backdrop-blur-2xl"
              style={{
                background:
                  'linear-gradient(155deg, rgba(15, 22, 39, 0.72), rgba(7, 11, 21, 0.86))',
                border: '1px solid rgba(255, 255, 255, 0.13)',
                borderTopColor: 'rgba(255, 255, 255, 0.28)',
                boxShadow:
                  '0 28px 64px -16px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
              }}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span
                    className="text-[10px] font-semibold uppercase tracking-[0.18em]"
                    style={{ color: '#94A3B8' }}
                  >
                    {lang === 'id' ? 'Telemetri Jendela Malam' : 'Nocturnal Window Telemetry'} ·{' '}
                    {scopeMeta.name}
                  </span>
                  {exampleNight && (
                    <h2 className="font-editorial mt-0.5 text-lg font-semibold text-[#F4F1EA]">
                      {formatDate(exampleNight.date, lang, 'long')}
                    </h2>
                  )}
                </div>

                {exampleNight && onSelectDate && (
                  <button
                    type="button"
                    onClick={() => onSelectDate(exampleNight.date)}
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:bg-white/10"
                    style={{
                      background: 'rgba(255, 255, 255, 0.06)',
                      borderColor: 'rgba(255, 255, 255, 0.18)',
                      color: '#F4F1EA',
                    }}
                  >
                    <span>{lang === 'id' ? 'Inspeksi' : 'Inspect'}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {exampleNight && (
                <>
                  <svg
                    viewBox={`0 0 ${diagram.width} ${diagram.height}`}
                    className="w-full overflow-visible"
                    role="img"
                    aria-label={
                      lang === 'id'
                        ? `Gelombang telemetri THI 16.00 hingga 05.00 WIB pada ${formatDate(exampleNight.date, lang, 'long')}`
                        : `Thermal telemetry wave from 16:00 to 05:00 WIB on ${formatDate(exampleNight.date, lang, 'long')}`
                    }
                  >
                    <defs>
                      <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FF8A4C" stopOpacity="0.44" />
                        <stop offset="55%" stopColor="#6BA6FF" stopOpacity="0.14" />
                        <stop offset="100%" stopColor="#070B15" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id={lineGradId} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#6BA6FF" />
                        <stop offset="50%" stopColor="#FF8A4C" />
                        <stop offset="100%" stopColor="#F87171" />
                      </linearGradient>
                      <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="2.5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    {/* Minimal horizontal hairlines */}
                    {diagram.yTicks.map((tick) => {
                      const y = diagram.yScale(tick);
                      return (
                        <g key={tick}>
                          <line
                            x1={diagram.pad.left}
                            x2={diagram.curveRight}
                            y1={y}
                            y2={y}
                            stroke="rgba(255, 255, 255, 0.08)"
                            strokeWidth={1}
                          />
                          <text
                            x={diagram.pad.left - 8}
                            y={y + 3.5}
                            textAnchor="end"
                            fontSize={10}
                            fontFamily="var(--font-mono)"
                            fill="#94A3B8"
                          >
                            {formatNumber(tick, lang, 1)}
                          </text>
                        </g>
                      );
                    })}

                    {/* 16:00 WIB Gate Anchor */}
                    <g
                      tabIndex={0}
                      role="button"
                      aria-label={
                        lang === 'id'
                          ? `Observasi pukul 16.00 WIB: ${formatNumber(exampleNight.afternoon_t, lang, 1)}°C`
                          : `16:00 WIB decision snapshot: ${formatNumber(exampleNight.afternoon_t, lang, 1)}°C`
                      }
                      className="cursor-pointer focus:outline-none"
                      onMouseEnter={() => setFocusItem({ kind: 'decision' })}
                      onFocus={() => setFocusItem({ kind: 'decision' })}
                    >
                      <line
                        x1={diagram.gateX}
                        x2={diagram.gateX}
                        y1={diagram.pad.top}
                        y2={diagram.baselineY}
                        stroke="rgba(255, 255, 255, 0.24)"
                        strokeWidth={1.25}
                        strokeDasharray="3 4"
                      />
                      <rect
                        x={diagram.gateX - 42}
                        y={diagram.pad.top + 8}
                        width={84}
                        height={60}
                        rx={14}
                        fill="rgba(16, 23, 40, 0.88)"
                        stroke={
                          focusItem.kind === 'decision'
                            ? 'rgba(255, 255, 255, 0.55)'
                            : 'rgba(255, 255, 255, 0.16)'
                        }
                        strokeWidth={1.2}
                      />
                      <text
                        x={diagram.gateX}
                        y={diagram.pad.top + 25}
                        textAnchor="middle"
                        fontSize={10}
                        fontWeight={600}
                        fontFamily="var(--font-mono)"
                        fill="#F4F1EA"
                      >
                        16.00 WIB
                      </text>
                      <text
                        x={diagram.gateX}
                        y={diagram.pad.top + 41}
                        textAnchor="middle"
                        fontSize={10}
                        fontFamily="var(--font-mono)"
                        fill="#CBD5E1"
                      >
                        {formatNumber(exampleNight.afternoon_t, lang, 1)}° /{' '}
                        {formatNumber(exampleNight.afternoon_td, lang, 1)}°
                      </text>
                      <text
                        x={diagram.gateX}
                        y={diagram.pad.top + 57}
                        textAnchor="middle"
                        fontSize={9.5}
                        fontFamily="var(--font-mono)"
                        fill={ridgeColor}
                      >
                        {formatNumber(exampleNight.V2, lang, 2)} ·{' '}
                        <tspan fill={l2Color}>{formatNumber(exampleNight.V1_B, lang, 2)}</tspan>
                      </text>
                    </g>

                    {/* Haloed Monthly P90 Threshold Line (left-aligned label so zero dot overlap) */}
                    <g
                      tabIndex={0}
                      role="button"
                      aria-label={`P90 ${formatNumber(exampleNight.threshold, lang, 2)}`}
                      className="cursor-pointer focus:outline-none"
                      onMouseEnter={() => setFocusItem({ kind: 'threshold' })}
                      onFocus={() => setFocusItem({ kind: 'threshold' })}
                    >
                      <line
                        x1={diagram.curveLeft - 6}
                        x2={diagram.curveRight}
                        y1={diagram.thresholdY}
                        y2={diagram.thresholdY}
                        stroke="rgba(248, 113, 113, 0.25)"
                        strokeWidth={5}
                      />
                      <line
                        x1={diagram.curveLeft - 6}
                        x2={diagram.curveRight}
                        y1={diagram.thresholdY}
                        y2={diagram.thresholdY}
                        stroke="#F87171"
                        strokeWidth={1.4}
                        strokeDasharray="5 4"
                      />
                      <text
                        x={diagram.curveLeft + 2}
                        y={diagram.thresholdLabelY}
                        textAnchor="start"
                        fontSize={9.5}
                        fontWeight={600}
                        fontFamily="var(--font-mono)"
                        fill="#FCA5A5"
                      >
                        P90 · {formatNumber(exampleNight.threshold, lang, 2)}
                      </text>
                    </g>

                    {/* Luminous Area Fill */}
                    {diagram.areaD && <path d={diagram.areaD} fill={`url(#${areaGradId})`} />}

                    {/* Luminous Monotone Wave Line */}
                    {diagram.pathD && (
                      <path
                        d={diagram.pathD}
                        fill="none"
                        stroke={`url(#${lineGradId})`}
                        strokeWidth={2.75}
                        strokeLinecap="round"
                        filter={`url(#${glowFilterId})`}
                      />
                    )}

                    {/* Interactive Hourly Scrub Nodes */}
                    {slotPoints.map((pt) => {
                      const x = diagram.xHour(pt.idx);
                      const isFocused =
                        focusItem.kind === 'hour' && focusItem.hour === pt.hour;
                      const above = pt.slot !== null && pt.slot.heat > exampleNight.threshold;
                      const y = pt.slot
                        ? diagram.yScale(pt.slot.heat)
                        : diagram.yScale(exampleNight.threshold);

                      return (
                        <g
                          key={pt.hour}
                          tabIndex={0}
                          role="button"
                          aria-label={
                            pt.slot
                              ? `${pt.label} WIB · THI ${formatNumber(pt.slot.heat, lang, 2)}`
                              : `${pt.label} WIB · ${lang === 'id' ? 'kosong' : 'missing'}`
                          }
                          className="cursor-pointer focus:outline-none"
                          onMouseEnter={() => setFocusItem({ kind: 'hour', hour: pt.hour })}
                          onFocus={() => setFocusItem({ kind: 'hour', hour: pt.hour })}
                        >
                          {/* Generous invisible hit column for smooth scrubbing */}
                          <rect
                            x={x - 16}
                            y={diagram.pad.top}
                            width={32}
                            height={diagram.baselineY - diagram.pad.top + 20}
                            fill="transparent"
                          />
                          {isFocused && pt.slot && (
                            <line
                              x1={x}
                              x2={x}
                              y1={diagram.pad.top}
                              y2={diagram.baselineY}
                              stroke="rgba(255, 255, 255, 0.25)"
                              strokeWidth={1}
                            />
                          )}
                          <text
                            x={x}
                            y={diagram.height - 12}
                            textAnchor="middle"
                            fontSize={10}
                            fontFamily="var(--font-mono)"
                            fill={isFocused ? '#F4F1EA' : '#94A3B8'}
                          >
                            {String(pt.hour).padStart(2, '0')}
                          </text>
                          {pt.slot ? (
                            <>
                              {isFocused && (
                                <circle
                                  cx={x}
                                  cy={y}
                                  r={9}
                                  fill={above ? 'rgba(248, 113, 113, 0.28)' : 'rgba(255, 138, 76, 0.28)'}
                                />
                              )}
                              <circle
                                cx={x}
                                cy={y}
                                r={isFocused ? 5 : 3.8}
                                fill={above ? '#F87171' : ridgeColor}
                                stroke="#080D18"
                                strokeWidth={1.5}
                              />
                            </>
                          ) : (
                            <circle
                              cx={x}
                              cy={diagram.baselineY - 6}
                              r={3}
                              fill="transparent"
                              stroke="#64748B"
                              strokeWidth={1.25}
                            />
                          )}
                        </g>
                      );
                    })}
                  </svg>

                  {/* Specular divider + Live Scrubbing Readout (no nested boxes) */}
                  <div
                    className="my-3 h-px w-full"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent)',
                    }}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <p aria-live="polite" className="leading-relaxed" style={{ color: '#CBD5E1' }}>
                      {liveCaption}
                    </p>
                    <div className="flex items-center gap-3 text-[11px]" style={{ color: '#94A3B8' }}>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: ridgeColor }}
                          aria-hidden="true"
                        />
                        <span>{ridgeShort}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: l2Color }}
                          aria-hidden="true"
                        />
                        <span>{l2Short}</span>
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Clean Oversized Stat Strip (Zero nested boxes, specular hairline dividers) */}
        <div
          className="mt-10 pt-8"
          style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}
        >
          <div className="grid gap-6 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center sm:gap-8">
            <div>
              <div className="tabular-nums text-4xl font-semibold tracking-tight text-[#F4F1EA] sm:text-5xl">
                {formatInt(summary.verified, lang)}
              </div>
              <p className="mt-1 text-xs sm:text-sm" style={{ color: '#CBD5E1' }}>
                {lang === 'id'
                  ? `Malam terverifikasi · ${scopeMeta.name}`
                  : `Verified nights · ${scopeMeta.name}`}
              </p>
            </div>

            <div
              aria-hidden="true"
              className="hidden h-12 w-px sm:block"
              style={{
                background:
                  'linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.24), transparent)',
              }}
            />

            <div>
              <div
                className="tabular-nums text-4xl font-semibold tracking-tight sm:text-5xl"
                style={{ color: '#FCA5A5' }}
              >
                {formatInt(summary.onsets, lang)}
              </div>
              <p className="mt-1 text-xs sm:text-sm" style={{ color: '#CBD5E1' }}>
                {lang === 'id'
                  ? 'Awal episode gerah aktual'
                  : 'Actual humid-heat onsets'}
              </p>
            </div>

            <div
              aria-hidden="true"
              className="hidden h-12 w-px sm:block"
              style={{
                background:
                  'linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.24), transparent)',
              }}
            />

            <div>
              {scope === 'strict' ? (
                <>
                  <div
                    className="tabular-nums text-4xl font-semibold tracking-tight sm:text-5xl"
                    style={{ color: '#FBBF24' }}
                  >
                    {formatInt(summary.daily.V2.tp, lang)} / {formatInt(summary.onsets, lang)}
                  </div>
                  <p className="mt-1 text-xs sm:text-sm" style={{ color: '#CBD5E1' }}>
                    {lang === 'id'
                      ? `Sinyal harian tepat · Terlewat keduanya (Brier ${formatSignedDelta(brierRelChangePct, lang, 1, '%')} hanya dari 1 kejadian)`
                      : `Caught by daily signal · Missed by both (Brier ${formatSignedDelta(brierRelChangePct, lang, 1, '%')} rests on 1 event)`}
                  </p>
                </>
              ) : (
                <>
                  <div
                    className="tabular-nums text-4xl font-semibold tracking-tight sm:text-5xl"
                    style={{ color: ridgeColor }}
                  >
                    {formatSignedDelta(brierRelChangePct, lang, 1, '%')}
                  </div>
                  <p className="mt-1 text-xs sm:text-sm" style={{ color: '#CBD5E1' }}>
                    {lang === 'id'
                      ? `Penurunan galat Brier ${ridgeShort}`
                      : `${ridgeShort} Brier error change`}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
