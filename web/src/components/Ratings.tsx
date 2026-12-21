import { Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import { t } from '../lib/i18n';
import type { Offer, Ratings as RatingsData, User } from '../lib/types';
import { useToast } from './Toast';

/** Elanın rəyləri: ulduz paylanması, siyahı, öz rəyini yazmaq / yeniləmək. */
export function Ratings({ offer, user, requireAuth, onChanged }: {
  offer: Offer; user: User | null; requireAuth: (reason: string, then: () => void) => void; onChanged: (avg: number | null, count: number) => void;
}) {
  const [data, setData] = useState<RatingsData | null>(null);
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  useEffect(() => {
    let alive = true;
    setData(null); setStars(0); setText(''); setError('');
    api.ratings(offer.id).then((d) => {
      if (!alive) return;
      setData(d);
      const mine = d.items.find((r) => r.mine);
      if (mine) { setStars(mine.stars); setText(mine.text); }
    }).catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [offer.id, user?.id]);

  async function submit() {
    if (!stars) return setError(t('Ulduz sayını seç (1–5).'));
    setBusy(true); setError('');
    try {
      const d = await api.rate(offer.id, stars, text.trim());
      setData(d); onChanged(d.avg, d.count); toast(t('Rəyin üçün təşəkkürlər!'));
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  async function remove(id: string) {
    if (!confirm(t('Rəy silinsin?'))) return;
    try {
      await api.deleteRating(offer.id, id);
      const d = await api.ratings(offer.id);
      setData(d); onChanged(d.avg, d.count); setStars(0); setText('');
    } catch (e) { toast((e as Error).message, 'error'); }
  }

  const canRate = !offer.mine && offer.state === 'approved';
  return (
    <section className="ratings" aria-labelledby={`rt-${offer.id}`}>
      <h3 id={`rt-${offer.id}`}>
        {t('Rəylər')} {data && data.count > 0 && <span className="avg"><Star aria-hidden /> {data.avg} · {t('{n} rəy', { n: data.count })}</span>}
      </h3>
      {canRate && (
        <div className="rate-form">
          <div className="stars-input" role="radiogroup" aria-label={t('Qiymət')}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={t('{n} ulduz', { n })}
                className={n <= stars ? 'on' : ''}
                onClick={() => requireAuth(t('Qiymətləndirmək üçün hesabına daxil ol.'), () => { setStars(n); setError(''); })}>
                <Star aria-hidden />
              </button>
            ))}
          </div>
          {stars > 0 && (<>
            <textarea className="textarea" style={{ minHeight: 64 }} maxLength={500} value={text} onChange={(e) => setText(e.target.value)}
              placeholder={t('Təcrübəni qısa yaz (istəyə görə)')} aria-label={t('Rəy mətni')} />
            <button type="button" className="btn btn-primary" disabled={busy} onClick={submit}>{t('Rəyi göndər')}</button>
          </>)}
        </div>
      )}
      {error && <p className="notice error" role="alert">{error}</p>}
      {data?.items.length === 0 && <p className="muted">{offer.isDemo ? t('TEST obyektində hələ rəy yoxdur. İlk rəyi sən yaz.') : t('Hələ rəy yoxdur.')}</p>}
      <ul className="rating-list">
        {data?.items.map((r) => (
          <li key={r.id}>
            <div className="rating-head">
              <span className="stars" aria-label={t('{n} ulduz', { n: r.stars })}>{'★'.repeat(r.stars)}{'☆'.repeat(5 - r.stars)}</span>
              <strong>{r.author}</strong>
              <small>{formatDate(r.updatedAt)}</small>
              {(r.mine || user?.moderator) && (
                <button type="button" className="btn btn-ghost icon-btn" aria-label={t('Rəyi sil')} onClick={() => remove(r.id)}><Trash2 /></button>
              )}
            </div>
            {r.text && <p>{r.text}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
