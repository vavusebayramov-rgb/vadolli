import { Heart, MapPin, Navigation } from 'lucide-react';
import { assetUrl } from '../lib/api';
import { formatPrice, stateLabel, unitLabel } from '../lib/format';
import { formatDistance } from '../lib/geo';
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

export function OfferCard({ offer, category, distance, favorite, onOpen, onFavorite, showState }: Props) {
  const photo = assetUrl(offer.photoUrl);
  return (
    <article className="card" onClick={onOpen}>
      <div className="card-media">
        {photo ? <img src={photo} alt="" loading="lazy" /> : (
          <div className="placeholder"><CategoryIcon icon={category?.icon} /></div>
        )}
        <div className="badges">
          {showState && <span className={'badge ' + offer.state}>{stateLabel[offer.state]}</span>}
          {offer.isDemo && <span className="badge demo">Nümunə</span>}
        </div>
      </div>
      <button
        type="button"
        className={'btn icon-btn fav' + (favorite ? ' on' : '')}
        aria-pressed={favorite}
        aria-label={favorite ? 'Seçilmişlərdən çıxar' : 'Seçilmişlərə əlavə et'}
        onClick={(e) => { e.stopPropagation(); onFavorite(); }}
      >
        <Heart />
      </button>
      <div className="card-body">
        <div className="card-meta">
          <span>{category?.name ?? offer.category}</span>·<span>{offer.kind}</span>
        </div>
        <h3>
          {/* Kartın əsas linki: klaviatura və ekran oxuyucu üçün */}
          <a href={`#offer-${offer.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); onOpen(); }}
             style={{ color: 'inherit', textDecoration: 'none' }}>
            {offer.name}
          </a>
        </h3>
        <p className="service">{offer.service}</p>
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
