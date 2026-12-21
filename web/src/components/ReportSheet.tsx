import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import type { Offer } from '../lib/types';
import { Sheet } from './Sheet';
import { useToast } from './Toast';
import { t } from '../lib/i18n';

export function ReportSheet({ offer, categories, onClose }: { offer: Offer | null; categories: string[]; onClose: () => void }) {
  const [category, setCategory] = useState('');
  const [detail, setDetail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  useEffect(() => { setCategory(''); setDetail(''); setError(''); }, [offer]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!offer) return;
    if (!category) return setError(t('Səbəbi seç.'));
    setBusy(true);
    try {
      await api.report(offer.id, category, detail);
      toast(t('Şikayət göndərildi. Moderator baxacaq.'));
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <Sheet open={!!offer} title={t('Elandan şikayət')} onClose={onClose}
      footer={<button form="report-form" className="btn btn-primary btn-lg" disabled={busy}>{t('Şikayəti göndər')}</button>}>
      <form id="report-form" onSubmit={submit} className="form-section" noValidate>
        <p style={{ color: 'var(--ink-2)' }}><strong>{offer?.name}</strong> — {offer?.service}</p>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="field">
          <legend className="label">{t('Səbəb')}</legend>
          <div className="segmented" role="group">
            {categories.map((c) => (
              <button type="button" key={c} aria-pressed={category === c} onClick={() => { setCategory(c); setError(''); }}>{t(c)}</button>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="report-detail">{t('İzahat')} <span className="hint">{t('(istəyə görə)')}</span></label>
          <textarea id="report-detail" className="textarea" maxLength={500} value={detail} onChange={(e) => setDetail(e.target.value)} />
          <span className="hint">{detail.length}/500 · Adın satıcıya göstərilmir.</span>
        </div>
        {error && <p className="notice error" role="alert">{error}</p>}
      </form>
    </Sheet>
  );
}
