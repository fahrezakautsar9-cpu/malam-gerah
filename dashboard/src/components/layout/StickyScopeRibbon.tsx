import { AlertTriangle } from 'lucide-react';
import { COPY } from '../../lib/i18n';
import type { Lang, ScopeId } from '../../types/research';

export interface StickyScopeRibbonProps {
  scope: ScopeId;
  lang: Lang;
  onScopeChange: (scope: ScopeId) => void;
}

/**
 * Ultra-minimal floating scope indicator:
 * - On desktop in default sensitivity mode: stays hidden so the single floating pill navbar shines.
 * - When `scope === 'strict'`: renders a whisper-quiet amber glass alert pill with 1-click return.
 * - On `<md` mobile: provides a compact single-line glass scope toggle pill.
 */
export function StickyScopeRibbon({ scope, lang, onScopeChange }: StickyScopeRibbonProps) {
  const t = COPY[lang].scopeRibbon;

  if (scope === 'strict') {
    return (
      <div
        role="region"
        aria-label={t.label}
        className="mx-auto flex max-w-4xl justify-center px-3 pt-2.5 sm:px-4"
      >
        <div
          className="optical-glass-pill flex flex-wrap items-center justify-center gap-2.5 px-3.5 py-1.5 text-xs"
          style={{
            borderColor: 'var(--color-warning)',
            color: 'var(--color-warning)',
          }}
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.strictAlert}</span>
          </span>
          <button
            type="button"
            onClick={() => onScopeChange('sensitivity')}
            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold underline decoration-dotted underline-offset-4 transition-opacity hover:opacity-85"
            style={{ color: 'var(--ink-primary)' }}
          >
            {t.switchToSensitivity}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label={t.label}
      className="mx-auto flex justify-center px-3 pt-2.5 lg:hidden"
    >
      <div className="optical-glass-pill inline-flex items-center p-0.5">
        {(['sensitivity', 'strict'] as const).map((id) => {
          const active = scope === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onScopeChange(id)}
              className="shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium transition-colors"
              style={
                active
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
              {t.scopes[id].compactLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
