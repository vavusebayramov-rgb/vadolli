import { ClipboardList, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Meta, Offer, OfferState } from '../lib/types';
import { Empty } from '../components/Empty';
import { OfferCard, SkeletonCard } from '../components/OfferCard';
import { t } from '../lib/i18n';

interface Props { meta: Meta | null; reloadKey: number; isFav: (id: string) => boolean; onFav: (id: string) => void; onOpen: (o: Offer) => void; onAdd: () => void }

const FILTERS: Array<[OfferState | '', string]> = [['', 'Hamısı'], ['pending', 'Gözləyir'], ['approved', 'Yayımda'], ['rejected', 'Rədd'], ['hidden', 'Gizli']];

export function MyOffers({ meta, reloadKey, isFav, onFav, onOpen, onAdd }: Props) {
  const [items, setItems] = useState<Offer[] | null>(null);
  const [filter, setFilter] = useState<OfferState | ''>('');
  const [error, setError] = useState('');
  useEffect(() => { api.mine().then(setItems).catch((e) => { setError(e.message); setItems([]); }); }, [reloadKey]);
  const shown = items?.filter((o) => !filter || o.state === filter);
  const count = (s: OfferState | '') => items?.filter((o) => !s || o.state === s).length ?? 0;

  return (
    <div className="container">
      <header className="page-head">
        <h1>{t('Elanlarım')}</h1>
        <button className="btn btn-primary" onClick={onAdd}><Plus /> {t('Yeni elan')}</button>
        <p>{t('Yeni elan moderator təsdiqindən sonra başqalarına görünür.')}</p>
      </header>
      <div className="tabs" role="tablist" aria-label={t('Status')}>
        {FILTERS.map(([s, label]) => (
          <button key={s} role="tab" aria-selected={filter === s} onClick={() => setFilter(s)}>
            {t(label)} {items && <span style={{ color: 'var(--muted)', fontWeight: 500 }}>({count(s)})</span>}
          </button>
        ))}
      </div>
      <div style={{ paddingTop: 'var(--s-4)' }}>
        {error && <p className="notice error">{error}</p>}
        {!shown ? <div className="grid"><SkeletonCard /><SkeletonCard /></div> : shown.length === 0 ? (
          <Empty icon={<ClipboardList />} title={t('Burada elan yoxdur')} text={t('Xidmətini və ya məhsulunu əlavə et — yaxınlıqdakı alıcılar tapsın.')}
            action={<button className="btn btn-primary" onClick={onAdd}><Plus /> {t('Elan əlavə et')}</button>} />
        ) : (
          <div className="grid">
            {shown.map((o) => (
              <OfferCard key={o.id} offer={o} showState category={meta?.categories.find((c) => c.slug === o.category)}
                favorite={isFav(o.id)} onFavorite={() => onFav(o.id)} onOpen={() => onOpen(o)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
