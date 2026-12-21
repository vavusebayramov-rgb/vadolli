import {
  BarChart3, CalendarCheck, Clock, Flag, Globe, Heart, Info, Map, MapPin, MessageCircle, Navigation, Pencil, Phone, Route,
  Store, Tag, Trash2, UserRound,
} from 'lucide-react';
import { assetUrl } from '../lib/api';
import { formatDate, formatPrice, kindLabel, stateLabel, unitLabel } from '../lib/format';
import { directionsUrl, formatDistance, mapUrl, walkMinutes } from '../lib/geo';
import { groupOf, itemFor, money, priceVerdict, serviceLabel, verdictText } from '../lib/catalog';
import { L, t } from '../lib/i18n';
import type { Category, Meta, Offer, User } from '../lib/types';
import { CategoryIcon } from './icons';
import { OpenBadge } from './OfferCard';
import { Ratings } from './Ratings';
import { Sheet } from './Sheet';

interface Props {
  offer: Offer | null;
  meta: Meta | null;
  user: User | null;
  category?: Category;
  distance?: number;
  favorite: boolean;
  requireAuth: (reason: string, then: () => void) => void;
  onClose: () => void;
  onFavorite: () => void;
  onCompare: () => void;
  onReport: () => void;
  onDelete: () => void;
  onEdit: () => void;
  onRequest: () => void;
  onSeller: (username: string) => void;
  onRated: (avg: number | null, count: number) => void;
}

const waUrl = (n: string) => `https://wa.me/${n.replace(/[^0-9]/g, '')}`;

export function OfferDetail(p: Props) {
  const { offer, meta, category, distance, favorite } = p;
  const photo = offer && assetUrl(offer.photoUrl);
  const canCompare = !!offer?.unit && offer.state === 'approved';
  const item = offer ? itemFor(meta, offer) : undefined;
  const group = offer?.sub ? groupOf(meta, offer.category, offer.sub) : undefined;
  const hasContact = !!offer && !!(offer.phone || offer.whatsapp || offer.website);
  return (
    <Sheet
      open={!!offer}
      title={offer?.name ?? ''}
      onClose={p.onClose}
      footer={offer && (
        <>
          <button type="button" className={'btn' + (favorite ? ' btn-ghost active' : '')} onClick={p.onFavorite} aria-pressed={favorite}>
            <Heart style={favorite ? { fill: 'currentColor', color: '#D93A3A' } : undefined} /> {favorite ? t('Seçilib') : t('Seçilmişlərə')}
          </button>
          {canCompare && (
            <button type="button" className="btn btn-primary" onClick={p.onCompare}><BarChart3 /> {t('Qiymətləri müqayisə et')}</button>
          )}
        </>
      )}
    >
      {offer && (
        <>
          {offer.isDemo && (
            <p className="notice warn test-banner"><Info aria-hidden />
              <span><b>TEST</b> · {t('Sınaq obyekti: real satıcı deyil. Qiymət İstanbul üçün təxmini aralıqdan götürülüb.')}</span>
            </p>
          )}
          <div className="detail-media">
            {photo ? <img src={photo} alt={offer.name} /> : <div className="placeholder"><CategoryIcon icon={category?.icon} /></div>}
          </div>
          <div className="detail-title">
            <div className="actions" style={{ marginBottom: 8 }}>
              {offer.mine && <span className={'badge ' + offer.state}>{stateLabel(offer.state)}</span>}
              {offer.isDemo && <span className="badge demo">TEST</span>}
              {offer.state === 'approved' && <OpenBadge open={offer.openNow} />}
            </div>
            <p className="price">{formatPrice(offer)} <small>{unitLabel(offer.unit)}</small></p>
            <p>{serviceLabel(offer)}</p>
          </div>
          {item && (
            <p className="price-range">
              {t('İstanbulda adi qiymət:')} <b>{money(item.min)} – {money(item.max)}</b>
              <span className={'verdict ' + priceVerdict(offer.price, item)}>{verdictText(priceVerdict(offer.price, item))}</span>
            </p>
          )}
          <dl className="facts">
            <div className="fact"><Tag aria-hidden /><dt>{t('Kateqoriya')}</dt><dd>{L(category) || offer.category}{group ? ` · ${L(group)}` : ''}</dd></div>
            <div className="fact"><Store aria-hidden /><dt>{t('Fəaliyyət')}</dt><dd>{kindLabel(offer.kind)}</dd></div>
            <div className="fact"><MapPin aria-hidden /><dt>{t('Ərazi')}</dt><dd>{offer.area}, {offer.city}</dd></div>
            {distance !== undefined && Number.isFinite(distance) && (
              <div className="fact"><Navigation aria-hidden /><dt>{t('Məsafə')}</dt><dd>{formatDistance(distance)} <small style={{ color: 'var(--muted)', fontWeight: 400 }}>{t('(düz xətt · ~{n} dəq piyada)', { n: walkMinutes(distance) })}</small></dd></div>
            )}
            <div className="fact"><Clock aria-hidden /><dt>{t('İş saatları')}</dt><dd>{offer.hours ? t(offer.hours) : t('Göstərilməyib')}</dd></div>
            {offer.seller && (
              <div className="fact"><UserRound aria-hidden /><dt>{t('Satıcı')}</dt>
                <dd><button type="button" className="linkish" onClick={() => p.onSeller(offer.seller!.username)}>@{offer.seller.username} · {t('bütün elanları')}</button></dd>
              </div>
            )}
          </dl>
          {offer.notes && !offer.isDemo && <p style={{ color: 'var(--ink-2)' }}>{offer.notes}</p>}

          {hasContact && (
            <div className="actions contact">
              {offer.phone && <a className="btn" href={`tel:${offer.phone.replace(/[^+0-9]/g, '')}`}><Phone /> {t('Zəng et')}</a>}
              {offer.whatsapp && <a className="btn" href={waUrl(offer.whatsapp)} target="_blank" rel="noopener noreferrer"><MessageCircle /> WhatsApp</a>}
              {offer.website && <a className="btn" href={offer.website} target="_blank" rel="noopener noreferrer nofollow"><Globe /> {t('Sayt')}</a>}
            </div>
          )}
          <div className="actions">
            {offer.state === 'approved' && !offer.mine && (
              <button type="button" className="btn btn-primary" onClick={p.onRequest}><CalendarCheck /> {t('Rezervasiya / sifariş')}</button>
            )}
            {offer.lat !== null && offer.lon !== null && (
              <>
                <a className="btn" href={directionsUrl(offer.lat, offer.lon)} target="_blank" rel="noopener noreferrer"><Route /> {t('Yol göstər')}</a>
                <a className="btn" href={mapUrl(offer.lat, offer.lon)} target="_blank" rel="noopener noreferrer"><Map /> {t('Xəritədə aç')}</a>
              </>
            )}
            {!offer.mine && offer.state === 'approved' && (
              <button type="button" className="btn btn-ghost" onClick={p.onReport}><Flag /> {t('Şikayət et')}</button>
            )}
            {offer.mine && (<>
              <button type="button" className="btn" onClick={p.onEdit}><Pencil /> {t('Redaktə et')}</button>
              <button type="button" className="btn btn-danger" onClick={p.onDelete}><Trash2 /> {t('Elanı sil')}</button>
            </>)}
          </div>

          {offer.state === 'approved' && <Ratings offer={offer} user={p.user} requireAuth={p.requireAuth} onChanged={p.onRated} />}

          {!offer.isDemo && (
            <p className="notice"><Info aria-hidden />
              <span>{t('Yenilənib: {d}. Məlumatın düzgünlüyünə satıcı cavabdehdir.', { d: formatDate(offer.updatedAt) })}</span>
            </p>
          )}
        </>
      )}
    </Sheet>
  );
}
