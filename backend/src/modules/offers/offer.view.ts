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
  createdAt: string;
  updatedAt: string;
}

export function toView(o: Offer, viewerId: string | undefined, photoUrl: string | null): OfferView {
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
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
  };
}
