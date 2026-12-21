import { CalendarCheck, Check, Inbox, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatDate, formatNumber, unitLabel } from '../lib/format';
import { t } from '../lib/i18n';
import type { BookingRequest, RequestStatus } from '../lib/types';
import { Empty } from '../components/Empty';
import { useToast } from '../components/Toast';

export const requestStatusLabel = (s: RequestStatus) => ({
  new: t('Cavab gözləyir'), accepted: t('Qəbul edildi'), declined: t('İmtina edildi'), cancelled: t('Ləğv edildi'),
})[s];
const BADGE: Record<RequestStatus, string> = { new: 'pending', accepted: 'approved', declined: 'rejected', cancelled: '' };

function RequestCard({ r, incoming, onChanged }: { r: BookingRequest; incoming: boolean; onChanged: () => void }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  async function act(status: 'accepted' | 'declined' | 'cancelled') {
    if (status === 'cancelled' && !confirm(t('Sorğu ləğv edilsin?'))) return;
    setBusy(true);
    try { await api.setRequestStatus(r.id, status, note.trim()); toast(requestStatusLabel(status)); onChanged(); }
    catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); }
  }
  return (
    <article className="mod-card" style={{ gridTemplateColumns: '1fr' }}>
      <div className="body">
        <div className="actions" style={{ alignItems: 'center' }}>
          <span className={'badge ' + BADGE[r.status]}>{requestStatusLabel(r.status)}</span>
          <small className="muted">{formatDate(r.createdAt)}</small>
        </div>
        <h3 style={{ fontSize: 'var(--fs-lg)' }}>{r.offerName}</h3>
        <p>{r.offerService} · {formatNumber(r.price)} ₺ {unitLabel(r.unit)}</p>
        <dl className="req-facts">
          <div><dt>{incoming ? t('Müştəri') : t('Satıcı')}</dt><dd>@{incoming ? r.customer : r.seller}</dd></div>
          <div><dt>{t('Say')}</dt><dd>{r.quantity}</dd></div>
          {(r.date || r.time) && <div><dt>{t('Vaxt')}</dt><dd>{[r.date, r.time].filter(Boolean).join(' · ')}</dd></div>}
          {incoming && r.contact && <div><dt>{t('Əlaqə')}</dt><dd>{r.contact}</dd></div>}
          {r.note && <div><dt>{t('Qeyd')}</dt><dd>{r.note}</dd></div>}
          {r.sellerNote && <div><dt>{t('Satıcının cavabı')}</dt><dd>{r.sellerNote}</dd></div>}
        </dl>
        {incoming && r.status === 'new' && (<>
          <div className="field">
            <label htmlFor={`sn-${r.id}`}>{t('Cavab qeydi')} <span className="hint">{t('(istəyə görə)')}</span></label>
            <input id={`sn-${r.id}`} className="input" maxLength={250} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="actions">
            <button className="btn btn-primary" disabled={busy} onClick={() => act('accepted')}><Check /> {t('Qəbul et')}</button>
            <button className="btn btn-danger" disabled={busy} onClick={() => act('declined')}><X /> {t('İmtina et')}</button>
          </div>
        </>)}
        {!incoming && (r.status === 'new' || r.status === 'accepted') && (
          <div className="actions"><button className="btn" disabled={busy} onClick={() => act('cancelled')}><X /> {t('Ləğv et')}</button></div>
        )}
      </div>
    </article>
  );
}

export function Requests({ reloadKey }: { reloadKey: number }) {
  const [tab, setTab] = useState<'mine' | 'incoming'>('mine');
  const [mine, setMine] = useState<BookingRequest[] | null>(null);
  const [incoming, setIncoming] = useState<BookingRequest[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    Promise.all([api.myRequests(), api.incomingRequests()])
      .then(([m, i]) => { setMine(m); setIncoming(i); setError(''); if (!m.length && i.length) setTab('incoming'); })
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load, reloadKey]);
  const list = tab === 'mine' ? mine : incoming;
  const newIncoming = incoming?.filter((r) => r.status === 'new').length ?? 0;
  return (
    <div className="container">
      <header className="page-head"><h1>{t('Sorğular')}</h1><p>{t('Rezervasiya və sifariş sorğuları. Ödəniş yerində edilir.')}</p></header>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'mine'} onClick={() => setTab('mine')}>{t('Göndərdiklərim')}</button>
        <button role="tab" aria-selected={tab === 'incoming'} onClick={() => setTab('incoming')}>
          {t('Mənə gələnlər')} {!!newIncoming && <span className="n">{newIncoming}</span>}
        </button>
      </div>
      {error && <p className="notice error">{error}</p>}
      <div className="mod-list">
        {list?.length === 0 && (
          <Empty icon={tab === 'mine' ? <CalendarCheck /> : <Inbox />} title={t('Sorğu yoxdur')}
            text={tab === 'mine' ? t('Elanda “Rezervasiya / sifariş” düyməsi ilə satıcıya sorğu göndər.') : t('Alıcılar elanlarına sorğu göndərəndə burada görünəcək.')} />
        )}
        {list?.map((r) => <RequestCard key={r.id} r={r} incoming={tab === 'incoming'} onChanged={load} />)}
      </div>
    </div>
  );
}
