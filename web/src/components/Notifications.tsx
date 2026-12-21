import { Bell, CalendarCheck, CheckCircle2, Star, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import { t } from '../lib/i18n';
import type { AppNotification } from '../lib/types';
import { Empty } from './Empty';
import { Sheet } from './Sheet';
import { requestStatusLabel } from '../views/Requests';

/** Bildiriş mətni müştəridə, seçilmiş dildə qurulur (server yalnız növ + məlumat saxlayır). */
export function notificationText(n: AppNotification): string {
  const d = n.data;
  switch (n.type) {
    case 'offer_approved': return t('“{name}” elanın təsdiqləndi və yayımdadır.', { name: d.offerName ?? '' });
    case 'offer_rejected': return t('“{name}” elanın rədd edildi: {reason}', { name: d.offerName ?? '', reason: d.reason ?? '' });
    case 'request_new': return t('@{who} “{name}” üçün sorğu göndərdi.', { who: d.customer ?? '', name: d.offerName ?? '' });
    case 'request_status': return t('“{name}” sorğusu: {status} (@{who}).', { name: d.offerName ?? '', status: d.status ? requestStatusLabel(d.status) : '', who: d.by ?? '' });
    case 'rating_new': return t('@{who} “{name}” elanına {n} ulduz verdi.', { who: d.author ?? '', name: d.offerName ?? '', n: d.stars ?? 0 });
  }
}
const ICON = {
  offer_approved: <CheckCircle2 />, offer_rejected: <XCircle />, request_new: <CalendarCheck />, request_status: <CalendarCheck />, rating_new: <Star />,
};

export function NotificationsSheet({ open, onClose, onRead, onOpenOffer, onOpenRequests }: {
  open: boolean; onClose: () => void; onRead: () => void; onOpenOffer: (id: string) => void; onOpenRequests: () => void;
}) {
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!open) return;
    setItems(null);
    api.notifications().then((r) => { setItems(r.items); if (r.unread) api.readAll().then(onRead).catch(() => {}); })
      .catch((e) => setError(e.message));
  }, [open]); // eslint-disable-line
  return (
    <Sheet open={open} title={t('Bildirişlər')} onClose={onClose}>
      {error && <p className="notice error">{error}</p>}
      {items?.length === 0 && <Empty icon={<Bell />} title={t('Bildiriş yoxdur')} text={t('Elanın təsdiqlənəndə, sorğu və ya rəy gələndə burada görünəcək.')} />}
      <ul className="notif-list">
        {items?.map((n) => (
          <li key={n.id} className={n.readAt ? '' : 'unread'}>
            <button type="button" onClick={() => (n.type.startsWith('request') ? onOpenRequests() : n.data.offerId && onOpenOffer(n.data.offerId))}>
              <span className="ico" aria-hidden>{ICON[n.type]}</span>
              <span><span>{notificationText(n)}</span><small>{formatDate(n.createdAt)}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
