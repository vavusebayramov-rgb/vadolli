import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { formatPrice, unitLabel } from '../lib/format';
import { distanceMeters, formatDistance, walkMinutes, type Point } from '../lib/geo';
import type { Category, Offer } from '../lib/types';

interface Props {
  items: Offer[];
  position: Point | null;
  radiusKm: number | null;
  catBy: (slug: string) => Category | undefined;
  selectedId?: string | null;
  onSelect: (o: Offer | null) => void;
  onPickPosition: (p: Point) => void;
}

const ISTANBUL: L.LatLngTuple = [41.0136, 28.9790];
const dark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches;
// İkon açarı → qısa emoji (marker içində; ikon şriftinə ehtiyac yoxdur).
const GLYPH: Record<string, string> = {
  restaurant: '🍽', cafe: '☕', hotel: '🛏', directions_bus: '🚌', tour: '🧭', museum: '🏛', spa: '♨', content_cut: '✂',
  medical_services: '🩺', local_pharmacy: '💊', sim_card: '📶', currency_exchange: '💱', redeem: '🎁', checkroom: '👕',
  shopping_basket: '🛒', luggage: '🧳', directions_car: '🚗',
};

/**
 * Leaflet + CARTO/OSM plitələri. Alıcının mövqeyi yalnız brauzerdə istifadə olunur (marker, radius, məsafə).
 * Xəritəyə uzun basmaq / sağ klik → "mövqeyimi buradan say" (GPS olmayanda).
 */
export function MapView({ items, position, radiusKm, catBy, selectedId, onSelect, onPickPosition }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const me = useRef<L.LayerGroup | null>(null);
  const fitted = useRef('');

  useEffect(() => {
    if (!box.current || map.current) return;
    const m = L.map(box.current, { zoomControl: true, attributionControl: true, center: ISTANBUL, zoom: 12 });
    L.tileLayer(`https://{s}.basemaps.cartocdn.com/${dark() ? 'dark_all' : 'rastertiles/voyager'}/{z}/{x}/{y}{r}.png`, {
      maxZoom: 19, subdomains: 'abcd',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(m);
    m.on('contextmenu', (e: L.LeafletMouseEvent) => onPickPosition({ lat: e.latlng.lat, lon: e.latlng.lng }));
    m.on('click', () => onSelect(null));
    layer.current = L.layerGroup().addTo(m);
    me.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []); // eslint-disable-line

  // Elan markerləri
  useEffect(() => {
    const m = map.current, g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const pts: L.LatLngTuple[] = [];
    for (const o of items) {
      if (o.lat === null || o.lon === null) continue;
      const cat = catBy(o.category);
      const sel = o.id === selectedId;
      const icon = L.divIcon({
        className: '',
        html: `<div class="vmarker${sel ? ' sel' : ''}${o.isDemo ? ' demo' : ''}"><span>${GLYPH[cat?.icon ?? ''] ?? '📍'}</span></div>`,
        iconSize: [36, 44], iconAnchor: [18, 42],
      });
      const mk = L.marker([o.lat, o.lon], { icon, title: `${o.name} — ${o.service}`, keyboard: true, zIndexOffset: sel ? 1000 : 0 });
      mk.on('click', (e) => { L.DomEvent.stopPropagation(e); onSelect(o); });
      mk.addTo(g);
      pts.push([o.lat, o.lon]);
    }
    const key = items.map((o) => o.id).join(',') + (position ? `@${radiusKm}` : '');
    if (key !== fitted.current) {
      fitted.current = key;
      if (position && radiusKm) m.fitBounds(L.latLng(position.lat, position.lon).toBounds(radiusKm * 2000), { padding: [24, 24] });
      else if (pts.length) m.fitBounds(L.latLngBounds(pts), { padding: [32, 32], maxZoom: 15 });
    }
  }, [items, selectedId, position, radiusKm, catBy, onSelect]);

  // Mövqe, radius dairəsi və seçilmiş elana xətt
  useEffect(() => {
    const g = me.current;
    if (!g) return;
    g.clearLayers();
    if (!position) return;
    const p: L.LatLngTuple = [position.lat, position.lon];
    if (radiusKm) {
      L.circle(p, { radius: radiusKm * 1000, color: '#0A7D68', weight: 2, fillColor: '#0A7D68', fillOpacity: 0.08, interactive: false }).addTo(g);
    }
    const sel = items.find((o) => o.id === selectedId);
    if (sel && sel.lat !== null && sel.lon !== null) {
      const d = distanceMeters(position, { lat: sel.lat, lon: sel.lon });
      L.polyline([p, [sel.lat, sel.lon]], { color: '#F2A33A', weight: 3, dashArray: '6 8', interactive: false }).addTo(g);
      L.tooltip({ permanent: true, direction: 'center', className: 'vdist' })
        .setLatLng([(position.lat + sel.lat) / 2, (position.lon + sel.lon) / 2])
        .setContent(`${formatDistance(d)} · ~${walkMinutes(d)} dəq`).addTo(g);
    }
    L.circleMarker(p, { radius: 9, color: '#fff', weight: 3, fillColor: '#2F6FED', fillOpacity: 1 }).bindTooltip('Sən buradasan').addTo(g);
  }, [position, radiusKm, selectedId, items]);

  return <div ref={box} className="map" role="region" aria-label="Xəritə: elanlar və sənin mövqeyin" />;
}

/** Xəritənin altında seçilmiş elan kartı. */
export function MapCard({ offer, position, category, onOpen, onClose }: {
  offer: Offer; position: Point | null; category?: Category; onOpen: () => void; onClose: () => void;
}) {
  const d = position && offer.lat !== null && offer.lon !== null ? distanceMeters(position, { lat: offer.lat, lon: offer.lon }) : null;
  return (
    <div className="map-card" role="dialog" aria-label={offer.name}>
      <button type="button" className="map-card-body" onClick={onOpen}>
        <strong>{offer.name}</strong>
        <span>{offer.service}</span>
        <span className="row">
          <b>{formatPrice(offer)} <small>{unitLabel(offer.unit)}</small></b>
          {d !== null && <em>{formatDistance(d)} · ~{walkMinutes(d)} dəq piyada</em>}
          {category && <small>{category.name}</small>}
        </span>
      </button>
      <button type="button" className="btn btn-ghost icon-btn" aria-label="Bağla" onClick={onClose}>✕</button>
    </div>
  );
}
