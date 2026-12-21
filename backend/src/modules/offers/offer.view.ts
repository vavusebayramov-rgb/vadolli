import { isOpenAt, istanbulMinute } from '../../common/hours';
import type { Offer } from './offer.entity';

export type OfferVisibleState = 'pending' | 'approved' | 'rejected' | 'hidden';

/** API cavabında elanın forması. Veb və mobil müştərilər bu müqaviləyə əsaslanır. */
export interface OfferView {
  id: string;
  name: string;
  category: string;
  sub: string;
  service: string;
  price: number;
  currency: string;
  unit: string;
  area: string;
  city: string;
  kind: string;
  hours: string;
  notes: string;
  lat: number | null;
  lon: number | null;
  state: OfferVisibleState;
  isDemo: boolean;
  mine: boolean;
  photoUrl: string | null;
  /** Satıcı ilə əlaqə (boş ola bilər). TEST obyektlərində boşdur. */
  phone: string;
  whatsapp: string;
  website: string;
  rating: { avg: number | null; count: number };
  /** İş saatına görə indi açıqdır? (İstanbul vaxtı); saat formatı tanınmırsa null. */
  openNow: boolean | null;
  /** Satıcının ictimai hesab adı (profil səhifəsi üçün); nümunə obyektlərdə null. */
  seller: { username: string } | null;
  createdAt: string;
  updatedAt: string;
}

export function toView(o: Offer, viewerId: string | undefined, photoUrl: string | null, sellerName?: string | null): OfferView {
  return {
    id: o.id,
    name: o.name,
    category: o.categorySlug,
    sub: o.sub,
    service: o.service,
    price: o.price,
    currency: o.currency,
    unit: o.unit,
    area: o.area,
    city: o.city,
    kind: o.kind,
    hours: o.hours,
    notes: o.notes,
    lat: o.lat,
    lon: o.lon,
    state: o.hiddenAt ? 'hidden' : o.state,
    isDemo: o.isDemo,
    mine: !!viewerId && o.ownerId === viewerId,
    photoUrl,
    phone: o.phone,
    whatsapp: o.whatsapp,
    website: o.website,
    rating: { avg: o.ratingCount ? Math.round((o.ratingSum / o.ratingCount) * 10) / 10 : null, count: o.ratingCount },
    seller: sellerName ? { username: sellerName } : null,
    openNow: isOpenAt(o.hours, istanbulMinute()),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}
