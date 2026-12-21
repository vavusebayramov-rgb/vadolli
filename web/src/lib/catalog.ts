import type { CatalogGroup, CatalogItem, Meta, Offer } from './types';
import { searchKey } from './search';
import { formatNumber } from './format';
import { L, t } from './i18n';

export const groupsOf = (meta: Meta | null, category: string): CatalogGroup[] =>
  meta?.catalog.find((c) => c.slug === category)?.groups ?? [];

export const groupOf = (meta: Meta | null, category: string, sub: string) =>
  groupsOf(meta, category).find((g) => g.slug === sub);

/** Elanın xidmətinə uyğun kataloq növü (ad normallaşdırılaraq müqayisə olunur). */
export function itemFor(meta: Meta | null, o: Pick<Offer, 'category' | 'sub' | 'service' | 'unit'>): CatalogItem | undefined {
  const key = searchKey(o.service);
  const groups = o.sub ? [groupOf(meta, o.category, o.sub)].filter(Boolean) as CatalogGroup[] : groupsOf(meta, o.category);
  for (const g of groups) {
    const it = g.items.find((i) => i.unit === o.unit && searchKey(i.name) === key);
    if (it) return it;
  }
  return undefined;
}

export type PriceVerdict = 'low' | 'normal' | 'high';
export function priceVerdict(price: number, item: CatalogItem): PriceVerdict {
  if (price < item.min * 0.9) return 'low';
  if (price > item.max * 1.1) return 'high';
  return 'normal';
}
export const verdictText = (v: PriceVerdict) => ({
  low: t('Adi aralıqdan ucuzdur'),
  normal: t('Adi aralıqdadır'),
  high: t('Adi aralıqdan bahadır'),
})[v];
export const money = (n: number) => `${formatNumber(n)} ₺`;

/** Xidmət adı seçilmiş dildə: kataloq növünə uyğun gəlirsə onun tərcüməsi, yoxsa satıcının yazdığı mətn. */
let currentMeta: Meta | null = null;
export const setCatalogMeta = (m: Meta | null) => { currentMeta = m; };
export function serviceLabel(o: Pick<Offer, 'category' | 'sub' | 'service' | 'unit'>): string {
  const it = itemFor(currentMeta, o);
  return it ? L(it) : o.service;
}
