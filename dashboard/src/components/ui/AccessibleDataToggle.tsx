import { useId, useState } from 'react';
import { ChevronDown, ChevronUp, Table2 } from 'lucide-react';
import { COPY } from '../../lib/i18n';
import type { Lang } from '../../types/research';

export interface AccessibleTableColumn {
  key: string;
  label: string;
  align?: 'left' | 'right';
}

export interface AccessibleTableRow {
  id: string;
  cells: Record<string, string | number>;
}

export interface AccessibleDataToggleProps {
  lang: Lang;
  caption: string;
  columns: AccessibleTableColumn[];
  rows: AccessibleTableRow[];
  defaultOpen?: boolean;
}

export function AccessibleDataToggle({
  lang,
  caption,
  columns,
  rows,
  defaultOpen = false,
}: AccessibleDataToggleProps) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const t = COPY[lang].chartChrome;

  return (
    <div className="mt-4">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="optical-glass-pill inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium transition-opacity hover:opacity-90"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{open ? t.hideTable : t.showTable}</span>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          id={panelId}
          className="mt-3 overflow-x-auto rounded-2xl border"
          style={{
            borderColor: 'var(--border-hairline)',
            backgroundColor: 'var(--bg-subtle)',
          }}
        >
          <table
            aria-label={`${t.tableAriaPrefix} ${caption}`}
            className="w-full border-collapse text-left text-xs"
          >
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr
                className="border-b"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-3.5 py-2.5 font-semibold ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                    style={{ color: 'var(--ink-secondary)' }}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-3.5 py-4 text-center"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    {t.noData}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    {columns.map((col, idx) => {
                      const val = row.cells[col.key] ?? '—';
                      const cls = `px-3.5 py-2 ${
                        col.align === 'right' ? 'tabular-nums text-right' : 'text-left'
                      }`;
                      if (idx === 0) {
                        return (
                          <th
                            key={col.key}
                            scope="row"
                            className={`${cls} font-medium`}
                            style={{ color: 'var(--ink-primary)' }}
                          >
                            {val}
                          </th>
                        );
                      }
                      return (
                        <td
                          key={col.key}
                          className={cls}
                          style={{ color: 'var(--ink-secondary)' }}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
