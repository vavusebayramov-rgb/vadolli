import { getLang, locale, t } from './i18n';
import type { Offer, OfferState } from './types';

export const formatNumber = (n: number) => new Intl.NumberFormat(locale(), { maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n);
export const formatPrice = (o: Pick<Offer, 'price' | 'currency'>) => `${formatNumber(o.price)} ${o.currency === 'TRY' ? '₺' : o.currency}`;
/** Vahid və fəaliyyət növü bazada Azərbaycanca saxlanılır, göstərilərkən tərcümə olunur. */
export const unitName = (unit: string) => (unit ? t(unit) : '');
export const unitLabel = (unit: string) => (unit ? `/ ${t(unit)}` : '');
export const kindLabel = (kind: string) => t(kind);

export const stateLabel = (s: OfferState) => ({
  pending: t('Yoxlama gözləyir'),
  approved: t('Yayımda'),
  rejected: t('Rədd edilib'),
  hidden: t('Gizlədilib'),
})[s];

// Bəzi brauzerlərin ICU-sunda az-AZ ay adları yoxdur, ona görə Azərbaycanca əl ilə.
const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'];
export const formatDate = (iso: string) => {
  const d = new Date(iso);
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const year = d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '';
  if (getLang() !== 'az') {
    return `${new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).format(d)}${year}, ${hm}`;
  }
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${year}, ${hm}`;
};

export const stars = (avg: number) => '★'.repeat(Math.round(avg)) + '☆'.repeat(5 - Math.round(avg));
