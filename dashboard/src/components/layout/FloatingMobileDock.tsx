import { motion, useReducedMotion } from 'framer-motion';
import { Activity, BookOpen, CalendarDays, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { COPY } from '../../lib/i18n';
import type { AppMode, Lang, WorkbenchTab } from '../../types/research';

export interface FloatingMobileDockProps {
  mode: AppMode;
  activeTab: WorkbenchTab;
  lang: Lang;
  onSelectMonograph: () => void;
  onSelectTab: (tab: WorkbenchTab) => void;
}

type DockItemId = 'monograph' | WorkbenchTab;

export function FloatingMobileDock({
  mode,
  activeTab,
  lang,
  onSelectMonograph,
  onSelectTab,
}: FloatingMobileDockProps) {
  const t = COPY[lang].nav;
  const shouldReduceMotion = useReducedMotion();

  const items: Array<{
    id: DockItemId;
    label: string;
    Icon: typeof BookOpen;
    active: boolean;
    onPress: () => void;
  }> = [
    {
      id: 'monograph',
      label: t.dock.monograph,
      Icon: BookOpen,
      active: mode === 'monograph',
      onPress: onSelectMonograph,
    },
    {
      id: 'explorer',
      label: t.dock.explorer,
      Icon: CalendarDays,
      active: mode === 'workbench' && activeTab === 'explorer',
      onPress: () => onSelectTab('explorer'),
    },
    {
      id: 'evaluation',
      label: t.dock.evaluation,
      Icon: Activity,
      active: mode === 'workbench' && activeTab === 'evaluation',
      onPress: () => onSelectTab('evaluation'),
    },
    {
      id: 'predictors',
      label: t.dock.predictors,
      Icon: SlidersHorizontal,
      active: mode === 'workbench' && activeTab === 'predictors',
      onPress: () => onSelectTab('predictors'),
    },
    {
      id: 'audit',
      label: t.dock.audit,
      Icon: ShieldCheck,
      active: mode === 'workbench' && activeTab === 'audit',
      onPress: () => onSelectTab('audit'),
    },
  ];

  return (
    <nav
      aria-label={t.dockLabel}
      className="fixed inset-x-3 bottom-3 z-40 md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="optical-glass-nav flex items-center justify-around rounded-[24px] px-1.5 py-1.5 shadow-2xl">
        {items.map(({ id, label, Icon, active, onPress }) => (
          <motion.button
            key={id}
            type="button"
            aria-pressed={active}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
            onClick={onPress}
            className="relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[18px] px-1 py-1.5 text-[10px] font-medium transition-colors"
            style={{
              color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
            }}
          >
            {active && (
              <motion.span
                layoutId="mobile-dock-pill"
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 420, damping: 30 }
                }
                aria-hidden="true"
                className="absolute inset-0 rounded-[18px]"
                style={{
                  background: 'var(--glass-pill-active-bg)',
                  boxShadow: 'var(--glass-pill-active-shadow)',
                  borderTop: '1px solid var(--border-specular)',
                }}
              />
            )}
            <Icon
              className="relative z-10 h-4 w-4 shrink-0"
              style={active ? { color: 'var(--color-model-ridge)' } : undefined}
              aria-hidden="true"
            />
            <span className="relative z-10 truncate">{label}</span>
          </motion.button>
        ))}
      </div>
    </nav>
  );
}
