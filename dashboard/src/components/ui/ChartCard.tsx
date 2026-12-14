import type { ReactNode } from 'react';
import { COPY } from '../../lib/i18n';
import type { Lang, ScopeId } from '../../types/research';
import {
  AccessibleDataToggle,
  type AccessibleTableColumn,
  type AccessibleTableRow,
} from './AccessibleDataToggle';

export interface ChartCardProps {
  figureNumber?: string;
  title: string;
  subtitle?: string;
  scope: ScopeId;
  lang: Lang;
  sourceNote: string;
  headerAction?: ReactNode;
  footerNote?: ReactNode;
  accessibleTable?: {
    caption: string;
    columns: AccessibleTableColumn[];
    rows: AccessibleTableRow[];
  };
  className?: string;
  children: ReactNode;
}

export function ChartCard({
  figureNumber,
  title,
  subtitle,
  scope,
  lang,
  sourceNote,
  headerAction,
  footerNote,
  accessibleTable,
  className = '',
  children,
}: ChartCardProps) {
  const t = COPY[lang];
  const scopeInfo = t.scopeRibbon.scopes[scope];
  const dotColor = scope === 'sensitivity' ? 'var(--color-warning)' : 'var(--color-muted-data)';

  return (
    <section
      className={`optical-glass-slab rounded-[24px] p-5 sm:p-7 ${className}`}
      aria-label={title}
    >
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2.5">
            {figureNumber && (
              <span
                className="tabular-nums text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: 'var(--ink-muted)' }}
              >
                {figureNumber}
              </span>
            )}
            <span
              className="optical-glass-pill inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium"
              style={{ color: 'var(--ink-secondary)' }}
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: dotColor,
                  boxShadow: scope === 'sensitivity' ? `0 0 8px ${dotColor}` : 'none',
                }}
              />
              <span>{scopeInfo.cleanShortCount}</span>
            </span>
          </div>

          <h3 className="font-editorial text-lg font-semibold leading-snug sm:text-xl">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              {subtitle}
            </p>
          )}
        </div>

        {headerAction && <div className="shrink-0">{headerAction}</div>}
      </header>

      <div>{children}</div>

      {accessibleTable && (
        <AccessibleDataToggle
          lang={lang}
          caption={accessibleTable.caption}
          columns={accessibleTable.columns}
          rows={accessibleTable.rows}
        />
      )}

      <div className="specular-divider mt-5 mb-3" />

      <footer
        className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
        style={{ color: 'var(--ink-muted)' }}
      >
        <span>
          {t.chartChrome.sourcePrefix}: {sourceNote}
        </span>
        {footerNote && <span>{footerNote}</span>}
      </footer>
    </section>
  );
}
