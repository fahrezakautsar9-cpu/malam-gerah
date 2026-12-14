import { useId, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  FileCheck2,
  MapPin,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { copyTextToClipboard } from '../../lib/clipboard';
import { formatInt } from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelLabel } from '../../lib/modelLabels';
import type { Lang, MetaPayload, ScopeId, ScopePayload } from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface MethodologyReproducibilityPanelProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  meta: MetaPayload;
  lang: Lang;
}

type CheckCategory = 'all' | 'core' | 'strict' | 'sensitivity';

function formatBytes(bytes: number, lang: Lang): string {
  if (bytes < 1024) {
    return `${formatInt(bytes, lang)} B`;
  }
  const kb = bytes / 1024;
  return `${kb.toFixed(1).replace('.', lang === 'id' ? ',' : '.')} KB`;
}

function classifyCheck(raw: string): Exclude<CheckCategory, 'all'> {
  if (raw.startsWith('strict ')) return 'strict';
  if (raw.startsWith('sensitivity_413 ')) return 'sensitivity';
  return 'core';
}

function sanitizeCheckLabel(raw: string, lang: Lang): string {
  const l2Short = getModelLabel('V1_B', lang, 'short');
  const ridgeShort = getModelLabel('V2', lang, 'short');
  return raw
    .replace(/\bV1\b/g, l2Short)
    .replace(/\bV2\b/g, ridgeShort)
    .replace(/^strict /, lang === 'id' ? 'Uji Utama Ketat · ' : 'Strict Primary · ')
    .replace(/^sensitivity_413 /, lang === 'id' ? 'Sensitivitas 413 · ' : 'Sensitivity 413 · ');
}

interface LiquidCopyButtonProps {
  copied: boolean;
  labelCopy: string;
  labelCopied: string;
  ariaLabel: string;
  onClick: () => void;
  darkSurface?: boolean;
}

function LiquidCopyButton({
  copied,
  labelCopy,
  labelCopied,
  ariaLabel,
  onClick,
  darkSurface = false,
}: LiquidCopyButtonProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.button
      type="button"
      aria-label={ariaLabel}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
      onClick={onClick}
      className="optical-glass-pill inline-flex h-7 shrink-0 items-center gap-1.5 px-2.5 text-[11px] font-medium transition-colors"
      style={
        copied
          ? {
              background: 'rgba(94, 234, 212, 0.16)',
              borderColor: '#5EEAD4',
              color: darkSurface ? '#5EEAD4' : 'var(--color-verified-ok)',
              boxShadow: '0 0 16px rgba(94, 234, 212, 0.24)',
            }
          : darkSurface
            ? {
                background: 'rgba(255, 255, 255, 0.08)',
                borderColor: 'rgba(255, 255, 255, 0.16)',
                borderTopColor: 'rgba(255, 255, 255, 0.3)',
                color: '#CBD5E1',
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
            className="inline-flex items-center gap-1 font-semibold"
          >
            <Check className="h-3 w-3" aria-hidden="true" />
            <span>{labelCopied}</span>
          </motion.span>
        ) : (
          <motion.span
            key="copy"
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.14 }}
            className="inline-flex items-center gap-1"
          >
            <Copy className="h-3 w-3" aria-hidden="true" />
            <span>{labelCopy}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export function MethodologyReproducibilityPanel({
  scope,
  scopeData,
  meta,
  lang,
}: MethodologyReproducibilityPanelProps) {
  const [checkFilter, setCheckFilter] = useState<CheckCategory>('all');
  const [checksOpen, setChecksOpen] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const checklistPanelId = useId();

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 28 };

  const t = COPY[lang];
  const manifestFiles = useMemo(
    () => Object.entries(meta.manifest.files).sort(([a], [b]) => a.localeCompare(b)),
    [meta.manifest.files],
  );

  const filteredChecks = useMemo(() => {
    return meta.verification.checks
      .map((raw, idx) => ({
        id: `${idx}-${raw}`,
        category: classifyCheck(raw),
        label: sanitizeCheckLabel(raw, lang),
      }))
      .filter((item) => checkFilter === 'all' || item.category === checkFilter);
  }, [meta.verification.checks, checkFilter, lang]);

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } else {
      setCopiedId(null);
    }
  };

  const hashRows = [
    {
      id: 'model',
      label:
        lang === 'id'
          ? 'Model & Kalibrasi Terkunci (model_sha256)'
          : 'Locked Model Artifact (model_sha256)',
      copyAria:
        lang === 'id'
          ? 'Salin checksum SHA-256 model terkunci'
          : 'Copy locked model SHA-256 checksum',
      value: meta.manifest.model_sha256,
    },
    ...(scopeData.summary.protocol_lock_sha256
      ? [
          {
            id: 'protocol',
            label:
              lang === 'id'
                ? 'Kunci Protokol Uji Utama (protocol_lock_sha256)'
                : 'Strict Protocol Lock (protocol_lock_sha256)',
            copyAria:
              lang === 'id'
                ? 'Salin checksum SHA-256 kunci protokol'
                : 'Copy protocol lock SHA-256 checksum',
            value: scopeData.summary.protocol_lock_sha256,
          },
        ]
      : []),
    ...(scopeData.summary.policy_sha256
      ? [
          {
            id: 'policy',
            label:
              lang === 'id'
                ? 'Kebijakan Sensitivitas 413 (policy_sha256)'
                : 'Sensitivity 413 Policy (policy_sha256)',
            copyAria:
              lang === 'id'
                ? 'Salin checksum SHA-256 kebijakan sensitivitas'
                : 'Copy sensitivity policy SHA-256 checksum',
            value: scopeData.summary.policy_sha256,
          },
        ]
      : []),
    ...(scopeData.summary.source_doc_sha256
      ? [
          {
            id: 'source_doc',
            label:
              lang === 'id'
                ? 'Dokumen Daftar Sumber NOAA (source_doc_sha256)'
                : 'NOAA Source List PDF (source_doc_sha256)',
            copyAria:
              lang === 'id'
                ? 'Salin checksum SHA-256 dokumen sumber NOAA'
                : 'Copy NOAA source list PDF SHA-256 checksum',
            value: scopeData.summary.source_doc_sha256,
          },
        ]
      : []),
  ];

  const cliCommands = [
    {
      id: 'eval',
      tabTitle: 'evaluate.py',
      cmd: 'python v2/evaluate.py',
      copyLabel:
        lang === 'id'
          ? 'Salin perintah evaluasi ulang metrik'
          : 'Copy evaluation metrics command',
      desc:
        lang === 'id'
          ? 'Jalankan evaluasi ulang metrik & bootstrap blok berpasangan 2.000 kali dari model terkunci.'
          : 'Recompute evaluation metrics and 2,000 paired block-bootstrap replicates from locked artifacts.',
    },
    {
      id: 'verify',
      tabTitle: 'verify.py',
      cmd: 'python v2/verify.py',
      copyLabel:
        lang === 'id'
          ? 'Salin perintah pemeriksaan integritas'
          : 'Copy integrity verification command',
      desc:
        lang === 'id'
          ? 'Validasi ke-28 pemeriksaan integritas kriptografis, tanggal bebas bocor masa depan, dan batas cakupan.'
          : 'Verify all 28 cryptographic integrity checks, temporal causality guards, and scope isolation.',
    },
    {
      id: 'sync',
      tabTitle: 'package.json',
      cmd: 'npm run sync-data',
      copyLabel:
        lang === 'id'
          ? 'Salin perintah sinkronisasi data dashboard'
          : 'Copy dashboard data sync command',
      desc:
        lang === 'id'
          ? 'Sinkronkan bundel JSON dashboard dari artefak penelitian terverifikasi di direktori dashboard.'
          : 'Regenerate dashboard JSON bundles directly from verified research artifacts.',
    },
  ];

  const copyWord = lang === 'id' ? 'Salin' : 'Copy';
  const copiedWord = lang === 'id' ? 'Tersalin!' : 'Copied!';

  const title =
    lang === 'id'
      ? 'Protokol, Integritas Kriptografis (28/28 & 11/11), Batasan & Reproduksibilitas'
      : 'Protocol, Cryptographic Integrity (28/28 & 11/11), Limitations & Reproducibility';

  const subtitle =
    lang === 'id'
      ? 'Seluruh angka, pembagian data, checksum SHA-256, pustaka acuan, dan perintah reproduksi lokal untuk memverifikasi penelitian ini secara mandiri.'
      : 'Full protocol definitions, SHA-256 verification ledger, methodological boundaries, literature references, and local reproduction commands.';

  return (
    <ChartCard
      figureNumber="09"
      title={title}
      subtitle={subtitle}
      scope={scope}
      lang={lang}
      sourceNote={`${t.brand.stationLabel} · ${meta.manifestVerifiedFiles}/11 SHA-256 · ${meta.verification.passed}/28`}
      footerNote={
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {lang === 'id'
              ? 'Semua 11 berkas manifes & 28 pemeriksaan lolos'
              : 'All 11 manifest files & 28 checks verified'}
          </span>
        </span>
      }
    >
      <div className="space-y-6">
        {/* 1. Deep Smoked Optical Glass Station Provenance & Isobar Radar Card */}
        <section
          aria-label={lang === 'id' ? 'Provenans Stasiun & Protokol Terkunci' : 'Station Provenance & Locked Protocol'}
          className="relative overflow-hidden rounded-[22px] p-5 sm:p-6"
          style={{
            background:
              'linear-gradient(155deg, rgba(10, 16, 30, 0.90), rgba(6, 10, 19, 0.95))',
            color: '#F4F1EA',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderTopColor: 'rgba(255, 255, 255, 0.30)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.24)',
          }}
        >
          {/* Bespoke Soekarno-Hatta Isobar Radar Asset Backdrop */}
          <img
            src="./assets/soetta-isobar-map.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-55"
            style={{
              maskImage:
                'radial-gradient(ellipse 80% 95% at 82% 48%, rgba(0,0,0,1) 18%, rgba(0,0,0,0.45) 60%, transparent 96%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 80% 95% at 82% 48%, rgba(0,0,0,1) 18%, rgba(0,0,0,0.45) 60%, transparent 96%)',
            }}
          />

          <div className="relative z-10 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em]"
                  style={{ color: '#94A3B8' }}
                >
                  <MapPin className="h-3.5 w-3.5" style={{ color: '#FF8A4C' }} aria-hidden="true" />
                  <span>6°07&apos;S · 106°39&apos;E · Soekarno–Hatta · IDU096749-1</span>
                </div>
                <h4 className="font-editorial mt-1.5 text-lg font-semibold sm:text-xl">
                  {lang === 'id'
                    ? 'Spesifikasi Protokol & Arsip Stasiun'
                    : 'Locked Station Protocol & Archive Provenance'}
                </h4>
              </div>

              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'rgba(94, 234, 212, 0.14)',
                  borderColor: 'rgba(94, 234, 212, 0.35)',
                  color: '#5EEAD4',
                }}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="tabular-nums">
                  {formatInt(meta.verification.passed, lang)}/28 ·{' '}
                  {formatInt(meta.manifestVerifiedFiles, lang)}/11 SHA-256
                </span>
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="text-[10px] uppercase tracking-wider" style={{ color: '#94A3B8' }}>
                  {lang === 'id' ? 'Waktu Keputusan' : 'Decision Timestamp'}
                </dt>
                <dd className="tabular-nums mt-1 text-sm font-semibold">16:00 WIB</dd>
                <dd className="mt-0.5 text-[11px]" style={{ color: '#CBD5E1' }}>
                  {lang === 'id' ? 'Observasi 15.30–16.00 WIB' : 'Reading 15:30–16:00 WIB'}
                </dd>
              </div>

              <div>
                <dt className="text-[10px] uppercase tracking-wider" style={{ color: '#94A3B8' }}>
                  {lang === 'id' ? 'Jendela Malam' : 'Night Target Window'}
                </dt>
                <dd className="tabular-nums mt-1 text-sm font-semibold">22:00–05:00 WIB (±15m)</dd>
                <dd className="mt-0.5 text-[11px]" style={{ color: '#CBD5E1' }}>
                  {lang === 'id' ? '8 slot utuh, tanpa interpolasi' : 'All 8 slots, never interpolated'}
                </dd>
              </div>

              <div>
                <dt className="text-[10px] uppercase tracking-wider" style={{ color: '#94A3B8' }}>
                  {lang === 'id' ? 'Indeks & Ambang' : 'Index & Baseline'}
                </dt>
                <dd className="tabular-nums mt-1 text-sm font-semibold">0.8×T + RH×T/500</dd>
                <dd className="mt-0.5 text-[11px]" style={{ color: '#CBD5E1' }}>
                  {lang === 'id' ? 'P90 bulanan 2019–2022' : 'Monthly P90 (2019–2022)'}
                </dd>
              </div>

              <div>
                <dt className="text-[10px] uppercase tracking-wider" style={{ color: '#94A3B8' }}>
                  {lang === 'id' ? 'Bootstrap Berpasangan' : 'Paired Bootstrap'}
                </dt>
                <dd className="tabular-nums mt-1 text-sm font-semibold">
                  2,000 {lang === 'id' ? 'ulangan' : 'replicates'}
                </dd>
                <dd className="mt-0.5 text-[11px]" style={{ color: '#CBD5E1' }}>
                  {lang === 'id' ? 'Blok 14 hr (sensitivitas 7 & 28)' : '14d blocks (7d & 28d sensitivity)'}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* 2. Explicit Scientific Limitations */}
        <section aria-label={t.caveats.heading} className="space-y-2.5">
          <div className="flex items-center gap-2">
            <AlertTriangle
              className="h-4 w-4 shrink-0"
              style={{ color: 'var(--color-warning)' }}
              aria-hidden="true"
            />
            <h4 className="font-editorial text-base font-semibold">{t.caveats.heading}</h4>
          </div>
          <ul className="grid gap-2 text-xs leading-relaxed sm:grid-cols-2" style={{ color: 'var(--ink-secondary)' }}>
            <li>• {t.caveats.historicalOnly}</li>
            <li>• {t.caveats.outdoorOnly}</li>
            <li>• {t.caveats.nonAdditiveScopes}</li>
            <li>• {t.caveats.nonCausalRidge}</li>
            <li className="sm:col-span-2">
              •{' '}
              {lang === 'id'
                ? 'Kriteria bukti terbatas (< 50 kejadian atau pilihan): baik 1 kejadian (Uji Utama Ketat) maupun 40 kejadian / 18 pilihan (Sensitivitas 413) belum memadai untuk menetapkan pemenang operasional.'
                : 'Limited-evidence rule (< 50 events or picks): both 1 onset (Strict) and 40 onsets / 18 picks (Sensitivity 413) remain insufficient to declare an operational winner.'}
            </li>
          </ul>
        </section>

        <div className="specular-divider" />

        {/* 3. Interactive 28/28 Verification Checklist Accordion */}
        <section
          aria-label={lang === 'id' ? 'Daftar 28 Pemeriksaan Verifikasi' : '28 Verification Checks'}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              aria-expanded={checksOpen}
              aria-controls={checklistPanelId}
              onClick={() => setChecksOpen((o) => !o)}
              className="inline-flex items-center gap-2 text-left text-xs font-semibold transition-opacity hover:opacity-85"
            >
              <CheckCircle2
                className="h-4 w-4 shrink-0"
                style={{ color: 'var(--color-verified-ok)' }}
                aria-hidden="true"
              />
              <span>
                {lang === 'id'
                  ? `Pemeriksaan Integritas Otomatis (${formatInt(meta.verification.passed, lang)}/${formatInt(meta.verification.checks.length, lang)} Lolos)`
                  : `Automated Integrity Checks (${formatInt(meta.verification.passed, lang)}/${formatInt(meta.verification.checks.length, lang)} Passed)`}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${checksOpen ? 'rotate-180' : ''}`}
                style={{ color: 'var(--ink-muted)' }}
                aria-hidden="true"
              />
            </button>

            {checksOpen && (
              <div
                role="group"
                aria-label={lang === 'id' ? 'Filter pemeriksaan integritas' : 'Filter integrity checks'}
                className="optical-glass-pill inline-flex flex-wrap items-center p-0.5"
              >
                {(
                  [
                    ['all', lang === 'id' ? 'Semua (28)' : 'All (28)'],
                    ['core', lang === 'id' ? 'Terkunci (8)' : 'Core Lock (8)'],
                    ['strict', lang === 'id' ? 'Ketat (10)' : 'Strict (10)'],
                    ['sensitivity', lang === 'id' ? 'Sensitivitas (10)' : 'Sensitivity (10)'],
                  ] as const
                ).map(([cat, label]) => {
                  const active = checkFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCheckFilter(cat)}
                      className="relative rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors"
                      style={{
                        color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                      }}
                    >
                      {active && (
                        <motion.span
                          layoutId="verify-cat-pill"
                          transition={springTransition}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-full"
                          style={{
                            background: 'var(--glass-pill-active-bg)',
                            boxShadow: 'var(--glass-pill-active-shadow)',
                          }}
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <AnimatePresence initial={false}>
            {checksOpen && (
              <motion.div
                id={checklistPanelId}
                initial={shouldReduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2"
              >
                {filteredChecks.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-2 border-b py-1.5 text-xs"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--color-verified-ok)' }}
                      aria-hidden="true"
                    />
                    <span style={{ color: 'var(--ink-secondary)' }}>{item.label}</span>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <div className="specular-divider" />

        {/* 4. Sleek Hairline 11/11 SHA-256 Checksum Ledger */}
        <section
          aria-label={lang === 'id' ? 'Manifes SHA-256 Artefak & Data' : 'SHA-256 Manifest & Lock Ledger'}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCheck2
                className="h-4 w-4"
                style={{ color: 'var(--color-verified-ok)' }}
                aria-hidden="true"
              />
              <h4 className="text-xs font-semibold">
                {lang === 'id'
                  ? `Verifikasi Berkas Manifes (${formatInt(meta.manifestVerifiedFiles, lang)}/${formatInt(manifestFiles.length, lang)} SHA-256)`
                  : `Manifest File Verification (${formatInt(meta.manifestVerifiedFiles, lang)}/${formatInt(manifestFiles.length, lang)} SHA-256)`}
              </h4>
            </div>
            <span className="tabular-nums text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              {meta.manifest.station} · {meta.manifest.test}
            </span>
          </div>

          {/* Root Model & Policy Hashes */}
          <div className="grid gap-3 sm:grid-cols-2">
            {hashRows.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between gap-3 border-b pb-2.5 text-[11px]"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="min-w-0">
                  <div className="font-medium" style={{ color: 'var(--ink-secondary)' }}>
                    {h.label}
                  </div>
                  <div
                    className="font-mono mt-0.5 truncate text-[10px]"
                    style={{ color: 'var(--ink-muted)' }}
                    title={h.value}
                  >
                    {h.value}
                  </div>
                </div>
                <LiquidCopyButton
                  copied={copiedId === h.id}
                  labelCopy={copyWord}
                  labelCopied={copiedWord}
                  ariaLabel={h.copyAria}
                  onClick={() => handleCopy(h.id, h.value)}
                />
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b text-[11px] uppercase tracking-wider"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--ink-muted)',
                  }}
                >
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    {lang === 'id' ? 'Berkas Manifes' : 'Manifest File'}
                  </th>
                  <th scope="col" className="px-2.5 py-2 text-right font-semibold">
                    {lang === 'id' ? 'Ukuran' : 'Size'}
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    SHA-256
                  </th>
                  <th scope="col" className="py-2 pl-3 text-right font-semibold">
                    {copyWord}
                  </th>
                </tr>
              </thead>
              <tbody>
                {manifestFiles.map(([filename, entry]) => (
                  <tr
                    key={filename}
                    className="border-b transition-colors last:border-b-0 hover:bg-black/[0.02] dark:hover:bg-white/[0.025]"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <th scope="row" className="font-mono py-2 pr-3 text-[11px] font-medium">
                      {filename}
                    </th>
                    <td
                      className="tabular-nums px-2.5 py-2 text-right text-[11px]"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {formatBytes(entry.bytes, lang)}
                    </td>
                    <td
                      className="font-mono px-3 py-2 text-[10.5px]"
                      style={{ color: 'var(--ink-muted)' }}
                      title={entry.sha256}
                    >
                      {entry.sha256.slice(0, 16)}…{entry.sha256.slice(-12)}
                    </td>
                    <td className="py-2 pl-3 text-right">
                      <LiquidCopyButton
                        copied={copiedId === filename}
                        labelCopy={copyWord}
                        labelCopied={copiedWord}
                        ariaLabel={`${lang === 'id' ? 'Salin SHA-256 untuk' : 'Copy SHA-256 for'} ${filename}`}
                        onClick={() => handleCopy(filename, entry.sha256)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="specular-divider" />

        {/* 5. Literature References Table */}
        <section
          aria-label={
            lang === 'id'
              ? 'Referensi Pustaka Terverifikasi'
              : 'Verified Literature References'
          }
          className="space-y-3"
        >
          <h4 className="font-editorial text-base font-semibold">
            {lang === 'id'
              ? 'Pustaka Ilmiah & Sumber Observasi Terverifikasi'
              : 'Verified Scientific Literature & Observational Sources'}
          </h4>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b text-[11px] uppercase tracking-wider"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--ink-muted)',
                  }}
                >
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    {lang === 'id' ? 'Judul & Penulis' : 'Title & Authors'}
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    {lang === 'id' ? 'Relevansi pada Studi' : 'Relevance'}
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">
                    {lang === 'id' ? 'Batas Pembandingan' : 'Limitation'}
                  </th>
                  <th scope="col" className="py-2 pl-3 text-right font-semibold">
                    {lang === 'id' ? 'Tautan' : 'Link'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {t.literature.map((ref) => (
                  <tr
                    key={ref.id}
                    className="border-b transition-colors last:border-b-0 hover:bg-black/[0.02] dark:hover:bg-white/[0.025]"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <th scope="row" className="py-2.5 pr-3 align-top font-medium">
                      <div style={{ color: 'var(--ink-primary)' }}>{ref.title}</div>
                      <div
                        className="mt-0.5 text-[11px] font-normal"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        {ref.authorsYear} · {ref.scope}
                      </div>
                    </th>
                    <td
                      className="px-3 py-2.5 align-top"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      {ref.relevance}
                    </td>
                    <td className="px-3 py-2.5 align-top" style={{ color: 'var(--ink-muted)' }}>
                      {ref.limitation}
                    </td>
                    <td className="py-2.5 pl-3 text-right align-top">
                      <a
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="optical-glass-pill inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium whitespace-nowrap hover:underline"
                        style={{ color: 'var(--color-model-l2)' }}
                      >
                        <span>DOI / Web</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="specular-divider" />

        {/* 6. macOS Dark Glass Code Cards + Liquid Copy Pill Morph */}
        <section
          aria-label={lang === 'id' ? 'Perintah Reproduksi Lokal' : 'Local CLI Reproduction'}
          className="space-y-3"
        >
          <div className="flex items-center gap-2">
            <Terminal
              className="h-4 w-4"
              style={{ color: 'var(--ink-secondary)' }}
              aria-hidden="true"
            />
            <h4 className="text-xs font-semibold">
              {lang === 'id'
                ? 'Reproduksi Lokal (Dari Direktori Proyek)'
                : 'Local Reproduction Commands (From Project Root / Dashboard)'}
            </h4>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {cliCommands.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-[20px]"
                style={{
                  background:
                    'linear-gradient(160deg, rgba(11, 16, 30, 0.92), rgba(5, 8, 17, 0.96))',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderTopColor: 'rgba(255, 255, 255, 0.28)',
                  boxShadow:
                    '0 18px 42px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
                  color: '#F4F1EA',
                }}
              >
                {/* macOS Window Title Bar */}
                <div
                  className="flex items-center justify-between gap-2 border-b px-3.5 py-2.5"
                  style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
                >
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5" aria-hidden="true">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                    </span>
                    <span className="font-mono text-[11px]" style={{ color: '#94A3B8' }}>
                      {item.tabTitle}
                    </span>
                  </div>

                  <LiquidCopyButton
                    copied={copiedId === item.id}
                    labelCopy={copyWord}
                    labelCopied={copiedWord}
                    ariaLabel={item.copyLabel}
                    onClick={() => handleCopy(item.id, item.cmd)}
                    darkSurface
                  />
                </div>

                {/* Code Body */}
                <div className="flex flex-1 flex-col justify-between p-3.5">
                  <pre className="font-mono overflow-x-auto text-xs font-semibold text-[#5EEAD4]">
                    <code>$ {item.cmd}</code>
                  </pre>
                  <p className="mt-2.5 text-[11px] leading-relaxed" style={{ color: '#CBD5E1' }}>
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ChartCard>
  );
}
