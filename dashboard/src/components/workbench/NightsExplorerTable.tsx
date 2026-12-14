import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  formatDate,
  formatInt,
  formatMonthName,
  formatNumber,
  formatSignedDelta,
} from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type { Lang, NightRecord, ScopeId, ScopePayload } from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface NightsExplorerTableProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  lang: Lang;
  onSelectDate: (date: string) => void;
}

type QuickLensId =
  | 'all'
  | 'verified'
  | 'onset'
  | 'ridge_only'
  | 'l2_only'
  | 'both_signal'
  | 'false_alarm'
  | 'afterHot'
  | 'ineligible';

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
const PAGE_SIZE = 25;

function getStatusDisplay(night: NightRecord, lang: Lang) {
  const s = COPY[lang].inspector.statuses;
  if (!night.inputs) {
    return {
      label: lang === 'id' ? 'Masukan Kosong' : 'Missing Inputs',
      full: s.missingInputs,
      dotColor: 'var(--color-muted-data)',
      textColor: 'var(--ink-muted)',
      glow: false,
    };
  }
  if (!night.risk) {
    return {
      label: lang === 'id' ? 'Lanjutan Episode' : 'After Hot Night',
      full: s.afterHotNight,
      dotColor: 'var(--color-muted-data)',
      textColor: 'var(--ink-secondary)',
      glow: false,
    };
  }
  if (!night.verified) {
    return {
      label: lang === 'id' ? 'Target Kosong' : 'Unverified Target',
      full: s.unverifiedTarget,
      dotColor: 'var(--color-warning)',
      textColor: 'var(--color-warning)',
      glow: false,
    };
  }
  if (night.onset === 1) {
    return {
      label: lang === 'id' ? 'Awal Episode' : 'Actual Onset',
      full: s.onset,
      dotColor: 'var(--color-onset)',
      textColor: 'var(--color-onset)',
      glow: true,
    };
  }
  const triggeredFp = night.signal_V1_B === 1 || night.signal_V2 === 1;
  if (triggeredFp) {
    return {
      label: lang === 'id' ? 'Biasa · Alarm Keliru' : 'Ordinary · False Alarm',
      full: s.verifiedOrdinary,
      dotColor: 'var(--color-fp)',
      textColor: 'var(--color-fp)',
      glow: true,
    };
  }
  return {
    label: lang === 'id' ? 'Terverifikasi Biasa' : 'Verified Ordinary',
    full: s.verifiedOrdinary,
    dotColor: 'var(--color-verified-ok)',
    textColor: 'var(--color-verified-ok)',
    glow: false,
  };
}

function matchesLens(night: NightRecord, lens: QuickLensId): boolean {
  switch (lens) {
    case 'all':
      return true;
    case 'verified':
      return night.verified;
    case 'onset':
      return night.verified && night.onset === 1;
    case 'afterHot':
      return night.inputs && !night.risk;
    case 'ineligible':
      return !night.inputs || (night.risk && !night.verified);
    case 'ridge_only':
      return night.verified && night.signal_V2 === 1 && night.signal_V1_B !== 1;
    case 'l2_only':
      return night.verified && night.signal_V1_B === 1 && night.signal_V2 !== 1;
    case 'both_signal':
      return night.verified && night.signal_V1_B === 1 && night.signal_V2 === 1;
    case 'false_alarm':
      return (
        night.verified &&
        night.onset === 0 &&
        (night.signal_V1_B === 1 || night.signal_V2 === 1)
      );
  }
}

export function NightsExplorerTable({
  scope,
  scopeData,
  lang,
  onSelectDate,
}: NightsExplorerTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [lens, setLens] = useState<QuickLensId>('all');
  const [monthMenuOpen, setMonthMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [page, setPage] = useState(1);

  const monthWrapRef = useRef<HTMLDivElement | null>(null);
  const moreWrapRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 28 };

  useEffect(() => {
    const handlePointer = (event: MouseEvent) => {
      if (monthWrapRef.current && !monthWrapRef.current.contains(event.target as Node)) {
        setMonthMenuOpen(false);
      }
      if (moreWrapRef.current && !moreWrapRef.current.contains(event.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMonthMenuOpen(false);
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointer);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const t = COPY[lang].workbench;
  const l2Short = getModelLabel('V1_B', lang, 'short');
  const ridgeShort = getModelLabel('V2', lang, 'short');

  const counts = useMemo(() => {
    let verified = 0;
    let onset = 0;
    let ridgeOnly = 0;
    let l2Only = 0;
    let bothSig = 0;
    let falseAlarm = 0;
    let afterHot = 0;
    let ineligible = 0;
    for (const n of scopeData.nights) {
      if (n.verified) {
        verified += 1;
        if (n.onset === 1) onset += 1;
        const s1 = n.signal_V1_B === 1;
        const s2 = n.signal_V2 === 1;
        if (s2 && !s1) ridgeOnly += 1;
        if (s1 && !s2) l2Only += 1;
        if (s1 && s2) bothSig += 1;
        if (n.onset === 0 && (s1 || s2)) falseAlarm += 1;
      } else if (n.inputs && !n.risk) {
        afterHot += 1;
      } else {
        ineligible += 1;
      }
    }
    return {
      all: scopeData.nights.length,
      verified,
      onset,
      ridgeOnly,
      l2Only,
      bothSig,
      falseAlarm,
      afterHot,
      ineligible,
    };
  }, [scopeData.nights]);

  const primaryPills: Array<{ id: QuickLensId; label: string; count: number }> = [
    { id: 'all', label: lang === 'id' ? 'Semua' : 'All', count: counts.all },
    { id: 'verified', label: lang === 'id' ? 'Terverifikasi' : 'Verified', count: counts.verified },
    { id: 'onset', label: lang === 'id' ? 'Awal Episode' : 'Onsets', count: counts.onset },
    { id: 'ridge_only', label: lang === 'id' ? `Hanya ${ridgeShort}` : `${ridgeShort} Only`, count: counts.ridgeOnly },
    { id: 'l2_only', label: lang === 'id' ? `Hanya ${l2Short}` : `${l2Short} Only`, count: counts.l2Only },
  ];

  const secondaryPills: Array<{ id: QuickLensId; label: string; count: number }> = [
    { id: 'both_signal', label: lang === 'id' ? 'Sepakat Sinyal' : 'Both Signal', count: counts.bothSig },
    { id: 'false_alarm', label: lang === 'id' ? 'Alarm Keliru' : 'False Alarms', count: counts.falseAlarm },
    { id: 'afterHot', label: lang === 'id' ? 'Lanjutan Episode' : 'After Hot Night', count: counts.afterHot },
    { id: 'ineligible', label: lang === 'id' ? 'Tidak Layak / Kosong' : 'Ineligible / Missing', count: counts.ineligible },
  ];

  const filteredNights = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return scopeData.nights.filter((night) => {
      if (monthFilter !== 'all') {
        const monthPart = night.date.slice(5, 7);
        if (monthPart !== monthFilter) return false;
      }
      if (!matchesLens(night, lens)) return false;
      if (query) {
        const formattedLong = formatDate(night.date, lang, 'long').toLowerCase();
        if (!night.date.includes(query) && !formattedLong.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [scopeData.nights, monthFilter, lens, searchQuery, lang]);

  const totalPages = Math.max(1, Math.ceil(filteredNights.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const visibleRows = useMemo(() => {
    if (showAll) return filteredNights;
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredNights.slice(start, start + PAGE_SIZE);
  }, [filteredNights, showAll, safePage]);

  const hasActiveFilter =
    searchQuery.trim() !== '' || monthFilter !== 'all' || lens !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setMonthFilter('all');
    setLens('all');
    setPage(1);
    setShowAll(false);
  };

  const activeMonthLabel =
    monthFilter === 'all'
      ? t.filters.monthAll
      : `${formatMonthName(Number(monthFilter), lang, false)} 2026`;

  const isSecondaryLens = secondaryPills.some((p) => p.id === lens);

  return (
    <ChartCard
      figureNumber="02"
      title={
        lang === 'id'
          ? 'Penjelajah Kalender Keputusan Sore (334 Tanggal)'
          : 'Afternoon Decision Calendar Explorer (334 Dates)'
      }
      subtitle={
        lang === 'id'
          ? 'Telusuri seluruh tanggal 1 Jan–30 Nov 2026 termasuk malam lanjutan episode, target belum lengkap, dan baris masukan hilang.'
          : 'Browse every calendar date from Jan 1 to Nov 30, 2026 including post-hot continuations, incomplete targets, and missing-input rows.'
      }
      scope={scope}
      lang={lang}
      sourceNote={`${COPY[lang].brand.stationLabel} · ${formatInt(scopeData.nights.length, lang)} ${lang === 'id' ? 'baris kalender' : 'calendar rows'}`}
      footerNote={
        <span className="tabular-nums">
          {lang === 'id'
            ? `Menampilkan ${formatInt(visibleRows.length, lang)} dari ${formatInt(filteredNights.length, lang)} baris cocok`
            : `Showing ${formatInt(visibleRows.length, lang)} of ${formatInt(filteredNights.length, lang)} matching rows`}
        </span>
      }
      headerAction={
        hasActiveFilter ? (
          <button
            type="button"
            onClick={resetFilters}
            className="optical-glass-pill inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium transition-opacity hover:opacity-85"
            style={{ color: 'var(--ink-primary)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'id' ? 'Atur ulang' : 'Reset'}</span>
          </button>
        ) : undefined
      }
    >
      {/* Sleek Raycast/Linear Filter Bar */}
      <div className="mb-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Sleek Optical Glass Pill Search */}
          <div className="optical-glass-pill relative flex min-w-[200px] flex-1 items-center px-3 py-1.5 sm:max-w-xs">
            <Search
              className="mr-2 h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--ink-muted)' }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              aria-label={lang === 'id' ? 'Cari tanggal (YYYY-MM-DD)' : 'Search date (YYYY-MM-DD)'}
              placeholder={lang === 'id' ? 'Cari tanggal (2026-10-01)…' : 'Search date (2026-10-01)…'}
              className="tabular-nums w-full bg-transparent text-xs focus:outline-none"
              style={{ color: 'var(--ink-primary)' }}
            />
          </div>

          {/* Custom Optical Glass Month Selector Popover */}
          <div ref={monthWrapRef} className="relative">
            <button
              type="button"
              aria-expanded={monthMenuOpen}
              aria-haspopup="listbox"
              onClick={() => {
                setMonthMenuOpen((o) => !o);
                setMoreMenuOpen(false);
              }}
              className="optical-glass-pill inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-90"
              style={{
                color: monthFilter !== 'all' ? 'var(--color-warning)' : 'var(--ink-primary)',
                borderColor: monthFilter !== 'all' ? 'var(--color-warning)' : undefined,
              }}
            >
              <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{activeMonthLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
            </button>

            <AnimatePresence>
              {monthMenuOpen && (
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  role="listbox"
                  aria-label={t.filters.monthLabel}
                  className="optical-glass-sheet absolute left-0 z-30 mt-2 w-52 rounded-2xl p-1.5"
                >
                  <button
                    type="button"
                    role="option"
                    aria-selected={monthFilter === 'all'}
                    onClick={() => {
                      setMonthFilter('all');
                      setPage(1);
                      setMonthMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs font-medium transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                    style={{
                      color: monthFilter === 'all' ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                      backgroundColor: monthFilter === 'all' ? 'var(--bg-subtle)' : 'transparent',
                    }}
                  >
                    <span>{t.filters.monthAll}</span>
                  </button>
                  <div className="specular-divider my-1" />
                  <div className="grid grid-cols-2 gap-0.5">
                    {MONTHS.map((m) => {
                      const val = String(m).padStart(2, '0');
                      const selected = monthFilter === val;
                      return (
                        <button
                          key={m}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setMonthFilter(val);
                            setPage(1);
                            setMonthMenuOpen(false);
                          }}
                          className="rounded-lg px-2.5 py-1 text-left text-xs transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                          style={{
                            color: selected ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                            backgroundColor: selected ? 'var(--bg-subtle)' : 'transparent',
                            fontWeight: selected ? 600 : 400,
                          }}
                        >
                          {formatMonthName(m, lang, true)}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Secondary Status / Agreement Filter Popover */}
          <div ref={moreWrapRef} className="relative">
            <button
              type="button"
              aria-expanded={moreMenuOpen}
              onClick={() => {
                setMoreMenuOpen((o) => !o);
                setMonthMenuOpen(false);
              }}
              className="optical-glass-pill inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-90"
              style={{
                color: isSecondaryLens ? 'var(--ink-primary)' : 'var(--ink-secondary)',
              }}
            >
              <span>
                {isSecondaryLens
                  ? secondaryPills.find((p) => p.id === lens)?.label
                  : lang === 'id'
                    ? 'Status lainnya'
                    : 'More statuses'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
            </button>

            <AnimatePresence>
              {moreMenuOpen && (
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="optical-glass-sheet absolute right-0 z-30 mt-2 w-60 rounded-2xl p-1.5 sm:left-0 sm:right-auto"
                >
                  {secondaryPills.map((sp) => {
                    const selected = lens === sp.id;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          setLens(sp.id);
                          setPage(1);
                          setMoreMenuOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                        style={{
                          color: selected ? 'var(--ink-primary)' : 'var(--ink-secondary)',
                          backgroundColor: selected ? 'var(--bg-subtle)' : 'transparent',
                          fontWeight: selected ? 600 : 400,
                        }}
                      >
                        <span>{sp.label}</span>
                        <span className="tabular-nums text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                          {formatInt(sp.count, lang)}
                        </span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Stretchy Elastic Quick Lens Pills */}
        <div
          role="group"
          aria-label={t.filters.outcomeLabel}
          className="optical-glass-pill inline-flex max-w-full flex-wrap items-center gap-1 p-1"
        >
          {primaryPills.map((pill) => {
            const active = lens === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setLens(pill.id);
                  setPage(1);
                }}
                className="relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors"
                style={{
                  color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="explorer-filter-pill"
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
                <span className="relative z-10">{pill.label}</span>
                <span
                  className="tabular-nums relative z-10 text-[10.5px]"
                  style={{ color: active ? 'var(--ink-secondary)' : 'var(--ink-muted)' }}
                >
                  {formatInt(pill.count, lang)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Whisper-Quiet Non-Rerank Notice When Month Filter Is Active */}
      {monthFilter !== 'all' && (
        <div
          role="note"
          className="mb-3 flex items-start gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--color-warning-bg)',
            color: 'var(--color-warning)',
          }}
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <div>
            <span className="font-semibold">{t.filters.monthFilterWarning}</span>{' '}
            <span className="opacity-90">
              {lang === 'id'
                ? 'Kolom Jatah 10% tetap mencerminkan peringkat periode penuh Jan–Nov.'
                : 'The 10% Budget column remains anchored to full-period Jan–Nov retrospective ranks.'}
            </span>
          </div>
        </div>
      )}

      {/* Raycast / Linear-Grade Borderless Hairline Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] border-collapse text-left text-xs">
          <thead>
            <tr
              className="border-b text-[11px] uppercase tracking-wider"
              style={{
                borderColor: 'var(--border-hairline)',
                color: 'var(--ink-muted)',
              }}
            >
              <th scope="col" className="py-2.5 pr-3 font-semibold">
                {t.columns.date}
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                {t.columns.status}
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                16:00 T / Td
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                {lang === 'id' ? 'Margin D−1' : 'D−1 Margin'}
              </th>
              <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                {lang === 'id' ? 'THI Malam / P90' : 'Night THI / P90'}
              </th>
              <th
                scope="col"
                className="px-3 py-2.5 text-right font-semibold"
                style={{ color: getModelColor('V1_B') }}
              >
                {l2Short}
              </th>
              <th
                scope="col"
                className="px-3 py-2.5 text-right font-semibold"
                style={{ color: getModelColor('V2') }}
              >
                {ridgeShort}
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                {t.columns.signals}
              </th>
              <th scope="col" className="py-2.5 pl-3 font-semibold">
                {t.columns.picks}
              </th>
            </tr>
          </thead>

          <tbody>
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center">
                  <p className="text-sm font-medium" style={{ color: 'var(--ink-primary)' }}>
                    {lang === 'id'
                      ? 'Tidak ada tanggal yang cocok dengan kombinasi filter saat ini.'
                      : 'No calendar dates match the current filter combination.'}
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="optical-glass-pill mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{lang === 'id' ? 'Atur ulang semua filter' : 'Reset all filters'}</span>
                  </button>
                </td>
              </tr>
            ) : (
              visibleRows.map((night) => {
                const status = getStatusDisplay(night, lang);
                const d1Margin =
                  night.previous !== null ? night.previous - night.prev_threshold : null;
                const sigL2 = night.signal_V1_B === 1;
                const sigRidge = night.signal_V2 === 1;
                const pickL2 = night.pick_V1_B_10 === 1;
                const pickRidge = night.pick_V2_10 === 1;

                return (
                  <tr
                    key={night.date}
                    onClick={() => onSelectDate(night.date)}
                    className="cursor-pointer border-b transition-colors last:border-b-0 hover:bg-black/[0.025] dark:hover:bg-white/[0.03]"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <th scope="row" className="py-2.5 pr-3 font-medium">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDate(night.date);
                        }}
                        className="tabular-nums text-left font-semibold underline-offset-4 hover:underline"
                        style={{ color: 'var(--ink-primary)' }}
                      >
                        {night.date}
                      </button>
                      <div className="text-[10px] font-normal" style={{ color: 'var(--ink-muted)' }}>
                        {formatDate(night.date, lang, 'short')}
                      </div>
                    </th>

                    <td className="px-3 py-2.5">
                      <span
                        title={status.full}
                        className="inline-flex items-center gap-1.5 text-[11px] font-medium whitespace-nowrap"
                        style={{ color: status.textColor }}
                      >
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor: status.dotColor,
                            boxShadow: status.glow ? `0 0 8px ${status.dotColor}` : 'none',
                          }}
                        />
                        <span>{status.label}</span>
                      </span>
                    </td>

                    <td className="tabular-nums px-3 py-2.5 text-right whitespace-nowrap">
                      {night.afternoon_t !== null && night.afternoon_td !== null
                        ? `${formatNumber(night.afternoon_t, lang, 1)} / ${formatNumber(night.afternoon_td, lang, 1)}°`
                        : '—'}
                    </td>

                    <td
                      className="tabular-nums px-3 py-2.5 text-right whitespace-nowrap"
                      style={{
                        color:
                          d1Margin !== null && d1Margin > 0
                            ? 'var(--color-onset)'
                            : 'var(--ink-secondary)',
                      }}
                    >
                      {formatSignedDelta(d1Margin, lang, 2)}
                    </td>

                    <td className="tabular-nums px-3 py-2.5 text-right whitespace-nowrap">
                      {night.target !== null ? (
                        <span>
                          <span
                            className="font-semibold"
                            style={{
                              color:
                                night.hot === 1 ? 'var(--color-onset)' : 'var(--ink-primary)',
                            }}
                          >
                            {formatNumber(night.target, lang, 2)}
                          </span>{' '}
                          <span style={{ color: 'var(--ink-muted)' }}>
                            / {formatNumber(night.threshold, lang, 2)}
                          </span>
                        </span>
                      ) : (
                        <span style={{ color: 'var(--ink-muted)' }}>
                          — ({formatInt(night.n_hours, lang)}/8)
                        </span>
                      )}
                    </td>

                    <td className="tabular-nums px-3 py-2.5 text-right font-medium">
                      {formatNumber(night.V1_B, lang, 3)}
                    </td>

                    <td className="tabular-nums px-3 py-2.5 text-right font-medium">
                      {formatNumber(night.V2, lang, 3)}
                    </td>

                    <td className="px-3 py-2.5">
                      {night.signal_V1_B === null && night.signal_V2 === null ? (
                        <span style={{ color: 'var(--ink-muted)' }}>—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {sigL2 && (
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                              style={{
                                backgroundColor: 'var(--bg-subtle)',
                                color: getModelColor('V1_B'),
                              }}
                            >
                              {l2Short}
                            </span>
                          )}
                          {sigRidge && (
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                              style={{
                                backgroundColor: 'var(--bg-subtle)',
                                color: getModelColor('V2'),
                              }}
                            >
                              {ridgeShort}
                            </span>
                          )}
                          {!sigL2 && !sigRidge && (
                            <span className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                              {lang === 'id' ? 'Tenang' : 'Calm'}
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="py-2.5 pl-3">
                      {night.pick_V1_B_10 === null && night.pick_V2_10 === null ? (
                        <span style={{ color: 'var(--ink-muted)' }}>—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {pickL2 && (
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                              style={{
                                backgroundColor: 'var(--color-verified-ok-bg)',
                                color: getModelColor('V1_B'),
                              }}
                            >
                              {l2Short}
                            </span>
                          )}
                          {pickRidge && (
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                              style={{
                                backgroundColor: 'var(--color-verified-ok-bg)',
                                color: getModelColor('V2'),
                              }}
                            >
                              {ridgeShort}
                            </span>
                          )}
                          {!pickL2 && !pickRidge && (
                            <span className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                              —
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination & Show All Controls */}
      {filteredNights.length > PAGE_SIZE && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            {!showAll && (
              <>
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="optical-glass-pill inline-flex items-center gap-1 px-3 py-1 font-medium disabled:opacity-40"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'id' ? 'Sebelumnya' : 'Prev'}</span>
                </button>
                <span className="tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                  {lang === 'id'
                    ? `Hal. ${formatInt(safePage, lang)} / ${formatInt(totalPages, lang)}`
                    : `Page ${formatInt(safePage, lang)} / ${formatInt(totalPages, lang)}`}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="optical-glass-pill inline-flex items-center gap-1 px-3 py-1 font-medium disabled:opacity-40"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <span>{lang === 'id' ? 'Berikutnya' : 'Next'}</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="optical-glass-pill px-3 py-1 font-medium transition-opacity hover:opacity-85"
            style={{ color: 'var(--ink-secondary)' }}
          >
            {showAll
              ? lang === 'id'
                ? 'Kembali ke halaman (25 baris)'
                : 'Paginate (25 rows)'
              : lang === 'id'
                ? `Tampilkan semua (${formatInt(filteredNights.length, lang)})`
                : `Show all (${formatInt(filteredNights.length, lang)})`}
          </button>
        </div>
      )}
    </ChartCard>
  );
}
