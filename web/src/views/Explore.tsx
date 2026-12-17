import { LocateFixed, LocateOff, MapPin, Search, SearchX, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { api, type OfferQuery } from '../lib/api';
import { distanceMeters, type Point } from '../lib/geo';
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

export function Explore({ meta, position, geoBusy, onLocate, onForget, isFav, onFav, onOpen, reloadKey }: Props) {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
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
      q: dq.trim() || undefined, category: category || undefined, kind: kind || undefined,
      maxPrice: dMax === '' ? undefined : Number(dMax), sort: sort === 'price' ? 'price' : 'recent',
    };
    setError('');
    api.offers(query).then((r) => alive && setItems(r.items)).catch((e) => alive && (setError(e.message), setItems([])));
    return () => { alive = false; };
  }, [dq, category, kind, dMax, sort, reloadKey]);

  const sorted = useMemo(() => {
    if (!items) return null;
    if (sort !== 'near' || !position) return items;
    const d = (o: Offer) => (o.lat !== null && o.lon !== null ? distanceMeters(position, { lat: o.lat, lon: o.lon }) : Infinity);
    return [...items].sort((a, b) => d(a) - d(b));
  }, [items, sort, position]);

  const catBy = (slug: string) => meta?.categories.find((c) => c.slug === slug);
  const dist = (o: Offer) => (position && o.lat !== null && o.lon !== null ? distanceMeters(position, { lat: o.lat, lon: o.lon }) : undefined);
  const filtersOn = !!(q || category || kind || maxPrice);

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
            placeholder="Şalvar qısaltma, dönər, təkər zənciri…" autoComplete="off" enterKeyHint="search" />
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
      </section>

      <section className="container" aria-labelledby="results-title">
        <div className="toolbar">
          <h2 id="results-title" className="count" aria-live="polite">
            {sorted ? `${sorted.length} nəticə` : 'Yüklənir…'}
          </h2>
          <div className="filters">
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
        ) : sorted.length === 0 ? (
          <Empty icon={<SearchX />} title="Heç nə tapılmadı"
            text="Başqa söz yoxla və ya filtrləri sıfırla. Azərbaycan hərfləri olmadan da yaza bilərsən: “shalvar”."
            action={filtersOn ? <button className="btn" onClick={() => { setQ(''); setCategory(''); setKind(''); setMaxPrice(''); }}>Filtrləri sıfırla</button> : undefined} />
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
