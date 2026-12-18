import raw from './istanbul.json';

/**
 * İstanbul turist kataloqu: kateqoriyalar → qruplar (məs. "Dönər") → növlər (məs. "İskender kabab")
 * və hər növ üçün təxmini qiymət aralığı. Mənbə: catalog/build-catalog.mjs (bu JSON-u əl ilə dəyişmə).
 */
export interface CatalogItem { name: string; unit: string; min: number; max: number }
export interface CatalogGroup { slug: string; name: string; items: CatalogItem[] }
export interface CatalogCategory { slug: string; name: string; icon: string; sort: number; groups: CatalogGroup[] }
export interface CatalogSample {
  name: string; category: string; sub: string; service: string; price: number; unit: string;
  area: string; kind: string; hours: string; lat: number; lon: number;
}
export interface Catalog {
  version: number; city: string; currency: string; note: string; units: string[];
  areas: Array<{ name: string; lat: number; lon: number }>;
  categories: CatalogCategory[];
  samples: CatalogSample[];
}

export const CATALOG = raw as Catalog;

export function findGroup(category: string, sub: string): CatalogGroup | undefined {
  return CATALOG.categories.find((c) => c.slug === category)?.groups.find((g) => g.slug === sub);
}
