import { getLang, t } from './i18n';
import type {
  AdminStats, AdminUser, AppNotification, BookingRequest, Comparison, Meta, Offer, ParsedQuery, Ratings, Report,
  RequestStatus, ReviewEntry, Session, User,
} from './types';

/** Boşdursa eyni mənbə (Nest web/dist-i özü verir və ya Vite proxy). */
const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'vadolli.token';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

let token: string | null = (() => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } })();
export const setToken = (t: string | null) => {
  token = t;
  try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* gizli rejim */ }
};
export const hasToken = () => !!token;

export const assetUrl = (path: string | null) => (path ? BASE + path : null);

async function request<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  // Server xəta mesajlarını bu dildə qaytarır.
  const headers: Record<string, string> = { 'Accept-Language': getLang() };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (init.json !== undefined) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(BASE + '/api' + path, {
      ...init,
      headers,
      body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
    });
  } catch {
    throw new ApiError(t('Serverə qoşulmaq alınmadı. İnternet bağlantını yoxla.'), 0);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) setToken(null);
    throw new ApiError(data.error ?? t('Sorğu alınmadı.'), res.status);
  }
  return data as T;
}

export interface OfferQuery {
  q?: string; category?: string; sub?: string; kind?: string; maxPrice?: number; sort?: 'recent' | 'price'; limit?: number;
  openNow?: boolean; seller?: string; bbox?: string;
}

export const api = {
  meta: () => request<Meta>('/meta'),
  me: () => request<User>('/auth/me'),
  login: (username: string, password: string) => request<Session>('/auth/login', { method: 'POST', json: { username, password } }),
  google: (idToken: string) => request<Session>('/auth/google', { method: 'POST', json: { idToken } }),
  register: (username: string, password: string) => request<Session>('/auth/register', { method: 'POST', json: { username, password } }),

  offers: (q: OfferQuery) => {
    const p = new URLSearchParams();
    Object.entries(q).forEach(([k, v]) => v !== undefined && v !== '' && p.set(k, String(v)));
    return request<{ items: Offer[]; total: number }>('/offers?' + p.toString());
  },
  offer: (id: string) => request<Offer>(`/offers/${id}`),
  mine: () => request<Offer[]>('/offers/mine'),
  compare: (id: string) => request<Comparison>(`/offers/${id}/compare`),
  createOffer: (body: Record<string, unknown>) => request<Offer>('/offers', { method: 'POST', json: body }),
  updateOffer: (id: string, body: Record<string, unknown>) => request<Offer>(`/offers/${id}`, { method: 'PATCH', json: body }),
  deleteOffer: (id: string) => request<void>(`/offers/${id}`, { method: 'DELETE' }),
  report: (id: string, category: string, detail: string) =>
    request<{ status: string }>(`/offers/${id}/reports`, { method: 'POST', json: { category, detail } }),

  ratings: (id: string) => request<Ratings>(`/offers/${id}/ratings`),
  rate: (id: string, stars: number, text: string) => request<Ratings>(`/offers/${id}/ratings`, { method: 'POST', json: { stars, text } }),
  deleteRating: (offerId: string, id: string) => request<void>(`/offers/${offerId}/ratings/${id}`, { method: 'DELETE' }),

  sendRequest: (id: string, body: { date?: string; time?: string; quantity?: number; note?: string; contact?: string }) =>
    request<BookingRequest>(`/offers/${id}/requests`, { method: 'POST', json: body }),
  myRequests: () => request<BookingRequest[]>('/requests/mine'),
  incomingRequests: () => request<BookingRequest[]>('/requests/incoming'),
  setRequestStatus: (id: string, status: Exclude<RequestStatus, 'new'>, note = '') =>
    request<BookingRequest>(`/requests/${id}/status`, { method: 'POST', json: { status, note } }),

  notifications: () => request<{ items: AppNotification[]; unread: number }>('/notifications'),
  unread: () => request<{ unread: number }>('/notifications/unread'),
  readAll: () => request<{ unread: number }>('/notifications/read-all', { method: 'POST' }),

  parse: (text: string) => request<ParsedQuery>('/assistant/parse', { method: 'POST', json: { text, lang: getLang() } }),

  adminStats: () => request<AdminStats>('/admin/stats'),
  adminUsers: (q: string) => request<AdminUser[]>('/admin/users?q=' + encodeURIComponent(q)),
  setRole: (id: string, role: User['role']) => request<{ id: string; role: string }>(`/admin/users/${id}/role`, { method: 'POST', json: { role } }),

  queue: () => request<Offer[]>('/moderation/queue'),
  history: () => request<ReviewEntry[]>('/moderation/history'),
  decide: (id: string, decision: 'approved' | 'rejected', reason: string) =>
    request(`/moderation/offers/${id}/decision`, { method: 'POST', json: { decision, reason } }),
  reports: () => request<Report[]>('/moderation/reports'),
  decideReport: (id: string, decision: 'dismiss' | 'hide') =>
    request(`/moderation/reports/${id}/decision`, { method: 'POST', json: { decision } }),
};
