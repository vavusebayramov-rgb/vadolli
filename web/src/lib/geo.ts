import { t } from './i18n';
/** Alıcının mövqeyi yalnız brauzerdə qalır — serverə göndərilmir (məxfilik prinsipi, 0.7-dən). */
export interface Point { lat: number; lon: number }

export function distanceMeters(a: Point, b: Point): number {
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, h))));
}

export function formatDistance(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${m} m`;
}

/** Xəritə pəncərəsi serverə ~1 km dəqiqliklə (2 onluq) göndərilir: dəqiq mövqe sızmır. */
export function roundedBbox(b: { south: number; west: number; north: number; east: number }): string {
  const f = (n: number, up: boolean) => ((up ? Math.ceil(n * 100) : Math.floor(n * 100)) / 100).toFixed(2);
  return [f(b.south, false), f(b.west, false), f(b.north, true), f(b.east, true)].join(',');
}

export function currentPosition(): Promise<Point> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error(t('Bu brauzer GPS-i dəstəkləmir.')));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => reject(new Error(t('Məkan alınmadı. İcazəni və təhlükəsiz (HTTPS) bağlantını yoxla.'))),
      { timeout: 15000, maximumAge: 60000 },
    );
  });
}

export const mapUrl = (lat: number, lon: number) =>
  `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`;

/** Marşrut: Google Maps tətbiqi/saytı. Başlanğıc nöqtəsini xəritə tətbiqi özü (cihazda) müəyyən edir. */
export const directionsUrl = (lat: number, lon: number, mode: 'walking' | 'driving' | 'transit' = 'walking') =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=${mode}`;

/** Piyada təxmini vaxt (~4,8 km/saat, düz xətt × 1,3 əyrilik əmsalı). */
export function walkMinutes(m: number): number {
  return Math.max(1, Math.round((m * 1.3) / 80));
}

export const RADII_KM = [0.5, 1, 2, 5, 10, 25] as const;
export const radiusLabel = (km: number) => (km < 1 ? `${km * 1000} m` : `${km} km`);
