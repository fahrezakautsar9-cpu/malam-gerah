import { useCallback, useEffect, useState } from 'react';
import type { AppMode, Lang, ScopeId, Theme, WorkbenchTab } from '../types/research';

export interface UrlAppState {
  mode: AppMode;
  tab: WorkbenchTab;
  scope: ScopeId;
  lang: Lang;
  theme: Theme;
  date: string | null;
}

const VALID_MODES = new Set<AppMode>(['monograph', 'workbench']);
const VALID_TABS = new Set<WorkbenchTab>(['explorer', 'evaluation', 'predictors', 'audit']);
const VALID_SCOPES = new Set<ScopeId>(['sensitivity', 'strict']);
const VALID_LANGS = new Set<Lang>(['id', 'en']);
const VALID_THEMES = new Set<Theme>(['light', 'dark']);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const DEFAULT_STATE: UrlAppState = {
  mode: 'monograph',
  tab: 'explorer',
  scope: 'sensitivity',
  lang: 'id',
  theme: 'dark',
  date: null,
};

function parseStateFromLocation(): UrlAppState {
  if (typeof window === 'undefined') {
    return DEFAULT_STATE;
  }
  const params = new URLSearchParams(window.location.search);

  const rawMode = params.get('mode') as AppMode | null;
  const rawTab = params.get('tab') as WorkbenchTab | null;
  const rawScope = params.get('scope') as ScopeId | null;
  const rawLang = params.get('lang') as Lang | null;
  const rawTheme = params.get('theme') as Theme | null;
  const rawDate = params.get('date');

  return {
    mode: rawMode && VALID_MODES.has(rawMode) ? rawMode : DEFAULT_STATE.mode,
    tab: rawTab && VALID_TABS.has(rawTab) ? rawTab : DEFAULT_STATE.tab,
    scope: rawScope && VALID_SCOPES.has(rawScope) ? rawScope : DEFAULT_STATE.scope,
    lang: rawLang && VALID_LANGS.has(rawLang) ? rawLang : DEFAULT_STATE.lang,
    theme: rawTheme && VALID_THEMES.has(rawTheme) ? rawTheme : DEFAULT_STATE.theme,
    date: rawDate && DATE_RE.test(rawDate) ? rawDate : null,
  };
}

function buildSearchFromState(state: UrlAppState): string {
  const params = new URLSearchParams();
  if (state.mode !== DEFAULT_STATE.mode) {
    params.set('mode', state.mode);
  }
  if (state.mode === 'workbench' && state.tab !== DEFAULT_STATE.tab) {
    params.set('tab', state.tab);
  }
  if (state.scope !== DEFAULT_STATE.scope) {
    params.set('scope', state.scope);
  }
  if (state.lang !== DEFAULT_STATE.lang) {
    params.set('lang', state.lang);
  }
  if (state.theme !== DEFAULT_STATE.theme) {
    params.set('theme', state.theme);
  }
  if (state.date) {
    params.set('date', state.date);
  }
  const str = params.toString();
  return str ? `?${str}` : '';
}

export function buildShareUrl(state: UrlAppState, overrideDate?: string | null): string {
  if (typeof window === 'undefined') {
    return '';
  }
  const nextState: UrlAppState = {
    ...state,
    date: overrideDate !== undefined ? overrideDate : state.date,
  };
  const search = buildSearchFromState(nextState);
  return `${window.location.origin}${window.location.pathname}${search}`;
}

export function useUrlState() {
  const [state, setState] = useState<UrlAppState>(() => parseStateFromLocation());

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = state.lang;
      document.documentElement.setAttribute('data-theme', state.theme);
    }
  }, [state.lang, state.theme]);

  useEffect(() => {
    const handlePopState = () => {
      setState(parseStateFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const updateState = useCallback(
    (
      patch: Partial<UrlAppState> | ((prev: UrlAppState) => UrlAppState),
      options?: { pushHistory?: boolean },
    ) => {
      setState((prev) => {
        const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
        if (typeof window !== 'undefined') {
          const nextSearch = buildSearchFromState(next);
          const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
          const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
          if (nextUrl !== currentUrl) {
            if (options?.pushHistory) {
              window.history.pushState(null, '', nextUrl);
            } else {
              window.history.replaceState(null, '', nextUrl);
            }
          }
        }
        return next;
      });
    },
    [],
  );

  const setMode = useCallback(
    (mode: AppMode) => updateState({ mode }, { pushHistory: true }),
    [updateState],
  );
  const setTab = useCallback(
    (tab: WorkbenchTab) => updateState({ mode: 'workbench', tab }, { pushHistory: true }),
    [updateState],
  );
  const setScope = useCallback((scope: ScopeId) => updateState({ scope }), [updateState]);
  const setLang = useCallback((lang: Lang) => updateState({ lang }), [updateState]);
  const setTheme = useCallback((theme: Theme) => updateState({ theme }), [updateState]);
  const setDate = useCallback(
    (date: string | null) => updateState({ date }, { pushHistory: true }),
    [updateState],
  );

  return {
    state,
    updateState,
    setMode,
    setTab,
    setScope,
    setLang,
    setTheme,
    setDate,
  };
}
