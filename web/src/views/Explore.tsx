import {
  Clock, LayoutGrid, LocateFixed, LocateOff, Map as MapIcon, MapPin, Mic, MicOff, Search, SearchX, Sparkles, UserRound, X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, type OfferQuery } from '../lib/api';
import { distanceMeters, RADII_KM, radiusLabel, roundedBbox, type Point } from '../lib/geo';
import { groupsOf } from '../lib/catalog';
import { kindLabel } from '../lib/format';
import { L, t } from '../lib/i18n';
import { listen, voiceSupported } from '../lib/voice';
import { MapCard, MapView } from '../components/MapView';
import type { Meta, Offer } from '../lib/types';
import { CategoryIcon } from '../components/icons';
import { OfferCard, SkeletonCard } from '../components/OfferCard';
import { Empty } from '../components/Empty';
import { useToast } from '../components/Toast';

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
  /** Satıcı profili: yalnız bu satıcının elanları */
  seller: string | null;
  onClearSeller: () => void;
}

type Sort = 'near' | 'price' | 'recent';

function useDebounced<T>(value: T, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export function Explore({ meta, position, geoBusy, onLocate, onForget, onPickPosition, isFav, onFav, onOpen, reloadKey, seller, onClearSeller }: Props) {
  const [q, setQ] = useState('');
  const [category, setCategoryState] = useState('');
  const [sub, setSub] = useState('');
  const [view, setView] = useState<'list' | 'map'>('list');
  const [radiusKm, setRadiusKm] = useState<number | null>(null);
  const [selected, setSelected] = useState<Offer | null>(null);
  const setCategory = (c: string) => { setCategoryState(c); setSub(''); };
  const [kind, setKind] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [openNow, setOpenNow] = useState(false);
  const [sort, setSort] = useState<Sort>('recent');
  const [items, setItems] = useState<Offer[] | null>(null);
  const [error, setError] = useState('');
  const [bbox, setBbox] = useState<string | null>(null);
  const [viewBox, setViewBox] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ lat: number; lon: number } | null>(null);
  const [understood, setUnderstood] = useState<string[] | null>(null);
  const [listening, setListening] = useState(false);
  const [parsing, setParsing] = useState(false);
  const toast = useToast();
  const dq = useDebounced(q);
  const dMax = useDebounced(maxPrice);

  useEffect(() => { if (position) setSort('near'); else if (sort === 'near') setSort('recent'); }, [position]); // eslint-disable-line

  useEffect(() => {
    let alive = true;
    const query: OfferQuery = {
      q: dq.trim() || undefined, category: category || undefined, sub: sub || undefined, kind: kind || undefined, limit: 500,
      maxPrice: dMax === '' ? undefined : Number(dMax), sort: sort === 'price' ? 'price' : 'recent',
      openNow: openNow || undefined, seller: seller ?? undefined, bbox: bbox ?? undefined,
    };
    setError('');
    api.offers(query).then((r) => alive && setItems(r.items)).catch((e) => alive && (setError(e.message), setItems([])));
    return () => { alive = false; };
  }, [dq, category, sub, kind, dMax, sort, openNow, seller, bbox, reloadKey]);

  const sorted = useMemo(() => {
    if (!items) return null;
    if (!position) return items;
    const d = (o: Offer) => (o.lat !== null && o.lon !== null ? distanceMeters(position, { lat: o.lat, lon: o.lon }) : Infinity);
    const within = radiusKm ? items.filter((o) => d(o) <= radiusKm * 1000) : items;
    return sort === 'near' ? [...within].sort((a, b) => d(a) - d(b)) : within;
  }, [items, sort, position, radiusKm]);

  /** Sərbəst mətn / səs → server filtrləri (4 dildə). */
  async function smartSearch(text: string) {
    if (!text.trim()) return;
    setParsing(true);
    try {
      const p = await api.parse(text);
      setCategoryState(p.category ?? ''); setSub(p.sub ?? ''); setQ(p.q);
      setMaxPrice(p.maxPrice === null ? '' : String(p.maxPrice)); setOpenNow(p.openNow);
      if (p.sort === 'price') setSort('price');
      if (p.area) {
        // Rayon: mərkəzi ətrafında ~2 km pəncərə; alıcının öz mövqeyi dəyişmir.
        const dLat = 2 / 111, dLon = 2 / (111 * Math.cos((p.area.lat * Math.PI) / 180));
        setBbox(roundedBbox({ south: p.area.lat - dLat, west: p.area.lon - dLon, north: p.area.lat + dLat, east: p.area.lon + dLon }));
        setFocus({ lat: p.area.lat, lon: p.area.lon });
      } else {
        setBbox(null);
        if (p.near && !position) onLocate();
      }
      setUnderstood(p.chips);
      if (p.relaxed) toast(t('Dəqiq uyğunluq yoxdur — oxşar nəticələr göstərilir.'));
    } catch (e) { toast((e as Error).message, 'error'); } finally { setParsing(false); }
  }

  function startVoice() {
    setListening(true);
    listen((text) => { setQ(text); smartSearch(text); },
      (code) => toast(code === 'not-allowed' ? t('Mikrofona icazə verilmədi.') : code === 'unsupported'
        ? t('Bu brauzer səsli axtarışı dəstəkləmir.') : t('Səs tanınmadı. Yenidən cəhd et.'), 'error'),
      () => setListening(false));
  }

  const groups = groupsOf(meta, category);
  const onSelect = useCallback((o: Offer | null) => setSelected(o), []);
  const onBounds = useCallback((b: { south: number; west: number; north: number; east: number }) => setViewBox(roundedBbox(b)), []);

  const catBy = useCallback((slug: string) => meta?.categories.find((c) => c.slug === slug), [meta]);
  const dist = (o: Offer) => (position && o.lat !== null && o.lon !== null ? distanceMeters(position, { lat: o.lat, lon: o.lon }) : undefined);
  const filtersOn = !!(q || category || kind || maxPrice || radiusKm || openNow || bbox);
  const reset = () => { setQ(''); setCategory(''); setKind(''); setMaxPrice(''); setRadiusKm(null); setOpenNow(false); setBbox(null); setUnderstood(null); };

  return (
    <>
      <section className="hero container" aria-labelledby="hero-title">
        <div className="location-row">
          <span className="pill"><MapPin aria-hidden /> {meta?.city ?? 'İstanbul'}</span>
          {position ? (
            <button type="button" className="pill on" onClick={onForget} title={t('Məkan yalnız bu cihazda istifadə olunur')}>
              <LocateFixed aria-hidden /> {t('GPS aktiv · Məkanı unut')}
            </button>
          ) : (
            <button type="button" className="pill" onClick={onLocate} disabled={geoBusy}>
              {geoBusy ? <LocateOff aria-hidden className="spin" /> : <LocateFixed aria-hidden />}
              {geoBusy ? t('Məkan axtarılır…') : t('Yaxınlığı göstər')}
            </button>
          )}
        </div>
        {seller ? (
          <div className="seller-head">
            <UserRound aria-hidden /><h1 id="hero-title">@{seller}</h1>
            <button type="button" className="btn" onClick={onClearSeller}><X /> {t('Bütün elanlar')}</button>
          </div>
        ) : (<>
          <h1 id="hero-title">{t('Bu gün nəyə ehtiyacın var?')}</h1>
          <p className="lead">{t('İstanbulda turist üçün hər şeyin qiyməti bir yerdə: müqayisə et, yaxınlıqda tap.')}</p>
        </>)}
        <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); smartSearch(q); }}>
          <Search aria-hidden />
          <label htmlFor="q" className="sr-only">{t('Məhsul və ya xidmət axtar')}</label>
          <input id="q" type="search" value={q} onChange={(e) => { setQ(e.target.value); setUnderstood(null); }}
            placeholder={t('“Taksimdə ucuz hostel”, “300 liradan ucuz dönər”…')} autoComplete="off" enterKeyHint="search" />
          {q && <button type="button" className="btn btn-ghost icon-btn clear" aria-label={t('Axtarışı təmizlə')} onClick={() => { setQ(''); setUnderstood(null); }}><X /></button>}
          {q.trim().split(/\s+/).length > 1 && (
            <button type="submit" className="btn btn-ghost icon-btn smart" disabled={parsing} aria-label={t('Ağıllı axtarış')} title={t('Ağıllı axtarış')}><Sparkles /></button>
          )}
          {voiceSupported && (
            <button type="button" className={'btn icon-btn mic' + (listening ? ' on' : '')} onClick={startVoice} disabled={listening}
              aria-label={listening ? t('Dinləyirəm…') : t('Səslə axtar')} title={t('Səslə axtar')}>
              {listening ? <MicOff /> : <Mic />}
            </button>
          )}
        </form>
        {understood && understood.length > 0 && (
          <p className="understood" aria-live="polite"><Sparkles aria-hidden /> {t('Başa düşdüm:')} {understood.map((c) => <span key={c} className="chip mini">{c}</span>)}</p>
        )}
        <div className="chips" role="group" aria-label={t('Kateqoriyalar')}>
          <button type="button" className="chip" aria-pressed={!category} onClick={() => setCategory('')}>{t('Hamısı')}</button>
          {meta?.categories.map((c) => (
            <button type="button" key={c.slug} className="chip" aria-pressed={category === c.slug}
              onClick={() => setCategory(category === c.slug ? '' : c.slug)}>
              <CategoryIcon icon={c.icon} /> {L(c)}
            </button>
          ))}
        </div>
        {groups.length > 0 && (
          <div className="chips subchips" role="group" aria-label={t('Alt qruplar')}>
            <button type="button" className="chip" aria-pressed={!sub} onClick={() => setSub('')}>{t('Hamısı')}</button>
            {groups.map((g) => (
              <button type="button" key={g.slug} className="chip" aria-pressed={sub === g.slug} onClick={() => setSub(sub === g.slug ? '' : g.slug)}>
                {L(g)}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="container" aria-labelledby="results-title">
        <div className="toolbar">
          <h2 id="results-title" className="count" aria-live="polite">
            {sorted ? t('{n} nəticə', { n: sorted.length }) : t('Yüklənir…')}
          </h2>
          <div className="filters">
          <div className="segmented" role="group" aria-label={t('Görünüş')} style={{ minWidth: 190 }}>
            <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}><LayoutGrid size={16} /> {t('Siyahı')}</button>
            <button type="button" aria-pressed={view === 'map'} onClick={() => setView('map')}><MapIcon size={16} /> {t('Xəritə')}</button>
          </div>
          <button type="button" className="chip" aria-pressed={openNow} onClick={() => setOpenNow(!openNow)}><Clock size={16} /> {t('İndi açıq')}</button>
          <label className="sr-only" htmlFor="radius">{t('Radius')}</label>
          <select id="radius" className="select" value={radiusKm ?? ''} disabled={!position}
            title={position ? t('Mövqeyindən bu məsafədəki elanlar') : t('Radius üçün GPS-i aç və ya xəritədə mövqe seç')}
            onChange={(e) => setRadiusKm(e.target.value ? Number(e.target.value) : null)}>
            <option value="">{position ? t('Radius: hamısı') : t('Radius (GPS lazımdır)')}</option>
            {RADII_KM.map((r) => <option key={r} value={r}>{t('Radius')}: {radiusLabel(r)}</option>)}
          </select>
          <label className="sr-only" htmlFor="kind">{t('Fəaliyyət növü')}</label>
          <select id="kind" className="select" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">{t('Bütün növlər')}</option>
            {meta?.kinds.map((k) => <option key={k} value={k}>{kindLabel(k)}</option>)}
          </select>
          <label className="sr-only" htmlFor="max">{t('Maksimum qiymət')}</label>
          <input id="max" className="select" style={{ width: 120, backgroundImage: 'none', paddingRight: 12 }} type="number" min={0}
            inputMode="numeric" placeholder={t('Maks. ₺')} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
          <label className="sr-only" htmlFor="sort">{t('Sıralama')}</label>
          <select id="sort" className="select" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="near" disabled={!position}>{t('Ən yaxın')}{position ? '' : ` ${t('(GPS lazımdır)')}`}</option>
            <option value="price">{t('Ən ucuz')}</option>
            <option value="recent">{t('Ən yeni')}</option>
          </select>
          </div>
        </div>

        {bbox && (
          <p className="notice"><MapPin aria-hidden /><span>{t('Yalnız seçilmiş xəritə ərazisi göstərilir.')}</span>
            <button type="button" className="btn btn-ghost" onClick={() => setBbox(null)}><X /> {t('Ərazi filtrini sil')}</button></p>
        )}
        {error && <p className="notice error" role="alert">{error}</p>}

        {!sorted ? (
          <div className="grid" aria-busy="true">{Array.from({ length: 6 }, (_, i) => <SkeletonCard key={i} />)}</div>
        ) : view === 'map' ? (
          <div className="map-wrap">
            <MapView items={sorted} position={position} radiusKm={radiusKm} catBy={catBy} focus={focus} onBounds={onBounds}
              selectedId={selected?.id} onSelect={onSelect} onPickPosition={(p) => { onPickPosition(p); if (!radiusKm) setRadiusKm(2); }} />
            <div className="map-tools">
              {bbox ? null : viewBox && (
                <button type="button" className="btn" onClick={() => setBbox(viewBox)}><Search /> {t('Bu ərazidə axtar')}</button>
              )}
            </div>
            {selected && (
              <MapCard offer={selected} position={position} category={catBy(selected.category)}
                onOpen={() => onOpen(selected)} onClose={() => setSelected(null)} />
            )}
            <p className="map-hint">
              {position ? t('Mavi nöqtə — sənin mövqeyin (yalnız bu cihazda). Marker seç: məsafə və piyada vaxtı görünəcək.')
                : t('GPS olmadan: xəritədə sağ klik et (telefonda uzun bas) — mövqeyin həmin nöqtə sayılacaq.')}
            </p>
          </div>
        ) : sorted.length === 0 ? (
          <Empty icon={<SearchX />} title={t('Heç nə tapılmadı')}
            text={t('Başqa söz yoxla və ya filtrləri sıfırla. Azərbaycan hərfləri olmadan da yaza bilərsən: “shalvar”.')}
            action={filtersOn ? <button className="btn" onClick={reset}>{t('Filtrləri sıfırla')}</button> : undefined} />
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
