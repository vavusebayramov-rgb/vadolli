/** Backend müqaviləsi (backend/src/modules/offers/offer.view.ts ilə sinxron saxla). */
export type OfferState = 'pending' | 'approved' | 'rejected' | 'hidden';

export interface Offer {
  id: string;
  name: string;
  category: string;
  /** Kataloq qrupu: "doner", "hostel"... boş ola bilər */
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
  state: OfferState;
  isDemo: boolean;
  mine: boolean;
  photoUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Category { slug: string; name: string; icon: string }

export interface Meta {
  city: string;
  currency: string;
  categories: Category[];
  kinds: string[];
  units: string[];
  reportCategories: string[];
  limits: { photoBytes: number; passwordMin: number };
  catalog: CatalogCategory[];
  catalogNote: string;
  areas: Array<{ name: string; lat: number; lon: number }>;
  auth: { googleClientId: string | null; apple: boolean };
}

export interface CatalogItem { name: string; unit: string; min: number; max: number }
export interface CatalogGroup { slug: string; name: string; items: CatalogItem[] }
export interface CatalogCategory { slug: string; groups: CatalogGroup[] }

export interface User { id: string; username: string; role: 'user' | 'moderator' | 'admin'; moderator: boolean }
export interface Session { accessToken: string; expiresIn: number; user: User; created?: boolean }

export interface Report {
  id: string; offerId: string; category: string; detail: string;
  status: 'open' | 'dismissed' | 'hidden' | 'withdrawn';
  createdAt: string; resolvedAt: string | null; offerName: string; offerService: string;
}
export interface ReviewEntry {
  id: string; offerId: string; decision: 'approved' | 'rejected'; reason: string;
  reviewedAt: string; reviewer: string; offerName: string;
}
export interface Comparison { service: string; unit: string; currency: string; isDemo: boolean; items: Offer[] }
