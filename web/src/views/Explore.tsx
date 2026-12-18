import { LayoutGrid, LocateFixed, LocateOff, Map as MapIcon, MapPin, Search, SearchX, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, type OfferQuery } from '../lib/api';
import { distanceMeters, RADII_KM, radiusLabel, type Point } from '../lib/geo';
import { groupsOf } from '../lib/catalog';
import { MapCard, MapView } from '../components/MapView';
import type { Meta, Offer } from '../lib/types';
import { CategoryIcon } from '../components/icons';
import { OfferCard, SkeletonCard } from '../components/OfferCard';
import { Empty } from '../components/Empty';

interface Props {
  meta: Meta | null;
  position: Point | null;
  geoBusy: boolean;
  onLocate: () => void;
  onForget: () => void;
  onPickPosition: (p: Point) => void;
  isFav: (id: string) => boolean;
  onFav: (id: string) => void;
  onOpen: (o: Offer) => void;
  reloadKey: number;
}

type Sort = 'near' | 'price' | 'recent';

function useDebounced<T>(value: T, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export function Explore({ meta, position, geoBusy, onLocate, onForget, onPickPosition, isFav, onFav, onOpen, reloadKey }: Props) {
  const [q, setQ] = useState('');
  const [category, setCategoryState] = useState('');
  const [sub, setSub] = useState('');
  const [view, setView] = useState<'list' | 'map'>('list');
  const [radiusKm, setRadiusKm] = useState<number | null>(null);
  const [selected, setSelected] = useState<Offer | null>(null);
  const setCategory = (c: string) => { setCategoryState(c); setSub(''); };
  const [kind, setKind] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState<Sort>('recent');
  const [items, setItems] = useState<Offer[] | null>(null);
  const [error, setError] = useState('');
  const dq = useDebounced(q);
  const dMax = useDebounced(maxPrice);

  useEffect(() => { if (position) setSort('near'); else if (sort === 'near') setSort('recent'); }, [position]); // eslint-disable-line

  useEffect(() => {
    let alive = true;
    const query: OfferQuery = {
      q: dq.trim() || undefined, category: category || undefined, sub: sub || undefined, kind: kind || undefined, limit: 500,
      maxPrice: dMax === '' ? undefined : Number(dMax), sort: sort === 'price' ? 'price' : 'recent',
    };
    setError('');
    api.offers(query).then((r) => alive && setItems(r.items)).catch((e) => alive && (setError(e.message), setItems([])));
    return () => { alive = false; };
  }, [dq, category, sub, kind, dMax, sort, reloadKey]);

  const sorted = useMemo(() => {
    if (!items) return null;
    if (!position) return items;
    const d = (o: Offer) => (o.lat !== null && o.lon !== null ? distanceMeters(position, { lat: o.lat, lon: o.lon }) : Infinity);
    const within = radiusKm ? items.filter((o) => d(o) <= radiusKm * 1000) : items;
    return sort === 'near' ? [...within].sort((a, b) => d(a) - d(b)) : within;
  }, [items, sort, position, radiusKm]);

  const groups = groupsOf(meta, category);
  const onSelect = useCallback((o: Offer | null) => setSelected(o), []);

  const catBy = useCallback((slug: string) => meta?.categories.find((c) => c.slug === slug), [meta]);
  const dist = (o: Offer) => (position && o.lat !== null && o.lon !== null ? distanceMeters(position, { lat: o.lat, lon: o.lon }) : undefined);
  const filtersOn = !!(q || category || kind || maxPrice || radiusKm);

  return (
    <>
      <section className="hero container" aria-labelledby="hero-title">
        <div className="location-row">
          <span className="pill"><MapPin aria-hidden /> {meta?.city ?? 'İstanbul'}</span>
          {position ? (
            <button type="button" className="pill on" onClick={onForget} title="Məkan yalnız bu cihazda istifadə olunur">
              <LocateFixed aria-hidden /> GPS aktiv · Məkanı unut
            </button>
          ) : (
            <button type="button" className="pill" onClick={onLocate} disabled={geoBusy}>
              {geoBusy ? <LocateOff aria-hidden className="spin" /> : <LocateFixed aria-hidden />}
              {geoBusy ? 'Məkan axtarılır…' : 'Yaxınlığı göstər'}
            </button>
          )}
        </div>
        <h1 id="hero-title">Bu gün nəyə ehtiyacın var?</h1>
        <p className="lead">Yaxınlıqdakı məhsul və xidmətləri tap, qiymətləri müqayisə et.</p>
        <div className="search" role="search">
          <Search aria-hidden />
          <label htmlFor="q" className="sr-only">Məhsul və ya xidmət axtar</label>
          <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)}
            placeholder="İskender, hostel, eSIM, hamam, Boğaz turu…" autoComplete="off" enterKeyHint="search" />
          {q && <button type="button" className="btn btn-ghost icon-btn clear" aria-label="Axtarışı təmizlə" onClick={() => setQ('')}><X /></button>}
        </div>
        <div className="chips" role="group" aria-label="Kateqoriyalar">
          <button type="button" className="chip" aria-pressed={!category} onClick={() => setCategory('')}>Hamısı</button>
          {meta?.categories.map((c) => (
            <button type="button" key={c.slug} className="chip" aria-pressed={category === c.slug}
              onClick={() => setCategory(category === c.slug ? '' : c.slug)}>
              <CategoryIcon icon={c.icon} /> {c.name}
            </button>
          ))}
        </div>
        {groups.length > 0 && (
          <div className="chips subchips" role="group" aria-label="Alt qruplar">
            <button type="button" className="chip" aria-pressed={!sub} onClick={() => setSub('')}>Hamısı</button>
            {groups.map((g) => (
              <button type="button" key={g.slug} className="chip" aria-pressed={sub === g.slug} onClick={() => setSub(sub === g.slug ? '' : g.slug)}>
                {g.name}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="container" aria-labelledby="results-title">
        <div className="toolbar">
          <h2 id="results-title" className="count" aria-live="polite">
            {sorted ? `${sorted.length} nəticə` : 'Yüklənir…'}
          </h2>
          <div className="filters">
          <div className="segmented" role="group" aria-label="Görünüş" style={{ minWidth: 190 }}>
            <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}><LayoutGrid size={16} /> Siyahı</button>
            <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}><MapIcon size={16} /> Xəritə</button>
          </div>
          <label className="sr-only" htmlFor="radius">Radius</label>
          <select id="radius" className="select" value={radiusKm ?? ''} disabled={!position}
            title={position ? 'Mövqeyindən bu məsafədəki elanlar' : 'Radius üçün GPS-i aç və ya xəritədə mövqe seç'}
            onChange={(e) => setRadiusKm(e.target.value ? Number(e.target.value) : null)}>
            <option value="">{position ? 'Radius: hamısı' : 'Radius (GPS lazımdır)'}</option>
            {RADII_KM.map((r) => <option key={r} value={r}>Radius: {radiusLabel(r)}</option>)}
          </select>
          <label className="sr-only" htmlFor="kind">Fəaliyyət növü</label>
          <select id="kind" className="select" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">Bütün növlər</option>
            {meta?.kinds.map((k) => <option key={k}>{k}</option>)}
          </select>
          <label className="sr-only" htmlFor="max">Maksimum qiymət</label>
          <input id="max" className="select" style={{ width: 120, backgroundImage: 'none', paddingRight: 12 }} type="number" min={0}
            inputMode="numeric" placeholder="Maks. ₺" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
          <label className="sr-only" htmlFor="sort">Sıralama</label>
          <select id="sort" className="select" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="near" disabled={!position}>Ən yaxın{position ? '' : ' (GPS lazımdır)'}</option>
            <option value="price">Ən ucuz</option>
            <option value="recent">Ən yeni</option>
          </select>
          </div>
        </div>

        {error && <p className="notice error" role="alert">{error}</p>}

        {!sorted ? (
          <div className="grid" aria-busy="true">{Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} />)}</div>
        ) : view === 'map' ? (
          <div className="map-wrap">
            <MapView items={sorted} position={position} radiusKm={radiusKm} catBy={catBy}
              selectedId={selected?.id} onSelect={onSelect} onPickPosition={(p) => { onPickPosition(p); if (!radiusKm) setRadiusKm(2); }} />
            {selected && (
              <MapCard offer={selected} position={position} category={catBy(selected.category)}
                onOpen={() => onOpen(selected)} onClose={() => setSelected(null)} />
            )}
            <p className="map-hint">
              {position ? 'Mavi nöqtə — sənin mövqeyin (yalnız bu cihazda). Marker seç: məsafə və piyada vaxtı görünəcək.'
                : 'GPS olmadan: xəritədə sağ klik et (telefonda uzun bas) — mövqeyin həmin nöqtə sayılacaq.'}
            </p>
          </div>
        ) : sorted.length === 0 ? (
          <Empty icon={<SearchX />} title="Heç nə tapılmadı"
            text="Başqa söz yoxla və ya filtrləri sıfırla. Azərbaycan hərfləri olmadan da yaza bilərsən: “shalvar”."
            action={filtersOn ? <button className="btn" onClick={() => { setQ(''); setCategory(''); setKind(''); setMaxPrice(''); setRadiusKm(null); }}>Filtrləri sıfırla</button> : undefined} />
        ) : (
          <div className="grid">
            {sorted.map((o) => (
              <OfferCard key={o.id} offer={o} category={catBy(o.category)} distance={dist(o)}
                favorite={isFav(o.id)} onFavorite={() => onFav(o.id)} onOpen={() => onOpen(o)} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
