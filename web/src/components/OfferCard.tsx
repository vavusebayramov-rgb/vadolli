import { serviceLabel } from '../lib/catalog';
import { Heart, MapPin, Navigation, Star } from 'lucide-react';
import { assetUrl } from '../lib/api';
import { formatPrice, kindLabel, stateLabel, unitLabel } from '../lib/format';
import { formatDistance } from '../lib/geo';
import { L, t } from '../lib/i18n';
import type { Category, Offer } from '../lib/types';
import { CategoryIcon } from './icons';

interface Props {
  offer: Offer;
  category?: Category;
  distance?: number;
  favorite: boolean;
  onOpen: () => void;
  onFavorite: () => void;
  showState?: boolean;
}

export function OpenBadge({ open }: { open: boolean | null }) {
  if (open === null) return null;
  return <span className={'badge ' + (open ? 'open' : 'closed')}>{open ? t('Açıqdır') : t('Bağlıdır')}</span>;
}

export function OfferCard({ offer, category, distance, favorite, onOpen, onFavorite, showState }: Props) {
  const photo = assetUrl(offer.photoUrl);
  return (
    <article className="card" onClick={onOpen}>
      <div className="card-media">
        {photo ? <img src={photo} alt="" loading="lazy" /> : (
          <div className="placeholder"><CategoryIcon icon={category?.icon} /></div>
        )}
        <div className="badges">
          {showState && <span className={'badge ' + offer.state}>{stateLabel(offer.state)}</span>}
          {offer.isDemo && <span className="badge demo" title={t('Sınaq məlumatı: real satıcı deyil')}>TEST</span>}
          {offer.state === 'approved' && <OpenBadge open={offer.openNow} />}
        </div>
      </div>
      <button
        type="button"
        className={'btn icon-btn fav' + (favorite ? ' on' : '')}
        aria-pressed={favorite}
        aria-label={favorite ? t('Seçilmişlərdən çıxar') : t('Seçilmişlərə əlavə et')}
        onClick={(e) => { e.stopPropagation(); onFavorite(); }}
      >
        <Heart />
      </button>
      <div className="card-body">
        <div className="card-meta">
          <span>{L(category) || offer.category}</span>·<span>{kindLabel(offer.kind)}</span>
          {offer.rating.count > 0 && (
            <span className="rating" aria-label={t('Reytinq {avg} / 5 ({n} rəy)', { avg: offer.rating.avg ?? 0, n: offer.rating.count })}>
              <Star aria-hidden /> {offer.rating.avg} <small>({offer.rating.count})</small>
            </span>
          )}
        </div>
        <h3>
          {/* Kartın əsas linki: klaviatura və ekran oxuyucu üçün */}
          <a href={`#offer-${offer.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onOpen(); }}
             style={{ color: 'inherit', textDecoration: 'none' }}>
            {offer.name}
          </a>
        </h3>
        <p className="service">{serviceLabel(offer)}</p>
        <p className="price">{formatPrice(offer)} <small>{unitLabel(offer.unit)}</small></p>
        <div className="card-foot">
          <MapPin aria-hidden /> <span>{offer.area}</span>
          {distance !== undefined && Number.isFinite(distance) && (
            <><Navigation aria-hidden style={{ marginLeft: 'auto' }} /> <span>{formatDistance(distance)}</span></>
          )}
        </div>
      </div>
    </article>
  );
}

export function SkeletonCard() {
  return (
    <div className="card is-skeleton" aria-hidden>
      <div className="card-media skeleton" style={{ borderRadius: 0 }} />
      <div className="card-body">
        <div className="skeleton" style={{ height: 12, width: '40%' }} />
        <div className="skeleton" style={{ height: 20, width: '75%' }} />
        <div className="skeleton" style={{ height: 14, width: '55%' }} />
        <div className="skeleton" style={{ height: 24, width: '35%', marginTop: 4 }} />
      </div>
    </div>
  );
}
