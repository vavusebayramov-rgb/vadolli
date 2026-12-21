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
  /** Satıcı ilə əlaqə; TEST obyektlərində boşdur */
  phone: string;
  whatsapp: string;
  website: string;
  rating: { avg: number | null; count: number };
  /** Satıcının ictimai hesab adı; TEST obyektlərində null */
  seller: { username: string } | null;
  /** İş saatına görə indi açıqdır (İstanbul vaxtı); format tanınmırsa null */
  openNow: boolean | null;
  createdAt: string;
  updatedAt: string;
}

export interface I18n { en: string; tr: string; ru: string }
export interface Category { slug: string; name: string; icon: string; i18n?: I18n | null }

export interface Meta {
  city: string;
  currency: string;
  categories: Category[];
  languages?: string[];
  kinds: string[];
  units: string[];
  reportCategories: string[];
  limits: { photoBytes: number; passwordMin: number };
  catalog: CatalogCategory[];
  catalogNote: string;
  areas: Array<{ name: string; lat: number; lon: number }>;
  auth: { googleClientId: string | null; apple: boolean };
}

export interface CatalogItem { name: string; i18n?: I18n; unit: string; min: number; max: number }
export interface CatalogGroup { slug: string; name: string; i18n?: I18n; items: CatalogItem[] }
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

export interface Rating { id: string; stars: number; text: string; updatedAt: string; author: string; mine: boolean }
export interface Ratings { avg: number | null; count: number; items: Rating[] }

export type RequestStatus = 'new' | 'accepted' | 'declined' | 'cancelled';
export interface BookingRequest {
  id: string; offerId: string; offerName: string; offerService: string; price: number; unit: string;
  date: string | null; time: string; quantity: number; note: string; contact: string;
  status: RequestStatus; sellerNote: string; customer: string; seller: string; createdAt: string; updatedAt: string;
}

export type NotificationType = 'offer_approved' | 'offer_rejected' | 'request_new' | 'request_status' | 'rating_new';
export interface AppNotification {
  id: string; type: NotificationType; createdAt: string; readAt: string | null;
  data: { offerId?: string; offerName?: string; reason?: string; requestId?: string; customer?: string;
    status?: RequestStatus; by?: string; stars?: number; author?: string };
}

export interface AdminUser { id: string; username: string; displayName: string | null; role: User['role']; createdAt: string; offers: number }
export interface AdminStats {
  users: number; usersWeek: number; offers: number; testOffers: number; pending: number; openReports: number;
  requests: number; acceptedRequests: number; ratings: number; byCategory: Array<{ slug: string; name: string; n: number }>;
}

export interface ParsedQuery {
  q: string; category: string | null; sub: string | null; maxPrice: number | null; sort: 'price' | 'distance' | null;
  near: boolean; openNow: boolean; area: { name: string; lat: number; lon: number } | null; chips: string[];
  total: number; relaxed: boolean;
}
