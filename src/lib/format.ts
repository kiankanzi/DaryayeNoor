import * as jalaali from 'jalaali-js';
import type { Lang, L10n } from '../data/types';

export const loc = (lang: Lang) => (lang === 'fa' ? 'fa-IR' : 'en-GB');

export function pick(l: L10n | undefined, lang: Lang) {
  if (!l) return '';
  return l[lang] || l.fa || l.en;
}

export function fmtNum(n: number, lang: Lang) {
  return new Intl.NumberFormat(loc(lang)).format(n);
}

export function fmtMoney(n: number, lang: Lang) {
  return lang === 'fa' ? `${fmtNum(n, lang)} تومان` : `${fmtNum(n, lang)} Toman`;
}

/** Short money for charts: 12.5M */
export function fmtMoneyShort(n: number, lang: Lang) {
  const m = n / 1_000_000;
  const s = new Intl.NumberFormat(loc(lang), { maximumFractionDigits: 1 }).format(m);
  return lang === 'fa' ? `${s} میلیون` : `${s}M`;
}

const cal = (lang: Lang) => (lang === 'fa' ? 'fa-IR-u-ca-persian' : 'en-GB');

export function fmtDate(iso: string, lang: Lang, style: 'long' | 'short' | 'medium' = 'medium') {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  const opts: Intl.DateTimeFormatOptions =
    style === 'long' ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
      : style === 'short' ? { day: 'numeric', month: 'short' }
        : { day: 'numeric', month: 'long', year: 'numeric' };
  const out = new Intl.DateTimeFormat(cal(lang), opts).format(d);
  return lang === 'fa' ? out.replace(/,/g, '،') : out;
}

export function fmtTime(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(loc(lang), { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
}

export function fmtDateTime(iso: string, lang: Lang) {
  return `${fmtDate(iso, lang, 'long')} · ${fmtTime(iso, lang)}`;
}

export function fmtWeekday(d: Date, lang: Lang, style: 'long' | 'short' | 'narrow' = 'short') {
  return new Intl.DateTimeFormat(cal(lang), { weekday: style }).format(d);
}

export function fmtDayNum(d: Date, lang: Lang) {
  return new Intl.DateTimeFormat(cal(lang), { day: 'numeric' }).format(d);
}

export function fmtMonthYear(d: Date, lang: Lang) {
  return new Intl.DateTimeFormat(cal(lang), { month: 'long', year: 'numeric' }).format(d);
}

export function relTime(iso: string, lang: Lang) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(loc(lang), { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day');
  if (abs < 86400 * 365) return rtf.format(Math.round(diff / 86400 / 30), 'month');
  return rtf.format(Math.round(diff / 86400 / 365), 'year');
}

export function toDigits(s: string | number, lang: Lang) {
  const str = String(s);
  return lang === 'fa' ? str.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]) : str;
}

export function ageFrom(birth: string) {
  const b = new Date(birth);
  if (!birth || isNaN(b.getTime())) return '—';
  const n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
  return a;
}

// ---------- Calendar helpers (Jalali in Persian, Gregorian in English) ----------

export function startOfDay(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
export function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
export function sameDay(a: Date, b: Date) { return startOfDay(a).getTime() === startOfDay(b).getTime(); }

/** First day of the month containing `d`, in the calendar used by `lang`. */
export function monthStart(d: Date, lang: Lang) {
  if (lang === 'fa') {
    const j = jalaali.toJalaali(d);
    const g = jalaali.toGregorian(j.jy, j.jm, 1);
    return new Date(g.gy, g.gm - 1, g.gd);
  }
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function shiftMonth(d: Date, delta: number, lang: Lang) {
  if (lang === 'fa') {
    const j = jalaali.toJalaali(d);
    let jm = j.jm + delta, jy = j.jy;
    while (jm > 12) { jm -= 12; jy++; }
    while (jm < 1) { jm += 12; jy--; }
    const g = jalaali.toGregorian(jy, jm, 1);
    return new Date(g.gy, g.gm - 1, g.gd);
  }
  return new Date(d.getFullYear(), d.getMonth() + delta, 1);
}

export function monthLength(d: Date, lang: Lang) {
  if (lang === 'fa') { const j = jalaali.toJalaali(d); return jalaali.jalaaliMonthLength(j.jy, j.jm); }
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

/** Week starts Saturday in Persian, Monday in English. Returns 0..6 column index. */
export function weekCol(d: Date, lang: Lang) {
  const g = d.getDay(); // 0 Sun
  return lang === 'fa' ? (g + 1) % 7 : (g + 6) % 7;
}

export function monthGrid(anchor: Date, lang: Lang): (Date | null)[] {
  const first = monthStart(anchor, lang);
  const len = monthLength(first, lang);
  const cells: (Date | null)[] = Array(weekCol(first, lang)).fill(null);
  for (let i = 0; i < len; i++) cells.push(addDays(first, i));
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function weekdayHeaders(lang: Lang) {
  // A known Saturday (2024-01-06) / Monday (2024-01-01)
  const start = lang === 'fa' ? new Date(2024, 0, 6) : new Date(2024, 0, 1);
  return Array.from({ length: 7 }, (_, i) => fmtWeekday(addDays(start, i), lang, 'short'));
}

/** Persian-aware text normalization for search. */
export function normalizeText(s: string) {
  return s
    .toLowerCase()
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[ۀة]/g, 'ه').replace(/[أإآ]/g, 'ا')
    .replace(/[ً-ٰٟ]/g, '') // diacritics
    .replace(/‌/g, ' ') // ZWNJ
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isPersian(s: string) { return /[؀-ۿ]/.test(s); }

export function download(name: string, content: string | Blob, mime = 'text/plain') {
  const blob = typeof content === 'string' ? new Blob([content], { type: mime }) : content;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
