import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Archive, BookOpen, FlaskConical, Info, Moon, Sun } from 'lucide-react';
import { COPY } from '../../lib/i18n';
import type { AppMode, Lang, ScopeId, Theme } from '../../types/research';

export interface MastheadNavProps {
  mode: AppMode;
  lang: Lang;
  theme: Theme;
  scope?: ScopeId;
  onModeChange: (mode: AppMode) => void;
  onLangChange: (lang: Lang) => void;
  onThemeChange: (theme: Theme) => void;
  onScopeChange?: (scope: ScopeId) => void;
  onBrandClick?: () => void;
}

export function MastheadNav({
  mode,
  lang,
  theme,
  scope,
  onModeChange,
  onLangChange,
  onThemeChange,
  onScopeChange,
  onBrandClick,
}: MastheadNavProps) {
  const t = COPY[lang];
  const shouldReduceMotion = useReducedMotion();
  const [infoOpen, setInfoOpen] = useState(false);
  const infoWrapperRef = useRef<HTMLDivElement | null>(null);
  const infoPopoverId = useId();

  useEffect(() => {
    if (!infoOpen) {
      return;
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (infoWrapperRef.current && !infoWrapperRef.current.contains(event.target as Node)) {
        setInfoOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setInfoOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [infoOpen]);

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 30 };

  const handleBrandAction = () => {
    onBrandClick?.();
    if (typeof window !== 'undefined') {
      window.scrollTo({
        top: 0,
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
      });
    }
  };

  return (
    <header className="sticky top-3 z-40 mx-auto w-full max-w-6xl px-3 sm:px-4">
      <a href="#main-content" className="skip-link">
        {t.nav.skipToContent}
      </a>

      <nav
        aria-label={t.nav.modeLabel}
        className="optical-glass-nav relative flex h-14 items-center justify-between gap-2 rounded-full px-3.5 sm:px-4"
        style={{ color: 'var(--ink-primary)' }}
      >
        {/* Left: Compact Editorial Lockup */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={handleBrandAction}
            className="group inline-flex shrink-0 items-baseline gap-1 whitespace-nowrap rounded-full px-1.5 py-1 text-left transition-opacity hover:opacity-85"
          >
            <span className="text-sm font-semibold tracking-tight sm:text-base">Malam</span>
            <span className="font-editorial text-base font-semibold italic tracking-tight sm:text-lg">
              Gerah
              <span style={{ color: 'var(--color-model-ridge)' }}>.</span>
            </span>
          </button>

          <span
            aria-hidden="true"
            className="hidden h-3.5 w-px xl:inline-block"
            style={{ backgroundColor: 'var(--border-strong)' }}
          />

          <span
            className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] xl:inline"
            style={{ color: 'var(--ink-muted)' }}
          >
            {t.brand.studio}
          </span>
        </div>

        {/* Center: Stretchy Elastic Mode Segmented Control + Integrated Scope Pill */}
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          <div
            role="group"
            aria-label={t.nav.modeLabel}
            className="optical-glass-pill hidden shrink-0 items-center p-1 md:inline-flex"
          >
            {(
              [
                { id: 'monograph', label: t.nav.monograph, Icon: BookOpen },
                { id: 'workbench', label: t.nav.workbench, Icon: FlaskConical },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onModeChange(id)}
                  className="relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1 text-xs font-medium transition-colors"
                  style={{
                    color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-mode-pill"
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
                  <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Desktop Integrated Scope Pill Toggle (>= lg; md/mobile use StickyScopeRibbon cleanly) */}
          {scope && onScopeChange && (
            <div
              role="group"
              aria-label={t.scopeRibbon.label}
              className="optical-glass-pill hidden shrink-0 items-center p-1 lg:inline-flex"
            >
              {(['sensitivity', 'strict'] as const).map((id) => {
                const active = scope === id;
                const dotColor =
                  id === 'sensitivity' ? 'var(--color-warning)' : 'var(--color-muted-data)';
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onScopeChange(id)}
                    className="relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors"
                    style={{
                      color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                    }}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-scope-pill"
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
                    <span
                      aria-hidden="true"
                      className="relative z-10 h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: dotColor,
                        boxShadow: active ? `0 0 8px ${dotColor}` : 'none',
                      }}
                    />
                    <span className="tabular-nums relative z-10 font-sans">
                      {t.scopeRibbon.scopes[id].compactLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Info Popover + ID|EN Optical Pill + Animated Theme Switch */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Compact Info Popover */}
          <div ref={infoWrapperRef} className="relative">
            <button
              type="button"
              aria-label={t.nav.infoLabel}
              aria-expanded={infoOpen}
              aria-controls={infoPopoverId}
              onClick={() => setInfoOpen((prev) => !prev)}
              className="optical-glass-pill inline-flex h-8 w-8 items-center justify-center transition-opacity hover:opacity-90"
              style={{
                color: infoOpen ? 'var(--ink-primary)' : 'var(--ink-muted)',
              }}
            >
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <AnimatePresence>
              {infoOpen && (
                <motion.div
                  id={infoPopoverId}
                  role="dialog"
                  aria-label={t.nav.infoLabel}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.16 }}
                  className="optical-glass-sheet absolute right-0 top-full z-50 mt-2.5 w-72 rounded-2xl p-3.5 text-xs sm:w-80"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Archive
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: 'var(--color-model-ridge)' }}
                      aria-hidden="true"
                    />
                    <span>{t.brand.historicalBadge}</span>
                  </div>
                  <p className="mt-1.5 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {t.brand.historicalTooltip}
                  </p>
                  <div className="specular-divider my-2.5" />
                  <p className="leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {t.scopeRibbon.nonAdditivity}
                  </p>
                  <p className="mt-1.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    {t.brand.stationLabel}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Language Toggle Pill */}
          <div
            role="group"
            aria-label={t.nav.langLabel}
            className="optical-glass-pill inline-flex p-0.5"
          >
            {(['id', 'en'] as const).map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onLangChange(code)}
                  className="relative rounded-full px-2 py-1 text-[11px] font-semibold uppercase tracking-wider transition-colors"
                  style={{
                    color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-lang-pill"
                      transition={springTransition}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: 'var(--glass-pill-active-bg)',
                        boxShadow: 'var(--glass-pill-active-shadow)',
                      }}
                    />
                  )}
                  <span className="relative z-10">{code}</span>
                </button>
              );
            })}
          </div>

          {/* Animated Theme Toggle Pill */}
          <button
            type="button"
            aria-label={`${t.nav.themeLabel}: ${theme === 'dark' ? t.nav.dark : t.nav.light}`}
            aria-pressed={theme === 'dark'}
            onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
            className="optical-glass-pill inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 text-[11px] font-medium transition-colors"
            style={{ color: 'var(--ink-primary)' }}
          >
            <AnimatePresence mode="wait" initial={false}>
              {theme === 'dark' ? (
                <motion.span
                  key="moon"
                  initial={shouldReduceMotion ? false : { rotate: -30, opacity: 0, scale: 0.75 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={shouldReduceMotion ? undefined : { rotate: 30, opacity: 0, scale: 0.75 }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center gap-1"
                >
                  <Moon className="h-3.5 w-3.5" style={{ color: 'var(--color-model-l2)' }} aria-hidden="true" />
                  <span className="hidden sm:inline">{t.nav.dark}</span>
                </motion.span>
              ) : (
                <motion.span
                  key="sun"
                  initial={shouldReduceMotion ? false : { rotate: 30, opacity: 0, scale: 0.75 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={shouldReduceMotion ? undefined : { rotate: -30, opacity: 0, scale: 0.75 }}
                  transition={{ duration: 0.16 }}
                  className="inline-flex items-center gap-1"
                >
                  <Sun className="h-3.5 w-3.5" style={{ color: 'var(--color-model-ridge)' }} aria-hidden="true" />
                  <span className="hidden sm:inline">{t.nav.light}</span>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </nav>
    </header>
  );
}
