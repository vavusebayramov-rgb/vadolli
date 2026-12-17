import { BarChart3, Clock, Flag, Heart, Map, MapPin, Navigation, Store, Tag, Trash2, Info } from 'lucide-react';
import { assetUrl } from '../lib/api';
import { formatDate, formatPrice, stateLabel, unitLabel } from '../lib/format';
import { formatDistance, mapUrl } from '../lib/geo';
import type { Category, Offer } from '../lib/types';
import { CategoryIcon } from './icons';
import { Sheet } from './Sheet';

interface Props {
  offer: Offer | null;
  category?: Category;
  distance?: number;
  favorite: boolean;
  onClose: () => void;
  onFavorite: () => void;
  onCompare: () => void;
  onReport: () => void;
  onDelete: () => void;
}

export function OfferDetail({ offer, category, distance, favorite, onClose, onFavorite, onCompare, onReport, onDelete }: Props) {
  const photo = offer && assetUrl(offer.photoUrl);
  const canCompare = !!offer?.unit && offer.state === 'approved';
  return (
    <Sheet
      open={!!offer}
      title={offer?.name ?? ''}
      onClose={onClose}
      footer={offer && (
        <>
          <button type="button" className={'btn' + (favorite ? ' btn-ghost active' : '')} onClick={onFavorite} aria-pressed={favorite}>
            <Heart style={favorite ? { fill: 'currentColor', color: '#D93A3A' } : undefined} /> {favorite ? 'Seçilib' : 'Seçilmişlərə'}
          </button>
          {canCompare && (
            <button type="button" className="btn btn-primary" onClick={onCompare}><BarChart3 /> Qiymətləri müqayisə et</button>
          )}
        </>
      )}
    >
      {offer && (
        <>
          <div className="detail-media">
            {photo ? <img src={photo} alt={offer.name} /> : <div className="placeholder"><CategoryIcon icon={category?.icon} /></div>}
          </div>
          <div className="detail-title">
            <div className="actions" style={{ marginBottom: 8 }}>
              {offer.mine && <span className={'badge ' + offer.state}>{stateLabel[offer.state]}</span>}
              {offer.isDemo && <span className="badge">Nümunə profil</span>}
            </div>
            <p className="price">{formatPrice(offer)} <small>{unitLabel(offer.unit)}</small></p>
            <p>{offer.service}</p>
          </div>
          <dl className="facts">
            <div className="fact"><Tag aria-hidden /><dt>Kateqoriya</dt><dd>{category?.name ?? offer.category}</dd></div>
            <div className="fact"><Store aria-hidden /><dt>Fəaliyyət</dt><dd>{offer.kind}</dd></div>
            <div className="fact"><MapPin aria-hidden /><dt>Ərazi</dt><dd>{offer.area}, {offer.city}</dd></div>
            {distance !== undefined && Number.isFinite(distance) && (
              <div className="fact"><Navigation aria-hidden /><dt>Məsafə</dt><dd>{formatDistance(distance)} <small style={{ color: 'var(--muted)', fontWeight: 400 }}>(düz xətt)</small></dd></div>
            )}
            <div className="fact"><Clock aria-hidden /><dt>İş saatları</dt><dd>{offer.hours || 'Göstərilməyib'}</dd></div>
          </dl>
          {offer.notes && <p style={{ color: 'var(--ink-2)' }}>{offer.notes}</p>}
          <div className="actions">
            {offer.lat !== null && offer.lon !== null && (
              <a className="btn" href={mapUrl(offer.lat, offer.lon)} target="_blank" rel="noopener noreferrer"><Map /> Xəritədə aç</a>
            )}
            {!offer.mine && offer.state === 'approved' && (
              <button type="button" className="btn btn-ghost" onClick={onReport}><Flag /> Şikayət et</button>
            )}
            {offer.mine && (
              <button type="button" className="btn btn-danger" onClick={onDelete}><Trash2 /> Elanı sil</button>
            )}
          </div>
          <p className="notice"><Info aria-hidden />
            <span>{offer.isDemo ? 'Nümunə məlumat: qiymət və saatlar real deyil.' : `Yenilənib: ${formatDate(offer.updatedAt)}. Məlumatın düzgünlüyünə satıcı cavabdehdir.`}</span>
          </p>
        </>
      )}
    </Sheet>
  );
}
