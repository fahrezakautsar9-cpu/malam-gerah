import type { Lang } from '../types/research';

const LOCALE_MAP: Record<Lang, string> = {
  id: 'id-ID',
  en: 'en-US',
};

const MINUS_SIGN = '\u2212';

function cleanZero(value: number): number {
  return Math.abs(value) < 1e-12 ? 0 : value;
}

function isValidNumber(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function formatNumber(
  value: number | null | undefined,
  lang: Lang,
  decimals = 2,
): string {
  if (!isValidNumber(value)) {
    return '—';
  }
  const normalized = cleanZero(value);
  const formatted = new Intl.NumberFormat(LOCALE_MAP[lang], {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(normalized));
  return normalized < 0 ? `${MINUS_SIGN}${formatted}` : formatted;
}

export function formatInt(value: number | null | undefined, lang: Lang): string {
  if (!isValidNumber(value)) {
    return '—';
  }
  const normalized = Math.round(cleanZero(value));
  const formatted = new Intl.NumberFormat(LOCALE_MAP[lang], {
    maximumFractionDigits: 0,
  }).format(Math.abs(normalized));
  return normalized < 0 ? `${MINUS_SIGN}${formatted}` : formatted;
}

export function formatPercent(
  value: number | null | undefined,
  lang: Lang,
  decimals = 1,
): string {
  if (!isValidNumber(value)) {
    return '—';
  }
  const pct = cleanZero(value * 100);
  const formatted = new Intl.NumberFormat(LOCALE_MAP[lang], {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(pct));
  return `${pct < 0 ? MINUS_SIGN : ''}${formatted}%`;
}

export function formatSignedDelta(
  value: number | null | undefined,
  lang: Lang,
  decimals = 1,
  suffix = '',
): string {
  if (!isValidNumber(value)) {
    return '—';
  }
  const normalized = cleanZero(value);
  const absFormatted = new Intl.NumberFormat(LOCALE_MAP[lang], {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(normalized));

  if (normalized > 0) {
    return `+${absFormatted}${suffix}`;
  }
  if (normalized < 0) {
    return `${MINUS_SIGN}${absFormatted}${suffix}`;
  }
  return `${absFormatted}${suffix}`;
}

export function formatInterval(
  bounds: [number, number] | null | undefined,
  lang: Lang,
  decimals = 1,
  suffix = '',
  signed = true,
): string {
  if (!bounds) {
    return '—';
  }
  const [low, high] = bounds;
  const fmt = (v: number) =>
    signed ? formatSignedDelta(v, lang, decimals, suffix) : `${formatNumber(v, lang, decimals)}${suffix}`;
  const connector = lang === 'id' ? ' hingga ' : ' to ';
  return `${fmt(low)}${connector}${fmt(high)}`;
}

function parseIsoDateUtc(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatDate(
  isoDate: string | null | undefined,
  lang: Lang,
  variant: 'short' | 'long' | 'monthYear' | 'withWeekday' = 'long',
): string {
  if (!isoDate) {
    return '—';
  }
  const date = parseIsoDateUtc(isoDate);
  if (!date) {
    return isoDate;
  }

  const locale = LOCALE_MAP[lang];
  if (variant === 'monthYear') {
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }
  if (variant === 'short') {
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }).format(date);
  }
  if (variant === 'withWeekday') {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  }
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatMonthName(monthNumber: number, lang: Lang, short = true): string {
  if (!Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
    return '—';
  }
  const date = new Date(Date.UTC(2026, monthNumber - 1, 1));
  return new Intl.DateTimeFormat(LOCALE_MAP[lang], {
    month: short ? 'short' : 'long',
    timeZone: 'UTC',
  }).format(date);
}

/**
 * Returns ISO weekday 1 (Monday) .. 7 (Sunday).
 */
export function getIsoWeekday(isoDate: string): number {
  const date = parseIsoDateUtc(isoDate);
  if (!date) {
    return 1;
  }
  const day = date.getUTCDay();
  return day === 0 ? 7 : day;
}

export function formatWibTime(timestamp: string | null | undefined): string {
  if (!timestamp) {
    return '—';
  }
  const match = /\b(\d{2}):(\d{2})(?::\d{2})?/.exec(timestamp);
  if (!match) {
    return timestamp;
  }
  return `${match[1]}.${match[2]} WIB`;
}
