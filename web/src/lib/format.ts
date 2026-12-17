import type { Offer, OfferState } from './types';

const money = new Intl.NumberFormat('az-AZ', { maximumFractionDigits: 2, minimumFractionDigits: 0 });
export const formatPrice = (o: Pick<Offer, 'price' | 'currency'>) => `${money.format(o.price)} ${o.currency === 'TRY' ? '₺' : o.currency}`;
export const unitLabel = (unit: string) => (unit ? `/ ${unit}` : '');

export const stateLabel: Record<OfferState, string> = {
  pending: 'Yoxlama gözləyir',
  approved: 'Yayımda',
  rejected: 'Rədd edilib',
  hidden: 'Gizlədilib',
};

// Bəzi brauzerlərin ICU-sunda az-AZ ay adları yoxdur, ona görə əl ilə.
const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'];
export const formatDate = (iso: string) => {
  const d = new Date(iso);
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}, ${hm}`;
};

export const pluralResults = (n: number) => `${n} nəticə`;
