import { ImagePlus, LocateFixed, ShieldAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { currentPosition } from '../lib/geo';
import type { Meta, Offer } from '../lib/types';
import { groupsOf, itemFor, money, priceVerdict, verdictText } from '../lib/catalog';
import { assetUrl } from '../lib/api';
import { kindLabel, unitName } from '../lib/format';
import { L, t } from '../lib/i18n';
import { CategoryIcon } from './icons';
import { Sheet } from './Sheet';

/** `editing` verilsə forma redaktə rejimindədir: şəkil istəyə görədir, elan yenidən yoxlamaya düşür. */
interface Props { open: boolean; meta: Meta; editing?: Offer | null; onClose: () => void; onCreated: (o: Offer) => void }

const empty = {
  name: '', category: '', sub: '', service: '', price: '', unit: '', area: '', kind: 'Sabit', hours: '', notes: '', lat: '', lon: '',
  phone: '', whatsapp: '', website: '',
};
type Form = typeof empty;
const TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

export function OfferForm({ open, meta, editing, onClose, onCreated }: Props) {
  const [f, setF] = useState<Form>(empty);
  const [photo, setPhoto] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Form | 'photo' | 'form', string>>>({});
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [geoBusy, setGeoBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editing) {
      setF({
        name: editing.name, category: editing.category, sub: editing.sub, service: editing.service, price: String(editing.price),
        unit: editing.unit, area: editing.area, kind: editing.kind, hours: editing.hours, notes: editing.notes,
        lat: editing.lat === null ? '' : String(editing.lat), lon: editing.lon === null ? '' : String(editing.lon),
        phone: editing.phone, whatsapp: editing.whatsapp, website: editing.website,
      });
      setPhoto(null);
    }
  }, [open, editing]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF({ ...f, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined });
  };

  function readFile(file?: File | null) {
    if (!file) return;
    if (!TYPES.includes(file.type) || file.size > meta.limits.photoBytes) {
      return setErrors({ ...errors, photo: t('1 MB-dan böyük olmayan PNG, JPEG, GIF və ya WebP şəkli seç.') });
    }
    const r = new FileReader();
    r.onload = () => { setPhoto(String(r.result)); setErrors({ ...errors, photo: undefined }); };
    r.readAsDataURL(file);
  }

  async function useGps() {
    if (!confirm(t('Bu ictimai satış nöqtəsinin koordinatları elanda hamıya görünəcək. Ev ünvanını paylaşma. Davam edilsin?'))) return;
    setGeoBusy(true);
    try {
      const p = await currentPosition();
      setF((x) => ({ ...x, lat: p.lat.toFixed(6), lon: p.lon.toFixed(6) }));
    } catch (e) { setErrors({ ...errors, lat: (e as Error).message }); } finally { setGeoBusy(false); }
  }

  function validate() {
    const e: typeof errors = {};
    if (!f.name.trim()) e.name = t('Adı yaz.');
    if (!f.category) e.category = t('Kateqoriyanı seç.');
    if (!f.service.trim()) e.service = t('Məhsul və ya xidməti yaz.');
    const price = Number(f.price);
    if (f.price === '' || !Number.isFinite(price) || price < 0 || price > 1_000_000 || Math.round(price * 100) !== price * 100) e.price = t('Qiyməti yoxla (maks. 2 onluq).');
    if (!f.area.trim()) e.area = t('Ünvan və ya ərazini yaz.');
    if ((f.lat === '') !== (f.lon === '')) e.lat = t('Enlik və uzunluğun hər ikisini yaz və ya ikisini də boş burax.');
    if (!photo && !editing) e.photo = t('Şəkil məcburidir.');
    if (f.phone && !/^[+0-9 ()-]{0,24}$/.test(f.phone)) e.phone = t('Telefon nömrəsini yoxla.');
    if (f.whatsapp && !/^[+0-9 ()-]{0,24}$/.test(f.whatsapp)) e.whatsapp = t('WhatsApp nömrəsini yoxla.');
    if (f.website && !/^https:\/\/\S{3,200}$/.test(f.website)) e.website = t('Sayt ünvanı https:// ilə başlamalıdır.');
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const body = {
        ...f, price: Number(f.price),
        lat: f.lat === '' ? null : Number(f.lat), lon: f.lon === '' ? null : Number(f.lon), ...(photo ? { photo } : {}),
      };
      const created = editing ? await api.updateOffer(editing.id, body) : await api.createOffer(body);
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
    <Sheet open={open} title={editing ? t('Elanı redaktə et') : t('Yeni elan')} onClose={onClose} wide
      footer={<>
        <button type="button" className="btn btn-lg" onClick={onClose}>{t('Ləğv et')}</button>
        <button form="offer-form" className="btn btn-primary btn-lg" disabled={busy}>{busy ? t('Göndərilir…') : t('Yoxlamaya göndər')}</button>
      </>}>
      <form id="offer-form" onSubmit={submit} noValidate style={{ display: 'grid', gap: 'var(--s-6)' }}>
        <p className="notice"><ShieldAlert aria-hidden /><span>{editing ? t('Dəyişiklikdən sonra elan yenidən moderator yoxlamasına düşür.') : t('Elan moderator təsdiqindən sonra hamıya görünəcək. Məlumatın düzgünlüyünə sən cavabdehsən.')}</span></p>

        <section className="form-section">
          <h3>{t('Şəkil')}</h3>
          <div
            className={'dropzone' + (drag ? ' drag' : '') + (photo ? ' has-image' : '')}
            role="button" tabIndex={0} aria-describedby="err-photo"
            onClick={() => fileRef.current?.click()}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); readFile(e.dataTransfer.files[0]); }}
          >
            {photo || editing?.photoUrl ? <img src={photo ?? assetUrl(editing!.photoUrl)!} alt={t('Seçilmiş şəkil')} /> : (<>
              <ImagePlus aria-hidden />
              <span><strong style={{ color: 'var(--ink)' }}>{t('Şəkil seç')}</strong> {t('və ya bura at')}</span>
              <span className="hint">{t('PNG, JPEG, GIF, WebP · maks. 1 MB')}</span>
            </>)}
          </div>
          <input ref={fileRef} type="file" accept={TYPES.join(',')} hidden onChange={(e) => readFile(e.target.files?.[0])} />
          {(photo || editing) && <button type="button" className="btn" onClick={() => fileRef.current?.click()}>{t('Şəkli dəyiş')}</button>}
          {err('photo')}
        </section>

        <section className="form-section">
          <h3>{t('Nə təklif edirsən?')}</h3>
          <div className="field">
            <span className="label" id="cat-label">{t('Kateqoriya')}</span>
            <div className="chips" role="group" aria-labelledby="cat-label" style={{ flexWrap: 'wrap', paddingTop: 0 }}>
              {meta.categories.map((c) => (
                <button type="button" key={c.slug} className="chip" aria-pressed={f.category === c.slug}
                  onClick={() => { setF({ ...f, category: c.slug, sub: '' }); setErrors({ ...errors, category: undefined }); }}>
                  <CategoryIcon icon={c.icon} /> {L(c)}
                </button>
              ))}
            </div>
            {err('category')}
          </div>
          {groups.length > 0 && (
            <div className="field">
              <span className="label" id="sub-label">{t('Qrup')} <span className="hint">{t('(istəyə görə)')}</span></span>
              <div className="chips" role="group" aria-labelledby="sub-label" style={{ flexWrap: 'wrap', paddingTop: 0 }}>
                {groups.map((g) => (
                  <button type="button" key={g.slug} className="chip" aria-pressed={f.sub === g.slug}
                    onClick={() => setF({ ...f, sub: f.sub === g.slug ? '' : g.slug })}>{L(g)}</button>
                ))}
              </div>
            </div>
          )}
          {group && (
            <div className="field">
              <span className="label" id="item-label">{t('Nümunələrdən seç')}</span>
              <div className="suggest" role="group" aria-labelledby="item-label">
                {group.items.map((it) => (
                  <button type="button" key={it.name} className="chip" aria-pressed={f.service === it.name}
                    onClick={() => { setF({ ...f, service: it.name, unit: it.unit }); setErrors({ ...errors, service: undefined }); }}>
                    {L(it)} <small>{money(it.min)}–{money(it.max)}</small>
                  </button>
                ))}
              </div>
              <span className="hint">{t('Seçim xidmət adını və vahidi doldurur; istəsən dəyişə bilərsən.')}</span>
            </div>
          )}
          <div className="field">
            <label htmlFor="of-name">{t('Obyekt və ya satıcı adı')}</label>
            <input id="of-name" className="input" maxLength={80} value={f.name} onChange={set('name')} aria-invalid={!!errors.name} aria-describedby="err-name" />
            {err('name')}
          </div>
          <div className="field">
            <label htmlFor="of-service">{t('Məhsul və ya xidmət')}</label>
            <input id="of-service" className="input" maxLength={120} placeholder={t('Məs.: Toyuq dönər')} value={f.service} onChange={set('service')} aria-invalid={!!errors.service} />
            {err('service')}
          </div>
          <div className="row-2">
            <div className="field">
              <label htmlFor="of-price">{t('Qiymət')} ({meta.currency})</label>
              <input id="of-price" className="input" type="number" inputMode="decimal" min={0} step="0.01" value={f.price} onChange={set('price')} aria-invalid={!!errors.price} />
              {err('price')}
            </div>
            <div className="field">
              <label htmlFor="of-unit">{t('Vahid')}</label>
              <select id="of-unit" className="input" value={f.unit} onChange={set('unit')}>
                <option value="">{t('Göstərilməyib')}</option>
                {meta.units.map((u) => <option key={u} value={u}>{unitName(u)}</option>)}
              </select>
              <span className="hint">{t('Qiymət müqayisəsi üçün lazımdır')}</span>
            </div>
          </div>
          {item && (
            <p className="price-range" aria-live="polite">
              {t('İstanbulda adi qiymət:')} <b>{money(item.min)} – {money(item.max)}</b> {item.unit && `/ ${unitName(item.unit)}`}
              {f.price !== '' && Number.isFinite(priceNum) && (
                <span className={'verdict ' + priceVerdict(priceNum, item)}>{verdictText(priceVerdict(priceNum, item))}</span>
              )}
            </p>
          )}
        </section>

        <section className="form-section">
          <h3>{t('Harada və nə vaxt?')}</h3>
          <div className="field">
            <span className="label">{t('Fəaliyyət növü')}</span>
            <div className="segmented" role="group" aria-label={t('Fəaliyyət növü')}>
              {meta.kinds.map((k) => (
                <button type="button" key={k} aria-pressed={f.kind === k} onClick={() => setF({ ...f, kind: k })}>{kindLabel(k)}</button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="of-area">{t('Ünvan və ya satış ərazisi')}</label>
            <input id="of-area" className="input" maxLength={160} placeholder={t('Məs.: Beşiktaş, Çarşı')} value={f.area} onChange={set('area')} aria-invalid={!!errors.area} />
            {err('area')}
          </div>
          <div className="field">
            <label htmlFor="of-hours">{t('İş saatları')}</label>
            <input id="of-hours" className="input" maxLength={100} placeholder="09:00–21:00" value={f.hours} onChange={set('hours')} />
          </div>
          <div className="field">
            <span className="label">{t('İctimai satış nöqtəsinin koordinatları')} <span className="hint">{t('(istəyə görə)')}</span></span>
            <div className="row-2">
              <input className="input" aria-label={t('Enlik')} placeholder={t('Enlik')} inputMode="decimal" value={f.lat} onChange={set('lat')} />
              <input className="input" aria-label={t('Uzunluq')} placeholder={t('Uzunluq')} inputMode="decimal" value={f.lon} onChange={set('lon')} />
            </div>
            <button type="button" className="btn" onClick={useGps} disabled={geoBusy}><LocateFixed /> {geoBusy ? t('Məkan alınır…') : t('Hazırkı məkanı götür')}</button>
            {err('lat')}
          </div>
          <div className="field">
            <label htmlFor="of-notes">{t('Əlavə məlumat')}</label>
            <textarea id="of-notes" className="textarea" maxLength={500} value={f.notes} onChange={set('notes')} />
          </div>
        </section>

        <section className="form-section">
          <h3>{t('Alıcı səninlə necə əlaqə saxlasın?')} <span className="hint">{t('(istəyə görə)')}</span></h3>
          <div className="row-2">
            <div className="field">
              <label htmlFor="of-phone">{t('Telefon')}</label>
              <input id="of-phone" className="input" type="tel" maxLength={24} placeholder="+90 5xx xxx xx xx" value={f.phone} onChange={set('phone')} aria-invalid={!!errors.phone} />
              {err('phone')}
            </div>
            <div className="field">
              <label htmlFor="of-wa">WhatsApp</label>
              <input id="of-wa" className="input" type="tel" maxLength={24} placeholder="+90 5xx xxx xx xx" value={f.whatsapp} onChange={set('whatsapp')} aria-invalid={!!errors.whatsapp} />
              {err('whatsapp')}
            </div>
          </div>
          <div className="field">
            <label htmlFor="of-web">{t('Sayt')}</label>
            <input id="of-web" className="input" type="url" maxLength={210} placeholder="https://" value={f.website} onChange={set('website')} aria-invalid={!!errors.website} />
            {err('website')}
          </div>
          <span className="hint">{t('Əlaqə məlumatı elanda hamıya görünür.')}</span>
        </section>
        {errors.form && <p className="notice error" role="alert">{errors.form}</p>}
      </form>
    </Sheet>
  );
}
