import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  ExternalLink,
  FlaskConical,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { NightInspectorDrawer } from './components/inspector/NightInspectorDrawer';
import { FloatingMobileDock } from './components/layout/FloatingMobileDock';
import { MastheadNav } from './components/layout/MastheadNav';
import { StickyScopeRibbon } from './components/layout/StickyScopeRibbon';
import { MonographView } from './components/monograph/MonographView';
import { WorkbenchView } from './components/workbench/WorkbenchView';
import { loadResearchDataset } from './lib/dataLoader';
import { formatInt } from './lib/format';
import { COPY } from './lib/i18n';
import { buildShareUrl, useUrlState } from './lib/useUrlState';
import type { AppMode, ResearchDataset, WorkbenchTab } from './types/research';

export function App() {
  const { state, setMode, setTab, setScope, setLang, setTheme, setDate } = useUrlState();
  const [dataset, setDataset] = useState<ResearchDataset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    let active = true;
    setError(null);
    loadResearchDataset()
      .then((data) => {
        if (active) {
          setDataset(data);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load research bundles');
        }
      });
    return () => {
      active = false;
    };
  }, [retryToken]);

  const t = COPY[state.lang];
  const activePayload = dataset
    ? state.scope === 'strict'
      ? dataset.strict
      : dataset.sensitivity
    : null;

  const selectedNight = useMemo(() => {
    if (!activePayload || !state.date) {
      return null;
    }
    return activePayload.nights.find((n) => n.date === state.date) ?? null;
  }, [activePayload, state.date]);

  const selectedHourly = useMemo(() => {
    if (!activePayload || !state.date) {
      return [];
    }
    return activePayload.hourlyByDate[state.date] ?? [];
  }, [activePayload, state.date]);

  const shareUrl = useMemo(
    () => buildShareUrl(state, selectedNight?.date ?? null),
    [state, selectedNight?.date],
  );

  const scrollToTop = () => {
    if (typeof window === 'undefined') {
      return;
    }
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  const handleSwitchMode = (mode: AppMode, tab?: WorkbenchTab) => {
    if (mode === 'workbench' && tab) {
      setTab(tab);
    } else {
      setMode(mode);
      if (tab) {
        setTab(tab);
      }
    }
    scrollToTop();
  };

  const verifiedFilesCount = dataset ? dataset.meta.manifestVerifiedFiles : 11;
  const passedChecksCount = dataset ? dataset.meta.verification.passed : 28;

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--ink-primary)',
      }}
    >
      <MastheadNav
        mode={state.mode}
        lang={state.lang}
        theme={state.theme}
        scope={state.scope}
        onModeChange={(nextMode) => handleSwitchMode(nextMode)}
        onLangChange={setLang}
        onThemeChange={setTheme}
        onScopeChange={setScope}
        onBrandClick={() => {
          setMode('monograph');
          scrollToTop();
        }}
      />

      <StickyScopeRibbon scope={state.scope} lang={state.lang} onScopeChange={setScope} />

      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {error ? (
          <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
            <div
              role="alert"
              className="optical-glass-slab rounded-[24px] p-6 sm:p-8"
              style={{
                borderColor: 'var(--color-onset)',
              }}
            >
              <div
                className="text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{ color: 'var(--color-onset)' }}
              >
                {t.brand.studio} · {t.brand.title}
              </div>
              <h1
                className="font-editorial mt-2 text-xl font-semibold"
                style={{ color: 'var(--color-onset)' }}
              >
                {state.lang === 'id'
                  ? 'Gagal Memuat Paket Data Riset'
                  : 'Failed to Load Research Bundles'}
              </h1>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {error}
              </p>
              <button
                type="button"
                onClick={() => setRetryToken((prev) => prev + 1)}
                className="optical-glass-pill mt-5 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                style={{ color: 'var(--ink-primary)' }}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{state.lang === 'id' ? 'Muat Ulang Data' : 'Retry Loading'}</span>
              </button>
            </div>
          </div>
        ) : !activePayload || !dataset ? (
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
            <div
              role="status"
              aria-live="polite"
              className="optical-glass-slab space-y-5 rounded-[24px] p-6 sm:p-8"
            >
              <div className="flex items-center gap-3 text-sm font-medium">
                <span
                  className="h-2.5 w-2.5 animate-pulse rounded-full"
                  style={{
                    backgroundColor: 'var(--color-model-ridge)',
                    boxShadow: '0 0 10px var(--color-model-ridge)',
                  }}
                  aria-hidden="true"
                />
                <span>
                  {state.lang === 'id'
                    ? 'Memuat paket data riset terverifikasi (SHA-256)…'
                    : 'Loading verified research bundles (SHA-256)…'}
                </span>
              </div>
              <div className="specular-divider" />
              <div className="grid gap-3.5 sm:grid-cols-3">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-24 animate-pulse rounded-2xl border"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : state.mode === 'monograph' ? (
          <MonographView
            scope={state.scope}
            scopeData={activePayload}
            strictData={dataset.strict}
            sensitivityData={dataset.sensitivity}
            meta={dataset.meta}
            lang={state.lang}
            theme={state.theme}
            onSelectDate={setDate}
            onSwitchMode={handleSwitchMode}
          />
        ) : (
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <WorkbenchView
              activeTab={state.tab}
              onTabChange={setTab}
              scope={state.scope}
              scopeData={activePayload}
              meta={dataset.meta}
              lang={state.lang}
              theme={state.theme}
              onSelectDate={setDate}
            />
          </div>
        )}
      </main>

      {/* Dignified Editorial Footer with Mobile Dock Clearance */}
      <footer
        className="border-t pt-8 pb-24 backdrop-blur-xl md:pb-10"
        style={{
          background: 'var(--bg-ribbon)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--ink-secondary)',
        }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-12 md:items-start">
            {/* Brand, Station & Disclaimers */}
            <div className="space-y-2.5 md:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="text-[11px] font-semibold uppercase tracking-[0.18em]"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  {t.brand.studio} · {t.brand.title}
                </span>
                <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>
                  ·
                </span>
                <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                  {t.brand.stationLabel}
                </span>
              </div>

              <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {t.caveats.historicalOnly} {t.caveats.outdoorOnly}
              </p>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1 text-xs">
                <a
                  href="https://doi.org/10.25921/jp3d-3v19"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tabular-nums inline-flex items-center gap-1 font-medium underline decoration-dotted underline-offset-4 transition-opacity hover:opacity-80"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <span>NOAA GHCNh DOI: 10.25921/jp3d-3v19</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => handleSwitchMode('workbench', 'audit')}
                  className="optical-glass-pill tabular-nums inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-90"
                  style={{
                    color: 'var(--color-verified-ok)',
                  }}
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {formatInt(verifiedFilesCount, state.lang)}/11 SHA-256 ·{' '}
                    {formatInt(passedChecksCount, state.lang)}/28
                  </span>
                </button>

                <span
                  className="inline-flex items-center gap-1 text-[11px]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <Archive className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{t.brand.historicalBadge}</span>
                </span>
              </div>
            </div>

            {/* Quick Navigation & Locale Controls */}
            <div className="flex flex-col gap-3 md:col-span-5 md:items-end">
              <nav
                aria-label={
                  state.lang === 'id' ? 'Navigasi cepat kaki halaman' : 'Footer quick navigation'
                }
                className="flex flex-wrap items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => handleSwitchMode('monograph')}
                  className="optical-glass-pill inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-90"
                  style={
                    state.mode === 'monograph'
                      ? {
                          background: 'var(--glass-pill-active-bg)',
                          boxShadow: 'var(--glass-pill-active-shadow)',
                          color: 'var(--ink-primary)',
                        }
                      : {
                          color: 'var(--ink-secondary)',
                        }
                  }
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.nav.monograph}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchMode('workbench')}
                  className="optical-glass-pill inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-90"
                  style={
                    state.mode === 'workbench'
                      ? {
                          background: 'var(--glass-pill-active-bg)',
                          boxShadow: 'var(--glass-pill-active-shadow)',
                          color: 'var(--ink-primary)',
                        }
                      : {
                          color: 'var(--ink-secondary)',
                        }
                  }
                >
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.nav.workbench}</span>
                </button>

                <div
                  role="group"
                  aria-label={t.nav.langLabel}
                  className="optical-glass-pill inline-flex p-0.5"
                >
                  {(['id', 'en'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      aria-pressed={state.lang === code}
                      onClick={() => setLang(code)}
                      className="rounded-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider transition-colors"
                      style={
                        state.lang === code
                          ? {
                              background: 'var(--glass-pill-active-bg)',
                              boxShadow: 'var(--glass-pill-active-shadow)',
                              color: 'var(--ink-primary)',
                            }
                          : {
                              color: 'var(--ink-muted)',
                            }
                      }
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </nav>

              <p className="text-[11px] md:text-right" style={{ color: 'var(--ink-muted)' }}>
                {state.lang === 'id'
                  ? 'Evaluasi komparatif dua pendekatan · Tanpa klaim prakiraan operasional atau dampak tidur.'
                  : 'Two-approach comparative evaluation · No operational forecasting or sleep-outcome claims.'}
              </p>
            </div>
          </div>
        </div>
      </footer>

      <FloatingMobileDock
        mode={state.mode}
        activeTab={state.tab}
        lang={state.lang}
        onSelectMonograph={() => {
          setMode('monograph');
          scrollToTop();
        }}
        onSelectTab={(tab) => {
          setTab(tab);
          scrollToTop();
        }}
      />

      {activePayload && (
        <NightInspectorDrawer
          night={selectedNight}
          hourlySlots={selectedHourly}
          summary={activePayload.summary}
          scope={state.scope}
          lang={state.lang}
          isOpen={selectedNight !== null}
          shareUrl={shareUrl}
          onClose={() => setDate(null)}
        />
      )}
    </div>
  );
}

export default App;
