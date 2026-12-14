import { useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Activity, Compass, FileSearch, Radio, ShieldCheck } from 'lucide-react';
import { COPY } from '../../lib/i18n';
import type {
  Lang,
  MetaPayload,
  ScopeId,
  ScopePayload,
  Theme,
  WorkbenchTab,
} from '../../types/research';
import { AllocationBreakdownChart } from './AllocationBreakdownChart';
import { BootstrapForestPlot } from './BootstrapForestPlot';
import { CalibrationReliabilityPlot } from './CalibrationReliabilityPlot';
import { DevelopmentValidationChart } from './DevelopmentValidationChart';
import { MethodologyReproducibilityPanel } from './MethodologyReproducibilityPanel';
import { NightsExplorerTable } from './NightsExplorerTable';
import { PairedDivergenceScatter } from './PairedDivergenceScatter';
import { RidgeCoefficientsChart } from './RidgeCoefficientsChart';
import { SourceAudit413Chart } from './SourceAudit413Chart';

export interface WorkbenchViewProps {
  activeTab: WorkbenchTab;
  onTabChange: (tab: WorkbenchTab) => void;
  scope: ScopeId;
  scopeData: ScopePayload;
  meta: MetaPayload;
  lang: Lang;
  theme: Theme;
  onSelectDate: (date: string) => void;
}

const WORKBENCH_TABS: readonly WorkbenchTab[] = [
  'explorer',
  'evaluation',
  'predictors',
  'audit',
];

function TabIcon({ tab }: { tab: WorkbenchTab }) {
  switch (tab) {
    case 'explorer':
      return <Compass className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'evaluation':
      return <Activity className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'predictors':
      return <FileSearch className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
    case 'audit':
      return <ShieldCheck className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />;
  }
}

export function WorkbenchView({
  activeTab,
  onTabChange,
  scope,
  scopeData,
  meta,
  lang,
  theme,
  onSelectDate,
}: WorkbenchViewProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const shouldReduceMotion = useReducedMotion();
  const t = COPY[lang];
  const wb = t.workbench;
  const scopeMeta = t.scopeRibbon.scopes[scope];

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 28 };

  const handleTabKeyDown = (event: React.KeyboardEvent, index: number) => {
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIdx = (index + 1) % WORKBENCH_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIdx = (index - 1 + WORKBENCH_TABS.length) % WORKBENCH_TABS.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = WORKBENCH_TABS.length - 1;
    }
    if (nextIdx !== null) {
      event.preventDefault();
      const targetTab = WORKBENCH_TABS[nextIdx];
      if (targetTab) {
        onTabChange(targetTab);
        tabRefs.current[nextIdx]?.focus();
      }
    }
  };

  const activeMeta = wb.tabs[activeTab];
  const scopeDotColor =
    scope === 'sensitivity' ? 'var(--color-warning)' : 'var(--color-muted-data)';

  return (
    <div className="space-y-6 pb-24 md:pb-8">
      {/* Compact Optical Glass Observatory Header with Bespoke Silk Mist Backdrop */}
      <section
        aria-label={t.nav.workbench}
        className="optical-glass-slab relative overflow-hidden rounded-[24px] p-5 sm:p-6"
      >
        {/* Subtle Refractive Atmosphere Silk Mist Backdrop */}
        <img
          src="./assets/atmosphere-silk-mist.png"
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${
            theme === 'dark' ? 'opacity-50' : 'opacity-[0.14]'
          }`}
          style={{
            maskImage:
              'radial-gradient(ellipse 85% 95% at 78% 45%, rgba(0,0,0,1) 18%, rgba(0,0,0,0.35) 60%, transparent 95%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 85% 95% at 78% 45%, rgba(0,0,0,1) 18%, rgba(0,0,0,0.35) 60%, transparent 95%)',
          }}
        />

        <div className="relative z-10 space-y-4">
          {/* Observatory Lockup + Scope Status */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em]"
                style={{ color: 'var(--ink-muted)' }}
              >
                <Radio className="h-3.5 w-3.5" style={{ color: 'var(--color-model-ridge)' }} aria-hidden="true" />
                <span>{t.brand.studio} · Workbench</span>
              </span>

              <span aria-hidden="true" style={{ color: 'var(--border-strong)' }}>
                ·
              </span>

              <span className="tabular-nums text-xs" style={{ color: 'var(--ink-secondary)' }}>
                6°07&apos;S · 106°39&apos;E · IDU096749-1
              </span>
            </div>

            <div className="optical-glass-pill inline-flex items-center gap-2 px-3 py-1 text-[11px] font-medium">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: scopeDotColor,
                  boxShadow: scope === 'sensitivity' ? `0 0 8px ${scopeDotColor}` : 'none',
                }}
              />
              <span style={{ color: 'var(--ink-primary)' }}>{scopeMeta.name}</span>
              <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                ({scopeMeta.shortCount})
              </span>
            </div>
          </div>

          {/* Stretchy Elastic 4-Tab Bar */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label={t.nav.workbench}
              className="optical-glass-pill inline-flex max-w-full flex-wrap items-center gap-1 p-1 sm:flex-nowrap"
            >
              {WORKBENCH_TABS.map((tabKey, idx) => {
                const isSelected = activeTab === tabKey;
                return (
                  <motion.button
                    key={tabKey}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    id={`workbench-tab-${tabKey}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`workbench-panel-${tabKey}`}
                    tabIndex={isSelected ? 0 : -1}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    onClick={() => onTabChange(tabKey)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className="relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      color: isSelected ? 'var(--ink-primary)' : 'var(--ink-muted)',
                    }}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="workbench-tab-pill"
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
                    <TabIcon tab={tabKey} />
                    <span className="relative z-10 whitespace-nowrap">
                      {wb.tabs[tabKey].label}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className="specular-divider" />

          <p className="max-w-3xl text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
            {activeMeta.description}
          </p>
        </div>
      </section>

      {/* Active Tab Panel */}
      <div
        id={`workbench-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`workbench-tab-${activeTab}`}
        className="space-y-6"
      >
        {activeTab === 'explorer' && (
          <>
            <PairedDivergenceScatter
              scope={scope}
              scopeData={scopeData}
              lang={lang}
              theme={theme}
              onSelectDate={onSelectDate}
            />
            <NightsExplorerTable
              scope={scope}
              scopeData={scopeData}
              lang={lang}
              onSelectDate={onSelectDate}
            />
          </>
        )}

        {activeTab === 'evaluation' && (
          <>
            <CalibrationReliabilityPlot
              scope={scope}
              scopeData={scopeData}
              lang={lang}
              theme={theme}
            />
            <BootstrapForestPlot
              scope={scope}
              scopeData={scopeData}
              lang={lang}
              theme={theme}
            />
          </>
        )}

        {activeTab === 'predictors' && (
          <>
            <AllocationBreakdownChart
              scope={scope}
              scopeData={scopeData}
              meta={meta}
              lang={lang}
              theme={theme}
            />
            <RidgeCoefficientsChart
              scope={scope}
              meta={meta}
              lang={lang}
              theme={theme}
            />
            <DevelopmentValidationChart
              scope={scope}
              meta={meta}
              lang={lang}
              theme={theme}
            />
          </>
        )}

        {activeTab === 'audit' && (
          <>
            <SourceAudit413Chart
              scope={scope}
              scopeData={scopeData}
              meta={meta}
              lang={lang}
              theme={theme}
              onSelectDate={onSelectDate}
            />
            <MethodologyReproducibilityPanel
              scope={scope}
              scopeData={scopeData}
              meta={meta}
              lang={lang}
            />
          </>
        )}
      </div>
    </div>
  );
}
