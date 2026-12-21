import raw from './istanbul.json';

/**
 * İstanbul turist kataloqu: kateqoriyalar → qruplar (məs. "Dönər") → növlər (məs. "İskender kabab")
 * və hər növ üçün təxmini qiymət aralığı. Mənbə: catalog/build-catalog.mjs (bu JSON-u əl ilə dəyişmə).
 */
export type I18n = { en: string; tr: string; ru: string };
export interface CatalogItem { name: string; i18n: I18n; unit: string; min: number; max: number }
export interface CatalogGroup { slug: string; name: string; i18n: I18n; items: CatalogItem[] }
export interface CatalogCategory { slug: string; name: string; i18n: I18n; icon: string; sort: number; groups: CatalogGroup[] }
export interface CatalogSample {
  name: string; category: string; sub: string; service: string; price: number; unit: string;
  area: string; kind: string; hours: string; lat: number; lon: number;
}
export interface Catalog {
  version: number; languages: string[]; city: string; currency: string; note: string; units: string[];
  areas: Array<{ name: string; lat: number; lon: number }>;
  categories: CatalogCategory[];
  samples: CatalogSample[];
}

export const CATALOG = raw as Catalog;

export function findGroup(category: string, sub: string): CatalogGroup | undefined {
  return CATALOG.categories.find((c) => c.slug === category)?.groups.find((g) => g.slug === sub);
}

const names = (x?: { i18n: I18n }) => (x ? [x.i18n.en, x.i18n.tr, x.i18n.ru] : []);

/**
 * Axtarış mətninə əlavə olunan tərcümələr: kateqoriya, qrup və (kataloqda varsa) xidmətin en/tr/ru adları.
 * Beləliklə "chicken doner", "tavuk dürüm", "донер" eyni elanı tapır.
 */
export function searchExtras(category: string, sub: string, service: string, normalize: (s: string) => string): string[] {
  const cat = CATALOG.categories.find((c) => c.slug === category);
  const groups = sub ? [findGroup(category, sub)].filter(Boolean) as CatalogGroup[] : cat?.groups ?? [];
  const key = normalize(service);
  const item = groups.flatMap((g) => g.items).find((i) => normalize(i.name) === key);
  return [...names(cat), ...(sub ? names(findGroup(category, sub)) : []), ...names(item)];
}
