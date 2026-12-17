import { Check, CheckCheck, EyeOff, Inbox, ShieldCheck, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, assetUrl } from '../lib/api';
import { formatDate, formatPrice, unitLabel } from '../lib/format';
import type { Meta, Offer, Report, ReviewEntry } from '../lib/types';
import { Empty } from '../components/Empty';
import { CategoryIcon } from '../components/icons';
import { useToast } from '../components/Toast';

type Tab = 'queue' | 'reports' | 'history';
const REPORT_LABEL: Record<Report['status'], string> = { open: 'Açıq', dismissed: 'Bağlandı', hidden: 'Elan gizlədildi', withdrawn: 'Elan silinib' };

function QueueItem({ offer, meta, onDone }: { offer: Offer; meta: Meta | null; onDone: () => void }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const cat = meta?.categories.find((c) => c.slug === offer.category);
  async function decide(decision: 'approved' | 'rejected') {
    if (decision === 'rejected' && !reason.trim()) return setError('İmtina səbəbini yaz — satıcı onu görəcək.');
    setBusy(true); setError('');
    try {
      await api.decide(offer.id, decision, reason.trim());
      toast(decision === 'approved' ? 'Elan təsdiqləndi.' : 'Elan rədd edildi.');
      onDone();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }
  const photo = assetUrl(offer.photoUrl);
  return (
    <article className="mod-card">
      {photo ? <img src={photo} alt={offer.name} /> : <div className="placeholder"><CategoryIcon icon={cat?.icon} /></div>}
      <div className="body">
        <div className="card-meta"><span>{cat?.name}</span>·<span>{offer.kind}</span>·<span>{formatDate(offer.createdAt)}</span></div>
        <h3 style={{ fontSize: 'var(--fs-lg)' }}>{offer.name}</h3>
        <p>{offer.service} — <strong>{formatPrice(offer)}</strong> {unitLabel(offer.unit)}</p>
        <p style={{ color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>{offer.area}{offer.hours && ` · ${offer.hours}`}</p>
        {offer.notes && <p style={{ fontSize: 'var(--fs-sm)' }}>{offer.notes}</p>}
        <div className="field">
          <label htmlFor={`r-${offer.id}`}>İmtina səbəbi <span className="hint">(təsdiq üçün lazım deyil)</span></label>
          <textarea id={`r-${offer.id}`} className="textarea" style={{ minHeight: 64 }} maxLength={250} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        {error && <p className="notice error" role="alert">{error}</p>}
        <div className="actions">
          <button className="btn btn-primary" disabled={busy} onClick={() => decide('approved')}><Check /> Təsdiqlə</button>
          <button className="btn btn-danger" disabled={busy} onClick={() => decide('rejected')}><X /> Rədd et</button>
        </div>
      </div>
    </article>
  );
}

export function Moderation({ meta }: { meta: Meta | null }) {
  const [tab, setTab] = useState<Tab>('queue');
  const [queue, setQueue] = useState<Offer[] | null>(null);
  const [reports, setReports] = useState<Report[] | null>(null);
  const [history, setHistory] = useState<ReviewEntry[] | null>(null);
  const [error, setError] = useState('');
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const [q, r, h] = await Promise.all([api.queue(), api.reports(), api.history()]);
      setQueue(q); setReports(r); setHistory(h); setError('');
    } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function resolve(r: Report, decision: 'dismiss' | 'hide') {
    if (decision === 'hide' && !confirm('Elan hamı üçün yayımdan gizlədilsin?')) return;
    try {
      await api.decideReport(r.id, decision);
      toast(decision === 'hide' ? 'Elan gizlədildi.' : 'Şikayət bağlandı.');
      load();
    } catch (e) { toast((e as Error).message, 'error'); }
  }

  const openReports = reports?.filter((r) => r.status === 'open').length ?? 0;

  return (
    <div className="container">
      <header className="page-head"><h1>Moderasiya</h1><p>Öz elanlarına qərar verə bilməzsən. Qərarlar jurnalda saxlanılır.</p></header>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'queue'} onClick={() => setTab('queue')}>Yoxlama növbəsi {!!queue?.length && <span className="n">{queue.length}</span>}</button>
        <button role="tab" aria-selected={tab === 'reports'} onClick={() => setTab('reports')}>Şikayətlər {!!openReports && <span className="n">{openReports}</span>}</button>
        <button role="tab" aria-selected={tab === 'history'} onClick={() => setTab('history')}>Son qərarlar</button>
      </div>
      {error && <p className="notice error" style={{ marginTop: 16 }}>{error}</p>}

      {tab === 'queue' && (
        <div className="mod-list">
          {queue?.length === 0 && <Empty icon={<CheckCheck />} title="Növbə boşdur" text="Yoxlama gözləyən elan yoxdur." />}
          {queue?.map((o) => <QueueItem key={o.id} offer={o} meta={meta} onDone={load} />)}
        </div>
      )}

      {tab === 'reports' && (
        <div className="mod-list">
          {reports?.length === 0 && <Empty icon={<Inbox />} title="Şikayət yoxdur" />}
          {reports?.map((r) => (
            <article key={r.id} className="mod-card" style={{ gridTemplateColumns: '1fr' }}>
              <div className="body">
                <div className="actions" style={{ alignItems: 'center' }}>
                  <span className={'badge ' + (r.status === 'open' ? 'pending' : r.status === 'hidden' ? 'rejected' : '')}>{REPORT_LABEL[r.status]}</span>
                  <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-sm)' }}>{formatDate(r.resolvedAt ?? r.createdAt)}</span>
                </div>
                <h3 style={{ fontSize: 'var(--fs-lg)' }}>{r.offerName}</h3>
                <p style={{ color: 'var(--muted)' }}>{r.offerService}</p>
                <p><strong>{r.category}</strong>{r.detail && ` — ${r.detail}`}</p>
                {r.status === 'open' && (
                  <div className="actions">
                    <button className="btn" onClick={() => resolve(r, 'dismiss')}><ShieldCheck /> Şikayəti bağla</button>
                    <button className="btn btn-danger" onClick={() => resolve(r, 'hide')}><EyeOff /> Elanı gizlət</button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'history' && (
        <ul className="timeline" style={{ padding: 'var(--s-4) 0' }}>
          {history?.length === 0 && <Empty icon={<Inbox />} title="Hələ qərar yoxdur" />}
          {history?.map((h) => (
            <li key={h.id}>
              <span className={'badge ' + h.decision}>{h.decision === 'approved' ? 'Təsdiq' : 'Rədd'}</span>
              <span className="grow"><strong>{h.offerName}</strong>{h.reason && <span style={{ color: 'var(--muted)' }}> — {h.reason}</span>}</span>
              <span style={{ color: 'var(--muted)' }}>{h.reviewer} · {formatDate(h.reviewedAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
