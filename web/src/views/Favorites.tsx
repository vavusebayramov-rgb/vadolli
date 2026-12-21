import { Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { distanceMeters, type Point } from '../lib/geo';
import type { Meta, Offer } from '../lib/types';
import { Empty } from '../components/Empty';
import { OfferCard, SkeletonCard } from '../components/OfferCard';
import { t } from '../lib/i18n';

interface Props { meta: Meta | null; ids: string[]; position: Point | null; onFav: (id: string) => void; onOpen: (o: Offer) => void; onGone: (ids: string[]) => void; onExplore: () => void }

export function Favorites({ meta, ids, position, onFav, onOpen, onGone, onExplore }: Props) {
  const [items, setItems] = useState<Offer[] | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.allSettled(ids.map((id) => api.offer(id))).then((rs) => {
      if (!alive) return;
      const ok: Offer[] = [], gone: string[] = [];
      rs.forEach((r, i) => (r.status === 'fulfilled' ? ok.push(r.value) : (r.reason?.status === 404 && gone.push(ids[i]))));
      setItems(ok);
      if (gone.length) onGone(gone);
    });
    return () => { alive = false; };
  }, [ids.join(',')]); // eslint-disable-line

  return (
    <div className="container">
      <header className="page-head"><h1>{t('Seçilmişlər')}</h1><p>{t('Bu cihazda saxlanılır — hesab tələb olunmur.')}</p></header>
      {!items ? (
        <div className="grid">{ids.slice(0, 6).map((id) => <SkeletonCard key={id} />)}</div>
      ) : items.length === 0 ? (
        <Empty icon={<Heart />} title={t('Hələ seçilmiş yoxdur')} text={t('Bəyəndiyin elanda ♡ düyməsini seç ki, sonra tez tapasan.')}
          action={<button className="btn btn-primary" onClick={onExplore}>{t('Kəşf etməyə başla')}</button>} />
      ) : (
        <div className="grid">
          {items.map((o) => (
            <OfferCard key={o.id} offer={o} category={meta?.categories.find((c) => c.slug === o.category)}
              distance={position && o.lat !== null && o.lon !== null ? distanceMeters(position, { lat: o.lat, lon: o.lon }) : undefined}
              favorite onFavorite={() => onFav(o.id)} onOpen={() => onOpen(o)} />
          ))}
        </div>
      )}
    </div>
  );
}
