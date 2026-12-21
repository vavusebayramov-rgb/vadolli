import { serviceLabel } from '../lib/catalog';
import { CalendarCheck, Info } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatPrice, unitLabel } from '../lib/format';
import { t } from '../lib/i18n';
import type { Offer } from '../lib/types';
import { Sheet } from './Sheet';
import { useToast } from './Toast';

const today = () => new Date().toISOString().slice(0, 10);

/** Rezervasiya / sifariş sorğusu: ödəniş yerində, satıcı qəbul və ya imtina edir. */
export function RequestSheet({ offer, onClose, onSent }: { offer: Offer | null; onClose: () => void; onSent: () => void }) {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [note, setNote] = useState('');
  const [contact, setContact] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  useEffect(() => { setDate(''); setTime(''); setQuantity('1'); setNote(''); setError(''); }, [offer]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!offer) return;
    const q = Number(quantity);
    if (!Number.isInteger(q) || q < 1 || q > 100) return setError(t('Sayı yoxla (1–100).'));
    setBusy(true); setError('');
    try {
      await api.sendRequest(offer.id, { date: date || undefined, time: time || undefined, quantity: q, note: note.trim(), contact: contact.trim() });
      toast(t('Sorğu göndərildi. Satıcı cavab verəndə bildiriş alacaqsan.'));
      onSent();
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  return (
    <Sheet open={!!offer} title={t('Rezervasiya / sifariş')} onClose={onClose}
      footer={<button form="request-form" className="btn btn-primary btn-lg" disabled={busy || offer?.isDemo}><CalendarCheck /> {t('Sorğu göndər')}</button>}>
      {offer && (
        <form id="request-form" onSubmit={submit} className="form-section" noValidate>
          <p><strong>{offer.name}</strong> — {serviceLabel(offer)} · {formatPrice(offer)} {unitLabel(offer.unit)}</p>
          {offer.isDemo && <p className="notice warn"><Info aria-hidden /><span>{t('Bu TEST obyektidir: real satıcı yoxdur, sorğu göndərilmir.')}</span></p>}
          <div className="row-2">
            <div className="field">
              <label htmlFor="rq-date">{t('Tarix')} <span className="hint">{t('(istəyə görə)')}</span></label>
              <input id="rq-date" className="input" type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="rq-time">{t('Saat')} <span className="hint">{t('(istəyə görə)')}</span></label>
              <input id="rq-time" className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="rq-q">{t('Say')}{offer.unit && ` (${unitLabel(offer.unit).slice(2)})`}</label>
            <input id="rq-q" className="input" type="number" min={1} max={100} inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="rq-contact">{t('Əlaqə')} <span className="hint">{t('(yalnız satıcı görür)')}</span></label>
            <input id="rq-contact" className="input" maxLength={100} placeholder={t('Telefon, WhatsApp və ya otel adı')} value={contact} onChange={(e) => setContact(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="rq-note">{t('Qeyd')}</label>
            <textarea id="rq-note" className="textarea" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <p className="notice"><Info aria-hidden /><span>{t('Ödəniş tətbiqdə alınmır: yerində satıcıya ödəyirsən.')}</span></p>
          {error && <p className="notice error" role="alert">{error}</p>}
        </form>
      )}
    </Sheet>
  );
}
