import { ImagePlus, LocateFixed, ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { currentPosition } from '../lib/geo';
import type { Meta, Offer } from '../lib/types';
import { groupsOf, itemFor, money, priceVerdict, verdictText } from '../lib/catalog';
import { CategoryIcon } from './icons';
import { Sheet } from './Sheet';

interface Props { open: boolean; meta: Meta; onClose: () => void; onCreated: (o: Offer) => void }

const empty = { name: '', category: '', sub: '', service: '', price: '', unit: '', area: '', kind: 'Sabit', hours: '', notes: '', lat: '', lon: '' };
type Form = typeof empty;
const TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

export function OfferForm({ open, meta, onClose, onCreated }: Props) {
  const [f, setF] = useState<Form>(empty);
  const [photo, setPhoto] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Form | 'photo' | 'form', string>>>({});
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [geoBusy, setGeoBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setErrors({}); } }, [open]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF({ ...f, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined });
  };

  function readFile(file?: File | null) {
    if (!file) return;
    if (!TYPES.includes(file.type) || file.size > meta.limits.photoBytes) {
      return setErrors({ ...errors, photo: '1 MB-dan böyük olmayan PNG, JPEG, GIF və ya WebP şəkli seç.' });
    }
    const r = new FileReader();
    r.onload = () => { setPhoto(String(r.result)); setErrors({ ...errors, photo: undefined }); };
    r.readAsDataURL(file);
  }

  async function useGps() {
    if (!confirm('Bu ictimai satış nöqtəsinin koordinatları elanda hamıya görünəcək. Ev ünvanını paylaşma. Davam edilsin?')) return;
    setGeoBusy(true);
    try {
      const p = await currentPosition();
      setF((x) => ({ ...x, lat: p.lat.toFixed(6), lon: p.lon.toFixed(6) }));
    } catch (e) { setErrors({ ...errors, lat: (e as Error).message }); } finally { setGeoBusy(false); }
  }

  function validate() {
    const e: typeof errors = {};
    if (!f.name.trim()) e.name = 'Adı yaz.';
    if (!f.category) e.category = 'Kateqoriyanı seç.';
    if (!f.service.trim()) e.service = 'Məhsul və ya xidməti yaz.';
    const price = Number(f.price);
    if (f.price === '' || !Number.isFinite(price) || price < 0 || price > 1_000_000 || Math.round(price * 100) !== price * 100) e.price = 'Qiyməti yoxla (maks. 2 onluq).';
    if (!f.area.trim()) e.area = 'Ünvan və ya ərazini yaz.';
    if ((f.lat === '') !== (f.lon === '')) e.lat = 'Enlik və uzunluğun hər ikisini yaz və ya ikisini də boş burax.';
    if (!photo) e.photo = 'Şəkil məcburidir.';
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const created = await api.createOffer({
        ...f, price: Number(f.price),
        lat: f.lat === '' ? null : Number(f.lat), lon: f.lon === '' ? null : Number(f.lon), photo,
      });
      setF(empty); setPhoto(null);
      onCreated(created);
    } catch (err) { setErrors({ form: (err as Error).message }); } finally { setBusy(false); }
  }

  const groups = groupsOf(meta, f.category);
  const group = groups.find((g) => g.slug === f.sub);
  const item = f.category ? itemFor(meta, { category: f.category, sub: f.sub, service: f.service, unit: f.unit }) : undefined;
  const priceNum = Number(f.price);

  const err = (k: keyof typeof errors) => errors[k] && <span className="err" id={`err-${k}`}>{errors[k]}</span>;

  return (
    <Sheet open={open} title="Yeni elan" onClose={onClose} wide
      footer={<>
        <button type="button" className="btn btn-lg" onClick={onClose}>Ləğv et</button>
        <button form="offer-form" className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Göndərilir…' : 'Yoxlamaya göndər'}</button>
      </>}>
      <form id="offer-form" onSubmit={submit} noValidate style={{ display: 'grid', gap: 'var(--s-6)' }}>
        <p className="notice"><ShieldAlert aria-hidden /><span>Elan moderator təsdiqindən sonra hamıya görünəcək. Məlumatın düzgünlüyünə sən cavabdehsən.</span></p>

        <section className="form-section">
          <h3>Şəkil</h3>
          <div
            className={'dropzone' + (drag ? ' drag' : '') + (photo ? ' has-image' : '')}
            role="button" tabIndex={0} aria-describedby="err-photo"
            onClick={() => fileRef.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); readFile(e.dataTransfer.files[0]); }}
          >
            {photo ? <img src={photo} alt="Seçilmiş şəkil" /> : (<>
              <ImagePlus aria-hidden />
              <span><strong style={{ color: 'var(--ink)' }}>Şəkil seç</strong> və ya bura at</span>
              <span className="hint">PNG, JPEG, GIF, WebP · maks. 1 MB</span>
            </>)}
          </div>
          <input ref={fileRef} type="file" accept={TYPES.join(',')} hidden onChange={(e) => readFile(e.target.files?.[0])} />
          {photo && <button type="button" className="btn" onClick={() => fileRef.current?.click()}>Şəkli dəyiş</button>}
          {err('photo')}
        </section>

        <section className="form-section">
          <h3>Nə təklif edirsən?</h3>
          <div className="field">
            <span className="label" id="cat-label">Kateqoriya</span>
            <div className="chips" role="group" aria-labelledby="cat-label" style={{ flexWrap: 'wrap', paddingTop: 0 }}>
              {meta.categories.map((c) => (
                <button type="button" key={c.slug} className="chip" aria-pressed={f.category === c.slug}
                  onClick={() => { setF({ ...f, category: c.slug, sub: '' }); setErrors({ ...errors, category: undefined }); }}>
                  <CategoryIcon icon={c.icon} /> {c.name}
                </button>
              ))}
            </div>
            {err('category')}
          </div>
          {groups.length > 0 && (
            <div className="field">
              <span className="label" id="sub-label">Qrup <span className="hint">(istəyə görə)</span></span>
              <div className="chips" role="group" aria-labelledby="sub-label" style={{ flexWrap: 'wrap', paddingTop: 0 }}>
                {groups.map((g) => (
                  <button type="button" key={g.slug} className="chip" aria-pressed={f.sub === g.slug}
                    onClick={() => setF({ ...f, sub: f.sub === g.slug ? '' : g.slug })}>{g.name}</button>
                ))}
              </div>
            </div>
          )}
          {group && (
            <div className="field">
              <span className="label" id="item-label">Nümunələrdən seç</span>
              <div className="suggest" role="group" aria-labelledby="item-label">
                {group.items.map((it) => (
                  <button type="button" key={it.name} className="chip" aria-pressed={f.service === it.name}
                    onClick={() => { setF({ ...f, service: it.name, unit: it.unit }); setErrors({ ...errors, service: undefined }); }}>
                    {it.name} <small>{money(it.min)}–{money(it.max)}</small>
                  </button>
                ))}
              </div>
              <span className="hint">Seçim xidmət adını və vahidi doldurur; istəsən dəyişə bilərsən.</span>
            </div>
          )}
          <div className="field">
            <label htmlFor="of-name">Obyekt və ya satıcı adı</label>
            <input id="of-name" className="input" maxLength={80} value={f.name} onChange={set('name')} aria-invalid={!!errors.name} aria-describedby="err-name" />
            {err('name')}
          </div>
          <div className="field">
            <label htmlFor="of-service">Məhsul və ya xidmət</label>
            <input id="of-service" className="input" maxLength={120} placeholder="Məs.: Toyuq dönər" value={f.service} onChange={set('service')} aria-invalid={!!errors.service} />
            {err('service')}
          </div>
          <div className="row-2">
            <div className="field">
              <label htmlFor="of-price">Qiymət ({meta.currency})</label>
              <input id="of-price" className="input" type="number" inputMode="decimal" min={0} step="0.01" value={f.price} onChange={set('price')} aria-invalid={!!errors.price} />
              {err('price')}
            </div>
            <div className="field">
              <label htmlFor="of-unit">Vahid</label>
              <select id="of-unit" className="input" value={f.unit} onChange={set('unit')}>
                <option value="">Göstərilməyib</option>
                {meta.units.map((u) => <option key={u}>{u}</option>)}
              </select>
              <span className="hint">Qiymət müqayisəsi üçün lazımdır</span>
            </div>
          </div>
          {item && (
            <p className="price-range" aria-live="polite">
              İstanbulda adi qiymət: <b>{money(item.min)} – {money(item.max)}</b> {item.unit && `/ ${item.unit}`}
              {f.price !== '' && Number.isFinite(priceNum) && (
                <span className={'verdict ' + priceVerdict(priceNum, item)}>{verdictText[priceVerdict(priceNum, item)]}</span>
              )}
            </p>
          )}
        </section>

        <section className="form-section">
          <h3>Harada və nə vaxt?</h3>
          <div className="field">
            <span className="label">Fəaliyyət növü</span>
            <div className="segmented" role="group" aria-label="Fəaliyyət növü">
              {meta.kinds.map((k) => (
                <button type="button" key={k} aria-pressed={f.kind === k} onClick={() => setF({ ...f, kind: k })}>{k}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="of-area">Ünvan və ya satış ərazisi</label>
            <input id="of-area" className="input" maxLength={160} placeholder="Məs.: Beşiktaş, Çarşı" value={f.area} onChange={set('area')} aria-invalid={!!errors.area} />
            {err('area')}
          </div>
          <div className="field">
            <label htmlFor="of-hours">İş saatları</label>
            <input id="of-hours" className="input" maxLength={100} placeholder="09:00–21:00" value={f.hours} onChange={set('hours')} />
          </div>
          <div className="field">
            <span className="label">İctimai satış nöqtəsinin koordinatları <span className="hint">(istəyə görə)</span></span>
            <div className="row-2">
              <input className="input" aria-label="Enlik" placeholder="Enlik" inputMode="decimal" value={f.lat} onChange={set('lat')} />
              <input className="input" aria-label="Uzunluq" placeholder="Uzunluq" inputMode="decimal" value={f.lon} onChange={set('lon')} />
            </div>
            <button type="button" className="btn" onClick={useGps} disabled={geoBusy}><LocateFixed /> {geoBusy ? 'Məkan alınır…' : 'Hazırkı məkanı götür'}</button>
            {err('lat')}
          </div>
          <div className="field">
            <label htmlFor="of-notes">Əlavə məlumat</label>
            <textarea id="of-notes" className="textarea" maxLength={500} value={f.notes} onChange={set('notes')} />
          </div>
        </section>
        {errors.form && <p className="notice error" role="alert">{errors.form}</p>}
      </form>
    </Sheet>
  );
}
