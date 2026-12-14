import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { area as d3Area, curveMonotoneX, line as d3Line } from 'd3-shape';
import { AnimatePresence, motion, type PanInfo, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import {
  formatDate,
  formatInt,
  formatNumber,
  formatSignedDelta,
  formatWibTime,
} from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type { HourlySlot, Lang, NightRecord, ScopeId, ScopePayload } from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface Replay1600CardProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  lang: Lang;
  onSelectDate: (date: string) => void;
}

const NIGHT_HOURS = [22, 23, 0, 1, 2, 3, 4, 5] as const;

interface PresetMeta {
  date: string;
  tagId: string;
  tagEn: string;
}

const BALANCED_PRESETS: readonly PresetMeta[] = [
  {
    date: '2026-10-01',
    tagId: 'Kontras · Ridge tepat',
    tagEn: 'Contrast · Ridge hit',
  },
  {
    date: '2026-05-15',
    tagId: 'Kontras · Logistik tepat',
    tagEn: 'Contrast · Logistic hit',
  },
  {
    date: '2026-02-21',
    tagId: 'Satu-satunya awal ketat',
    tagEn: 'Sole strict onset',
  },
  {
    date: '2026-10-16',
    tagId: 'Alarm keliru Ridge',
    tagEn: 'Ridge false alarm',
  },
  {
    date: '2026-05-22',
    tagId: 'Alarm keliru Logistik',
    tagEn: 'Logistic false alarm',
  },
];

function extractWibHour(slotTimestamp: string): number | null {
  const m = /\b(\d{2}):\d{2}/.exec(slotTimestamp);
  return m ? Number(m[1]) : null;
}

function getVerdictPill(
  night: NightRecord,
  signal: number | null,
  lang: Lang,
): { label: string; color: string; bg: string } {
  if (!night.verified || night.onset === null || signal === null) {
    return {
      label: lang === 'id' ? 'Belum lengkap' : 'Unverified',
      color: '#94A3B8',
      bg: 'rgba(148, 163, 184, 0.14)',
    };
  }
  if (night.onset === 1 && signal === 1) {
    return {
      label: lang === 'id' ? 'Tepat sasaran' : 'True hit',
      color: '#5EEAD4',
      bg: 'rgba(94, 234, 212, 0.16)',
    };
  }
  if (night.onset === 1 && signal === 0) {
    return {
      label: lang === 'id' ? 'Terlewat' : 'Missed',
      color: '#FCA5A5',
      bg: 'rgba(248, 113, 113, 0.18)',
    };
  }
  if (night.onset === 0 && signal === 1) {
    return {
      label: lang === 'id' ? 'Alarm keliru' : 'False alarm',
      color: '#FCD34D',
      bg: 'rgba(251, 191, 36, 0.16)',
    };
  }
  return {
    label: lang === 'id' ? 'Tepat tenang' : 'Correct quiet',
    color: '#CBD5E1',
    bg: 'rgba(203, 213, 225, 0.12)',
  };
}

export function Replay1600Card({ scope, scopeData, lang, onSelectDate }: Replay1600CardProps) {
  const shouldReduceMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const menuWrapperRef = useRef<HTMLDivElement | null>(null);
  const menuListId = useId();

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    scope === 'strict' ? '2026-02-21' : '2026-10-01',
  );
  const [revealed, setRevealed] = useState(false);
  const [strokeDrawn, setStrokeDrawn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 30 };

  const l2Short = getModelLabel('V1_B', lang, 'short');
  const ridgeShort = getModelLabel('V2', lang, 'short');
  const l2Color = getModelColor('V1_B', 'dusk');
  const ridgeColor = getModelColor('V2', 'dusk');

  // Keep selected date consistent on scope change
  useEffect(() => {
    const current = scopeData.nights.find((n) => n.date === selectedDate);
    if (scope === 'strict' && current && !current.inputs) {
      setSelectedDate('2026-02-21');
    }
    setRevealed(false);
    setStrokeDrawn(false);
    setMenuOpen(false);
    setHoveredHour(null);
  }, [scope]);

  // Outside click & Escape for custom glass date menu popover
  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (menuWrapperRef.current && !menuWrapperRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleSelectCase = (date: string) => {
    setSelectedDate(date);
    setRevealed(false);
    setStrokeDrawn(false);
    setMenuOpen(false);
    setHoveredHour(null);
  };

  useEffect(() => {
    if (!revealed) {
      setStrokeDrawn(false);
      return;
    }
    if (shouldReduceMotion) {
      setStrokeDrawn(true);
      return;
    }
    const raf = window.requestAnimationFrame(() => {
      setStrokeDrawn(true);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [revealed, shouldReduceMotion]);

  const night = useMemo(
    () => scopeData.nights.find((n) => n.date === selectedDate) ?? null,
    [scopeData.nights, selectedDate],
  );

  const hourlySlots = useMemo(
    () => (night ? scopeData.hourlyByDate[night.date] ?? [] : []),
    [night, scopeData.hourlyByDate],
  );

  const verifiedOptions = useMemo(
    () => scopeData.nights.filter((n) => n.verified),
    [scopeData.nights],
  );

  const incompleteOptions = useMemo(
    () => scopeData.nights.filter((n) => n.inputs && n.risk && !n.verified),
    [scopeData.nights],
  );

  const gridPoints = useMemo(() => {
    const byHour = new Map<number, HourlySlot>();
    for (const slot of hourlySlots) {
      const h = extractWibHour(slot.slot);
      if (h !== null && !byHour.has(h)) {
        byHour.set(h, slot);
      }
    }
    return NIGHT_HOURS.map((hour, index) => ({
      index,
      hour,
      label: `${String(hour).padStart(2, '0')}.00`,
      slot: byHour.get(hour) ?? null,
    }));
  }, [hourlySlots]);

  const chart = useMemo(() => {
    const width = 540;
    const height = 224;
    const margin = { top: 24, right: 20, bottom: 30, left: 46 };
    const baselineY = height - margin.bottom;
    const threshold = night?.threshold ?? 25.8;
    const heats = gridPoints
      .map((p) => p.slot?.heat)
      .filter((v): v is number => typeof v === 'number');
    const allVals = [...heats, threshold];
    const minV = Math.min(...allVals);
    const maxV = Math.max(...allVals);
    const pad = Math.max(0.5, (maxV - minV) * 0.26);

    const xScale = scaleLinear().domain([0, 7]).range([margin.left, width - margin.right]);
    const yScale = scaleLinear()
      .domain([minV - pad, maxV + pad])
      .nice(4)
      .range([baselineY, margin.top]);

    const lineGen = d3Line<(typeof gridPoints)[number]>()
      .defined((d) => d.slot !== null)
      .curve(curveMonotoneX)
      .x((d) => xScale(d.index))
      .y((d) => yScale(d.slot ? d.slot.heat : threshold));

    const areaGen = d3Area<(typeof gridPoints)[number]>()
      .defined((d) => d.slot !== null)
      .curve(curveMonotoneX)
      .x((d) => xScale(d.index))
      .y0(baselineY)
      .y1((d) => yScale(d.slot ? d.slot.heat : threshold));

    const thresholdY = yScale(threshold);
    const labelAbove = thresholdY > margin.top + 18;

    return {
      width,
      height,
      margin,
      baselineY,
      xScale,
      yScale,
      yTicks: yScale.ticks(4),
      thresholdY,
      thresholdLabelY: labelAbove ? thresholdY - 8 : thresholdY + 14,
      pathD: lineGen(gridPoints) ?? '',
      areaD: areaGen(gridPoints) ?? '',
    };
  }, [gridPoints, night?.threshold]);

  const handleCurtainDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > 40 || info.velocity.x > 180) {
      setRevealed(true);
    }
  };

  const priorMargin =
    night && night.previous !== null ? night.previous - night.prev_threshold : null;
  const l2Cutoff = scopeData.summary.daily.V1_B.cutoff;
  const ridgeCutoff = scopeData.summary.daily.V2.cutoff;
  const isContrastPreset = selectedDate === '2026-10-01' || selectedDate === '2026-05-15';
  const activePreset = BALANCED_PRESETS.find((p) => p.date === selectedDate) ?? null;

  const activeHoverPoint =
    hoveredHour !== null
      ? gridPoints.find((p) => p.hour === hoveredHour) ?? null
      : null;

  const areaGradId = `replay-area-${uid}`;
  const lineGradId = `replay-line-${uid}`;
  const glowFilterId = `replay-glow-${uid}`;

  return (
    <ChartCard
      figureNumber="03"
      title={
        lang === 'id'
          ? 'Putar Ulang Keputusan Pukul 16.00 WIB'
          : '16:00 WIB Decision Replay'
      }
      subtitle={
        lang === 'id'
          ? 'Tinjau skor kedua pendekatan pada pukul 16.00 WIB terlebih dahulu sebelum menyibak tirai verifikasi malam 22.00–05.00 WIB.'
          : 'Inspect both models’ 16:00 WIB afternoon scores before gliding open the 22:00–05:00 WIB verification curtain.'
      }
      scope={scope}
      lang={lang}
      sourceNote={`NOAA GHCNh · ${night ? formatDate(night.date, lang, 'long') : selectedDate}`}
      footerNote={
        isContrastPreset
          ? lang === 'id'
            ? 'Catatan: 1 Okt & 15 Mei adalah kasus kontras terpilih berdasarkan hasil (bukan rerata kinerja).'
            : 'Note: Oct 1 & May 15 are outcome-selected contrasts illustrating model divergence.'
          : lang === 'id'
            ? 'Slot jam malam yang hilang digambarkan sebagai celah terbuka (tanpa interpolasi).'
            : 'Missing nocturnal hourly slots remain open gaps (never interpolated).'
      }
      accessibleTable={{
        caption:
          lang === 'id'
            ? `Slot jam malam 22.00–05.00 WIB pada ${selectedDate}`
            : `Hourly nighttime slots (22:00–05:00 WIB) for ${selectedDate}`,
        columns: [
          { key: 'slot', label: COPY[lang].inspector.hourSlotCol },
          { key: 't', label: COPY[lang].inspector.tempCol, align: 'right' },
          { key: 'td', label: COPY[lang].inspector.dewPointCol, align: 'right' },
          { key: 'heat', label: COPY[lang].inspector.thiCol, align: 'right' },
          { key: 'type', label: COPY[lang].inspector.reportTypeCol },
        ],
        rows: revealed
          ? gridPoints.map((pt) => ({
              id: String(pt.hour),
              cells: {
                slot: pt.label,
                t: pt.slot ? formatNumber(pt.slot.t, lang, 1) : '—',
                td: pt.slot ? formatNumber(pt.slot.td, lang, 1) : '—',
                heat: pt.slot ? formatNumber(pt.slot.heat, lang, 3) : '—',
                type: pt.slot ? pt.slot.t_type : '—',
              },
            }))
          : [
              {
                id: 'veiled',
                cells: {
                  slot: '22.00–05.00',
                  t: lang === 'id' ? 'Tertutup' : 'Veiled',
                  td: lang === 'id' ? 'Tertutup' : 'Veiled',
                  heat: lang === 'id' ? 'Buka verifikasi untuk melihat' : 'Reveal to inspect',
                  type: '—',
                },
              },
            ],
      }}
    >
      {/* Top Controls: Stretchy Glass Case Pills + Custom Optical Glass Date Menu */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label={lang === 'id' ? 'Pilihan kasus contoh' : 'Balanced case study presets'}
          className="optical-glass-pill flex flex-wrap items-center p-1"
        >
          {BALANCED_PRESETS.map((preset) => {
            const pNight = scopeData.nights.find((n) => n.date === preset.date);
            const active = selectedDate === preset.date;
            const unavailableInStrict = scope === 'strict' && (!pNight || !pNight.inputs);
            return (
              <button
                key={preset.date}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectCase(preset.date)}
                className="relative rounded-full px-3 py-1 text-xs font-medium transition-colors"
                style={{
                  color: active
                    ? 'var(--ink-primary)'
                    : unavailableInStrict
                      ? 'var(--ink-muted)'
                      : 'var(--ink-secondary)',
                  opacity: unavailableInStrict && !active ? 0.55 : 1,
                }}
              >
                {active && (
                  <motion.span
                    layoutId="replay-case-pill"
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
                <span className="relative z-10 font-semibold">
                  {formatDate(preset.date, lang, 'short')}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Sleek Optical Glass Date Menu Popover (Zero native <select>) */}
        <div ref={menuWrapperRef} className="relative">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            aria-controls={menuListId}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="optical-glass-pill inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-90"
            style={{ color: 'var(--ink-primary)' }}
          >
            <CalendarDays className="h-3.5 w-3.5" style={{ color: 'var(--color-model-ridge)' }} aria-hidden="true" />
            <span className="tabular-nums">{formatDate(selectedDate, lang, 'long')}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                id={menuListId}
                role="listbox"
                aria-label={lang === 'id' ? 'Daftar tanggal terverifikasi' : 'Verified night dates'}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: 4, scale: 0.97 }}
                transition={{ duration: 0.16 }}
                className="optical-glass-sheet absolute right-0 top-full z-40 mt-2 max-h-72 w-72 overflow-y-auto rounded-2xl p-2 text-xs"
                style={{ color: 'var(--ink-primary)' }}
              >
                <div
                  className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {lang === 'id'
                    ? `Malam terverifikasi (${formatInt(verifiedOptions.length, lang)})`
                    : `Verified nights (${formatInt(verifiedOptions.length, lang)})`}
                </div>
                {verifiedOptions.map((n) => {
                  const isSel = n.date === selectedDate;
                  return (
                    <button
                      key={n.date}
                      type="button"
                      role="option"
                      aria-selected={isSel}
                      onClick={() => handleSelectCase(n.date)}
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                      style={
                        isSel
                          ? {
                              background: 'var(--glass-pill-active-bg)',
                              fontWeight: 600,
                            }
                          : undefined
                      }
                    >
                      <span className="tabular-nums">{formatDate(n.date, lang, 'long')}</span>
                      {n.onset === 1 && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: 'var(--color-onset-bg)',
                            color: 'var(--color-onset)',
                          }}
                        >
                          {lang === 'id' ? 'Awal' : 'Onset'}
                        </span>
                      )}
                    </button>
                  );
                })}

                {incompleteOptions.length > 0 && (
                  <>
                    <div className="specular-divider my-1.5" />
                    <div
                      className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {lang === 'id'
                        ? `Target belum lengkap (${formatInt(incompleteOptions.length, lang)})`
                        : `Incomplete targets (${formatInt(incompleteOptions.length, lang)})`}
                    </div>
                    {incompleteOptions.map((n) => {
                      const isSel = n.date === selectedDate;
                      return (
                        <button
                          key={n.date}
                          type="button"
                          role="option"
                          aria-selected={isSel}
                          onClick={() => handleSelectCase(n.date)}
                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                          style={
                            isSel
                              ? {
                                  background: 'var(--glass-pill-active-bg)',
                                  fontWeight: 600,
                                }
                              : undefined
                          }
                        >
                          <span className="tabular-nums">{formatDate(n.date, lang, 'long')}</span>
                          <span className="tabular-nums text-[10px]" style={{ color: 'var(--color-warning)' }}>
                            {formatInt(n.n_hours, lang)}/8 {lang === 'id' ? 'slot' : 'slots'}
                          </span>
                        </button>
                      );
                    })}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Sculpted Smoked-Glass Theater backed by ./assets/atmosphere-silk-mist.png */}
      <div
        className="relative overflow-hidden rounded-[22px] p-5 sm:p-6"
        style={{
          backgroundColor: '#070C17',
          color: '#F4F1EA',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderTopColor: 'rgba(255, 255, 255, 0.28)',
          boxShadow:
            '0 24px 60px -16px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
        }}
      >
        <img
          src="./assets/atmosphere-silk-mist.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(155deg, rgba(8, 13, 25, 0.72) 0%, rgba(5, 8, 17, 0.84) 100%)',
          }}
        />

        <div className="relative z-10">
          {!night || !night.inputs ? (
            <div className="flex items-start gap-3 py-4 text-sm">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
              <div>
                <p className="font-semibold text-[#F4F1EA]">
                  {formatDate(selectedDate, lang, 'withWeekday')} —{' '}
                  {lang === 'id'
                    ? 'Tidak tersedia pada cakupan Uji Utama Ketat'
                    : 'Excluded under Strict Primary Test'}
                </p>
                <p className="mt-1 text-xs leading-relaxed" style={{ color: '#CBD5E1' }}>
                  {lang === 'id'
                    ? 'Sejak 27 Maret 2026 pukul 08.00 WIB, laporan beralih ke kode sumber 413 berkolom mutu kosong sehingga masukan sore, skor, dan target malam tetap bernilai kosong pada cakupan ketat.'
                    : 'From March 27, 2026 at 08:00 WIB onward, station reports shifted to source 413 with blank quality flags; inputs, scores, and nighttime targets remain null under the strict protocol.'}
                </p>
                <button
                  type="button"
                  onClick={() => handleSelectCase('2026-02-21')}
                  className="mt-3 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors hover:bg-white/10"
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    borderColor: 'rgba(255, 255, 255, 0.22)',
                    color: '#F4F1EA',
                  }}
                >
                  {lang === 'id'
                    ? 'Lihat satu-satunya awal episode ketat (21 Feb 2026)'
                    : 'Jump to sole strict-scope onset (Feb 21, 2026)'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_auto_minmax(0,7fr)] lg:items-stretch">
              {/* Left Panel: Clean Borderless 16:00 WIB Telemetry & Elastic Liquid Bars */}
              <div className="flex flex-col justify-between space-y-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-semibold uppercase tracking-[0.18em]"
                      style={{ color: '#94A3B8' }}
                    >
                      {formatWibTime(night.time_16)}
                    </span>
                    {activePreset && (
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
                        style={{
                          background: 'rgba(255, 255, 255, 0.08)',
                          color: '#CBD5E1',
                        }}
                      >
                        {lang === 'id' ? activePreset.tagId : activePreset.tagEn}
                      </span>
                    )}
                  </div>

                  <h4 className="font-editorial mt-1 text-xl font-semibold text-[#F4F1EA]">
                    {formatDate(night.date, lang, 'withWeekday')}
                  </h4>

                  {/* Clean borderless inline measurements */}
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider" style={{ color: '#94A3B8' }}>
                        {lang === 'id' ? 'Suhu 16.00' : '16:00 Temp'}
                      </div>
                      <div className="tabular-nums mt-0.5 text-xl font-semibold text-[#F4F1EA]">
                        {formatNumber(night.afternoon_t, lang, 1)}°
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider" style={{ color: '#94A3B8' }}>
                        {lang === 'id' ? 'Titik Embun' : 'Dew Point'}
                      </div>
                      <div className="tabular-nums mt-0.5 text-xl font-semibold text-[#F4F1EA]">
                        {formatNumber(night.afternoon_td, lang, 1)}°
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider" style={{ color: '#94A3B8' }}>
                        {lang === 'id' ? 'Malam D−1' : 'Prior D−1'}
                      </div>
                      <div className="tabular-nums mt-0.5 text-xl font-semibold text-[#F4F1EA]">
                        {formatNumber(night.previous, lang, 2)}
                      </div>
                      <div className="tabular-nums text-[10px]" style={{ color: '#94A3B8' }}>
                        P90 {formatNumber(night.prev_threshold, lang, 2)} ({formatSignedDelta(priorMargin, lang, 2)})
                      </div>
                    </div>
                  </div>
                </div>

                {/* Two Elastic Liquid-Fill Probability Bars */}
                <div className="space-y-4">
                  {(
                    [
                      {
                        key: 'V2' as const,
                        short: ridgeShort,
                        score: night.V2,
                        cutoff: ridgeCutoff,
                        signal: night.signal_V2,
                        color: ridgeColor,
                        grad: 'linear-gradient(90deg, #B84A14 0%, #FF8A4C 100%)',
                        glow: 'rgba(255, 138, 76, 0.36)',
                      },
                      {
                        key: 'V1_B' as const,
                        short: l2Short,
                        score: night.V1_B,
                        cutoff: l2Cutoff,
                        signal: night.signal_V1_B,
                        color: l2Color,
                        grad: 'linear-gradient(90deg, #1D56B8 0%, #6BA6FF 100%)',
                        glow: 'rgba(107, 166, 255, 0.36)',
                      },
                    ] as const
                  ).map((m) => {
                    const pct = m.score !== null ? Math.min(100, Math.max(0, m.score * 100)) : 0;
                    const cutoffPct = Math.min(97, Math.max(3, m.cutoff * 100));
                    const fired = m.signal === 1;
                    return (
                      <div key={m.key}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-[#F4F1EA]">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: m.color, boxShadow: `0 0 8px ${m.color}` }}
                              aria-hidden="true"
                            />
                            <span>{m.short}</span>
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums font-semibold text-[#F4F1EA]">
                              {formatNumber(m.score, lang, 3)}
                            </span>
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                              style={{
                                background: fired
                                  ? 'rgba(248, 113, 113, 0.2)'
                                  : 'rgba(255, 255, 255, 0.08)',
                                color: fired ? '#FCA5A5' : '#94A3B8',
                              }}
                            >
                              {fired
                                ? lang === 'id'
                                  ? 'Sinyal Aktif'
                                  : 'Signal Fired'
                                : lang === 'id'
                                  ? 'Tidak Sinyal'
                                  : 'Silent'}
                            </span>
                          </div>
                        </div>

                        <div
                          className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full"
                          style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
                        >
                          <motion.div
                            initial={shouldReduceMotion ? false : { width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={springTransition}
                            className="relative h-full rounded-full"
                            style={{ background: m.grad, boxShadow: `0 0 12px ${m.glow}` }}
                          >
                            {pct > 2 && (
                              <span
                                aria-hidden="true"
                                className="absolute top-0.5 right-0.5 bottom-0.5 w-1 rounded-full bg-white/85"
                              />
                            )}
                          </motion.div>
                          <div
                            title={`${lang === 'id' ? 'Ambang harian' : 'Daily cutoff'}: ${formatNumber(m.cutoff, lang, 5)}`}
                            className="absolute top-0 bottom-0 w-0.5 bg-white/85"
                            style={{ left: `${cutoffPct}%` }}
                          />
                        </div>

                        <div
                          className="tabular-nums mt-1 flex justify-between text-[10px]"
                          style={{ color: '#94A3B8' }}
                        >
                          <span>
                            {lang === 'id' ? 'Ambang' : 'Cutoff'} {formatNumber(m.cutoff, lang, 3)}
                          </span>
                          <span>
                            {lang === 'id' ? 'Jatah 10%' : '10% quota'}:{' '}
                            {(m.key === 'V2' ? night.pick_V2_10 : night.pick_V1_B_10) === 1
                              ? lang === 'id'
                                ? 'Terpilih'
                                : 'Picked'
                              : lang === 'id'
                                ? 'Tidak'
                                : 'No'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Subtle Inspector Link (Single secondary action — no duplicate Reveal button) */}
                <div>
                  <button
                    type="button"
                    onClick={() => onSelectDate(night.date)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#CBD5E1] underline decoration-dotted underline-offset-4 transition-colors hover:text-white"
                  >
                    <span>
                      {lang === 'id' ? 'Inspeksi detail malam' : 'Inspect full night record'}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Specular Vertical / Horizontal Divider */}
              <div
                aria-hidden="true"
                className="hidden w-px lg:block"
                style={{
                  background:
                    'linear-gradient(180deg, transparent, rgba(255, 255, 255, 0.22), transparent)',
                }}
              />
              <div
                aria-hidden="true"
                className="h-px w-full lg:hidden"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.22), transparent)',
                }}
              />

              {/* Right Panel: Watch the Line + Frosted Drag/Click Curtain */}
              <div className="relative flex flex-col justify-between">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="text-[10px] font-semibold uppercase tracking-[0.18em]"
                    style={{ color: '#94A3B8' }}
                  >
                    {lang === 'id'
                      ? 'Verifikasi Malam · 22.00–05.00 WIB'
                      : 'Night Verification · 22:00–05:00 WIB'}
                  </span>
                  <span className="tabular-nums text-[11px]" style={{ color: '#CBD5E1' }}>
                    P90 {formatNumber(night.threshold, lang, 3)}
                  </span>
                </div>

                {/* SVG Stage (dimmed preview behind curtain before reveal, full luminous wave after reveal) */}
                <div className="relative">
                  <svg
                    viewBox={`0 0 ${chart.width} ${chart.height}`}
                    className="w-full overflow-visible"
                    role="img"
                    aria-label={
                      revealed
                        ? lang === 'id'
                          ? `Kurva THI per jam pada ${formatDate(night.date, lang, 'long')}`
                          : `Hourly nighttime THI curve on ${formatDate(night.date, lang, 'long')}`
                        : lang === 'id'
                          ? 'Pratinjau kisi verifikasi malam tertutup tirai kaca'
                          : 'Veiled preview of nocturnal verification grid'
                    }
                  >
                    <defs>
                      <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FF8A4C" stopOpacity="0.44" />
                        <stop offset="65%" stopColor="#6BA6FF" stopOpacity="0.14" />
                        <stop offset="100%" stopColor="#070C17" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id={lineGradId} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#6BA6FF" />
                        <stop offset="55%" stopColor="#FF8A4C" />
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

                    {chart.yTicks.map((tick) => {
                      const y = chart.yScale(tick);
                      return (
                        <g key={tick}>
                          <line
                            x1={chart.margin.left}
                            x2={chart.width - chart.margin.right}
                            y1={y}
                            y2={y}
                            stroke="rgba(255, 255, 255, 0.08)"
                            strokeWidth={1}
                          />
                          <text
                            x={chart.margin.left - 8}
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

                    {/* Haloed P90 Threshold Line */}
                    <line
                      x1={chart.margin.left}
                      x2={chart.width - chart.margin.right}
                      y1={chart.thresholdY}
                      y2={chart.thresholdY}
                      stroke="rgba(248, 113, 113, 0.25)"
                      strokeWidth={5}
                    />
                    <line
                      x1={chart.margin.left}
                      x2={chart.width - chart.margin.right}
                      y1={chart.thresholdY}
                      y2={chart.thresholdY}
                      stroke="#F87171"
                      strokeWidth={1.4}
                      strokeDasharray="5 4"
                    />
                    <text
                      x={chart.margin.left + 4}
                      y={chart.thresholdLabelY}
                      textAnchor="start"
                      fontSize={9.5}
                      fontWeight={600}
                      fontFamily="var(--font-mono)"
                      fill="#FCA5A5"
                    >
                      P90 · {formatNumber(night.threshold, lang, 2)}
                    </text>

                    {revealed && (
                      <>
                        {/* Missing slot vertical gap guides */}
                        {gridPoints.map((pt) => {
                          if (pt.slot !== null) {
                            return null;
                          }
                          const x = chart.xScale(pt.index);
                          return (
                            <g key={`gap-${pt.hour}`}>
                              <line
                                x1={x}
                                x2={x}
                                y1={chart.margin.top}
                                y2={chart.baselineY}
                                stroke="rgba(148, 163, 184, 0.45)"
                                strokeWidth={1}
                                strokeDasharray="2 4"
                              />
                              <circle
                                cx={x}
                                cy={chart.baselineY - 6}
                                r={3}
                                fill="#070C17"
                                stroke="#94A3B8"
                                strokeWidth={1.3}
                              />
                            </g>
                          );
                        })}

                        {/* Smooth Luminous Area Gradient */}
                        {chart.areaD && (
                          <path
                            d={chart.areaD}
                            fill={`url(#${areaGradId})`}
                            style={{
                              opacity: strokeDrawn ? 1 : 0,
                              transition: shouldReduceMotion ? 'none' : 'opacity 480ms ease-out',
                            }}
                          />
                        )}

                        {/* Smooth Uninterpolated Animated Wave Stroke */}
                        {chart.pathD && (
                          <path
                            d={chart.pathD}
                            pathLength={1}
                            fill="none"
                            stroke={`url(#${lineGradId})`}
                            strokeWidth={2.75}
                            strokeLinecap="round"
                            strokeDasharray="1"
                            strokeDashoffset={strokeDrawn ? 0 : 1}
                            filter={`url(#${glowFilterId})`}
                            style={{
                              transition: shouldReduceMotion
                                ? 'none'
                                : 'stroke-dashoffset 680ms ease-out',
                            }}
                          />
                        )}

                        {/* Interactive Scrub Dots */}
                        {gridPoints.map((pt) => {
                          const x = chart.xScale(pt.index);
                          const y = pt.slot ? chart.yScale(pt.slot.heat) : null;
                          const above = pt.slot !== null && pt.slot.heat > night.threshold;
                          const isHovered = hoveredHour === pt.hour;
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
                              onMouseEnter={() => setHoveredHour(pt.hour)}
                              onMouseLeave={() => setHoveredHour(null)}
                              onFocus={() => setHoveredHour(pt.hour)}
                            >
                              <rect
                                x={x - 16}
                                y={chart.margin.top}
                                width={32}
                                height={chart.baselineY - chart.margin.top + 20}
                                fill="transparent"
                              />
                              <text
                                x={x}
                                y={chart.height - 8}
                                textAnchor="middle"
                                fontSize={10}
                                fontFamily="var(--font-mono)"
                                fill={isHovered ? '#F4F1EA' : '#94A3B8'}
                              >
                                {String(pt.hour).padStart(2, '0')}
                              </text>
                              {pt.slot && y !== null && (
                                <circle
                                  cx={x}
                                  cy={y}
                                  r={isHovered ? 5.2 : 3.8}
                                  fill={above ? '#F87171' : ridgeColor}
                                  stroke="#070C17"
                                  strokeWidth={1.5}
                                >
                                  <title>
                                    {`${pt.label} · THI ${formatNumber(pt.slot.heat, lang, 2)} · T ${formatNumber(pt.slot.t, lang, 1)}°C · Td ${formatNumber(pt.slot.td, lang, 1)}°C (${pt.slot.t_type})`}
                                  </title>
                                </circle>
                              )}
                            </g>
                          );
                        })}
                      </>
                    )}

                    {!revealed &&
                      gridPoints.map((pt) => (
                        <text
                          key={`veiled-x-${pt.hour}`}
                          x={chart.xScale(pt.index)}
                          y={chart.height - 8}
                          textAnchor="middle"
                          fontSize={10}
                          fontFamily="var(--font-mono)"
                          fill="#64748B"
                        >
                          {String(pt.hour).padStart(2, '0')}
                        </text>
                      ))}
                  </svg>

                  {/* Sleek Frosted Refractive Glass Curtain Overlay (Click OR Swipe Right to Reveal) */}
                  <AnimatePresence>
                    {!revealed && (
                      <motion.div
                        initial={{ opacity: 1 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 48 }}
                        transition={{ duration: 0.28, ease: 'easeOut' }}
                        className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl backdrop-blur-md"
                        style={{
                          background:
                            'linear-gradient(145deg, rgba(10, 15, 28, 0.56), rgba(6, 10, 20, 0.72))',
                          border: '1px solid rgba(255, 255, 255, 0.14)',
                        }}
                      >
                        <motion.button
                          type="button"
                          drag={shouldReduceMotion ? false : 'x'}
                          dragConstraints={{ left: 0, right: 80 }}
                          dragElastic={0.18}
                          dragSnapToOrigin
                          onDragEnd={handleCurtainDragEnd}
                          whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
                          whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                          onClick={() => setRevealed(true)}
                          className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border px-5 py-2.5 text-xs font-semibold backdrop-blur-xl"
                          style={{
                            background:
                              'linear-gradient(135deg, rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0.08))',
                            borderColor: 'rgba(255, 255, 255, 0.34)',
                            color: '#F4F1EA',
                            boxShadow:
                              '0 12px 32px -8px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
                          }}
                        >
                          <span>
                            {lang === 'id'
                              ? 'Buka Verifikasi 22.00–05.00'
                              : 'Reveal 22:00–05:00 Verification'}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </motion.button>
                        <span className="mt-2 text-[10px]" style={{ color: '#94A3B8' }}>
                          {lang === 'id'
                            ? 'Klik atau geser ke kanan untuk membuka'
                            : 'Click or swipe right to reveal'}
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Revealed Verdict Footer Strip (Borderless, clean specular divider) */}
                {revealed && (
                  <>
                    {night.n_hours < 8 && (
                      <div className="mt-2 flex items-start gap-2 text-[11px] text-amber-300">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{COPY[lang].inspector.missingSlotsWarning}</span>
                      </div>
                    )}

                    <div
                      className="my-3 h-px w-full"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent)',
                      }}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-center gap-4">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider" style={{ color: '#94A3B8' }}>
                            {lang === 'id' ? 'THI Aktual' : 'Actual THI'}
                          </span>
                          <div
                            className="tabular-nums text-sm font-semibold"
                            style={{ color: night.onset === 1 ? '#FCA5A5' : '#F4F1EA' }}
                          >
                            {night.target !== null
                              ? formatNumber(night.target, lang, 2)
                              : `${formatInt(night.n_hours, lang)}/8`}
                          </div>
                        </div>

                        {(['V2', 'V1_B'] as const).map((key) => {
                          const sig = key === 'V2' ? night.signal_V2 : night.signal_V1_B;
                          const pill = getVerdictPill(night, sig, lang);
                          return (
                            <div key={key}>
                              <div className="text-[10px]" style={{ color: '#94A3B8' }}>
                                {getModelLabel(key, lang, 'short')}
                              </div>
                              <span
                                className="mt-0.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                                style={{ background: pill.bg, color: pill.color }}
                              >
                                {pill.label}
                              </span>
                            </div>
                          );
                        })}

                        {activeHoverPoint?.slot && (
                          <span className="tabular-nums text-[11px]" style={{ color: '#CBD5E1' }}>
                            {activeHoverPoint.label} · {formatNumber(activeHoverPoint.slot.heat, lang, 2)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setRevealed(false)}
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] text-[#CBD5E1] transition-colors hover:bg-white/10"
                        style={{ borderColor: 'rgba(255, 255, 255, 0.16)' }}
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>{lang === 'id' ? 'Tutup kembali' : 'Hide'}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </ChartCard>
  );
}
