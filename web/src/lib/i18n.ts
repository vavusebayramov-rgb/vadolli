import { STRINGS } from './strings';

/**
 * Çoxdillilik: az (mənbə), en, tr, ru. Açar Azərbaycan mətninin özüdür:
 *   t('Kəşf et')            → "Explore"
 *   t('{n} nəticə', { n })  → "12 results"
 * Tərcümə yoxdursa Azərbaycan mətni göstərilir; `npm run i18n:check` çatışmayanları tapır.
 */
export type Lang = 'az' | 'en' | 'tr' | 'ru';
export const LANGS: Array<{ code: Lang; label: string; flag: string }> = [
  { code: 'az', label: 'Azərbaycanca', flag: '🇦🇿' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'tr', label: 'Türkçe', flag: '🇹🇷' },
  { code: 'ru', label: 'Русский', flag: '🇷🇺' },
];
const KEY = 'vadolli.lang';
const IDX: Record<Exclude<Lang, 'az'>, number> = { en: 0, tr: 1, ru: 2 };

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY) as Lang | null;
    if (saved && LANGS.some((l) => l.code === saved)) return saved;
  } catch { /* gizli rejim */ }
  const nav = (navigator.languages ?? [navigator.language]).map((l) => l.slice(0, 2).toLowerCase());
  return (nav.find((l) => LANGS.some((x) => x.code === l)) as Lang | undefined) ?? 'az';
}

let lang: Lang = initial();
document.documentElement.lang = lang;

export const getLang = () => lang;
export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem(KEY, l); } catch { /* gizli rejim */ }
}

export function t(az: string, vars?: Record<string, string | number>): string {
  let s = lang === 'az' ? az : STRINGS[az]?.[IDX[lang]] ?? az;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

/** Kataloq adları (kateqoriya, qrup, növ): serverdən gələn i18n sahəsi. */
export function L(x: { name: string; i18n?: { en: string; tr: string; ru: string } | null } | undefined): string {
  if (!x) return '';
  return lang === 'az' ? x.name : x.i18n?.[lang] ?? x.name;
}

/** Sayların lokal formatı (Intl az-AZ bəzi brauzerlərdə yoxdur — ona görə tr/en/ru ilə eyni qayda). */
export const locale = () => ({ az: 'az-AZ', en: 'en-GB', tr: 'tr-TR', ru: 'ru-RU' })[lang];
