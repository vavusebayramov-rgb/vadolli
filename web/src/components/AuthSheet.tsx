import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { loadGoogle } from '../lib/google';
import { api, setToken } from '../lib/api';
import type { User } from '../lib/types';
import { Sheet } from './Sheet';
import { getLang, t } from '../lib/i18n';

interface Props { open: boolean; reason?: string; googleClientId?: string | null; onClose: () => void; onAuth: (u: User) => void }

export function AuthSheet({ open, reason, googleClientId, onClose, onAuth }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const gRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) { setError(''); setPassword(''); } }, [open]);

  useEffect(() => {
    if (!open || !googleClientId) return;
    let alive = true;
    loadGoogle().then((g) => {
      if (!alive || !gRef.current) return;
      g.initialize({
        client_id: googleClientId, ux_mode: 'popup',
        callback: async ({ credential }) => {
          setBusy(true); setError('');
          try { const s = await api.google(credential); setToken(s.accessToken); onAuth(s.user); }
          catch (err) { setError((err as Error).message); } finally { setBusy(false); }
        },
      });
      g.renderButton(gRef.current, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: getLang(), width: 320 });
    }).catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, [open, googleClientId]); // eslint-disable-line

  const nameOk = /^[a-zA-Z0-9_]{3,24}$/.test(username);
  const passOk = password.length >= 12;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!nameOk || !passOk) return setError(t('3–24 simvolluq hesab adı və ən azı 12 simvolluq şifrə yaz.'));
    setBusy(true); setError('');
    try {
      const s = mode === 'login' ? await api.login(username, password) : await api.register(username, password);
      setToken(s.accessToken);
      onAuth(s.user);
      setUsername(''); setPassword('');
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  return (
    <Sheet open={open} title={mode === 'login' ? t('Daxil ol') : t('Hesab yarat')} onClose={onClose}
      footer={<button form="auth-form" className="btn btn-primary btn-lg" disabled={busy}>{mode === 'login' ? t('Daxil ol') : t('Hesab yarat')}</button>}>
      <form id="auth-form" onSubmit={submit} className="form-section" noValidate>
        {reason && <p className="notice">{reason}</p>}
        {googleClientId && (<>
          <div ref={gRef} className="gbtn" aria-label={t('Google ilə davam et')} />
          <div className="divider">{t('və ya hesab adı ilə')}</div>
        </>)}
        <div className="segmented" role="tablist" aria-label={t('Rejim')}>
          <button type="button" role="tab" aria-selected={mode === 'login'} aria-pressed={mode === 'login'} onClick={() => setMode('login')}>{t('Daxil ol')}</button>
          <button type="button" role="tab" aria-selected={mode === 'register'} aria-pressed={mode === 'register'} onClick={() => setMode('register')}>{t('Yeni hesab')}</button>
        </div>
        <div className="field">
          <label htmlFor="auth-user">{t('Hesab adı')}</label>
          <input id="auth-user" className="input" autoComplete="username" value={username} maxLength={24}
            aria-invalid={!!username && !nameOk} onChange={(e) => setUsername(e.target.value)} />
          <span className="hint">{t('3–24 simvol: hərf, rəqəm, alt xətt')}</span>
        </div>
        <div className="field">
          <label htmlFor="auth-pass">{t('Şifrə')}</label>
          <div style={{ position: 'relative' }}>
            <input id="auth-pass" className="input" type={show ? 'text' : 'password'} value={password} maxLength={128}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} style={{ paddingRight: 52 }}
              aria-invalid={!!password && !passOk} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="btn btn-ghost icon-btn" style={{ position: 'absolute', right: 2, top: 2 }}
              aria-label={show ? t('Şifrəni gizlət') : t('Şifrəni göstər')} onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</button>
          </div>
          <span className="hint">{t('Ən azı 12 simvol. Başqa xidmətlərdəki şifrəni istifadə etmə.')}</span>
        </div>
        {error && <p className="notice error" role="alert">{error}</p>}
        <p className="notice"><ShieldCheck aria-hidden /><span>{googleClientId
          ? t('Google ilə girişdə şifrən bizə gəlmir: yalnız Google-un təsdiqlədiyi hesab identifikatoru yoxlanır.')
          : t('Google ilə giriş serverdə GOOGLE_CLIENT_IDS təyin olunanda görünəcək (README → Google ilə giriş).')}</span></p>
      </form>
    </Sheet>
  );
}
