import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, setToken } from '../lib/api';
import type { User } from '../lib/types';
import { Sheet } from './Sheet';

interface Props { open: boolean; reason?: string; onClose: () => void; onAuth: (u: User) => void }

export function AuthSheet({ open, reason, onClose, onAuth }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setError(''); setPassword(''); } }, [open]);

  const nameOk = /^[a-zA-Z0-9_]{3,24}$/.test(username);
  const passOk = password.length >= 12;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!nameOk || !passOk) return setError('3–24 simvolluq hesab adı və ən azı 12 simvolluq şifrə yaz.');
    setBusy(true); setError('');
    try {
      const s = mode === 'login' ? await api.login(username, password) : await api.register(username, password);
      setToken(s.accessToken);
      onAuth(s.user);
      setUsername(''); setPassword('');
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }

  return (
    <Sheet open={open} title={mode === 'login' ? 'Daxil ol' : 'Hesab yarat'} onClose={onClose}
      footer={<button form="auth-form" className="btn btn-primary btn-lg" disabled={busy}>{mode === 'login' ? 'Daxil ol' : 'Hesab yarat'}</button>}>
      <form id="auth-form" onSubmit={submit} className="form-section" noValidate>
        {reason && <p className="notice">{reason}</p>}
        <div className="segmented" role="tablist" aria-label="Rejim">
          <button type="button" role="tab" aria-selected={mode === 'login'} aria-pressed={mode === 'login'} onClick={() => setMode('login')}>Daxil ol</button>
          <button type="button" role="tab" aria-selected={mode === 'register'} aria-pressed={mode === 'register'} onClick={() => setMode('register')}>Yeni hesab</button>
        </div>
        <div className="field">
          <label htmlFor="auth-user">Hesab adı</label>
          <input id="auth-user" className="input" autoComplete="username" value={username} maxLength={24}
            aria-invalid={!!username && !nameOk} onChange={(e) => setUsername(e.target.value)} />
          <span className="hint">3–24 simvol: hərf, rəqəm, alt xətt</span>
        </div>
        <div className="field">
          <label htmlFor="auth-pass">Şifrə</label>
          <div style={{ position: 'relative' }}>
            <input id="auth-pass" className="input" type={show ? 'text' : 'password'} value={password} maxLength={128}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} style={{ paddingRight: 52 }}
              aria-invalid={!!password && !passOk} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" className="btn btn-ghost icon-btn" style={{ position: 'absolute', right: 2, top: 2 }}
              aria-label={show ? 'Şifrəni gizlət' : 'Şifrəni göstər'} onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</button>
          </div>
          <span className="hint">Ən azı 12 simvol. Başqa xidmətlərdəki şifrəni istifadə etmə.</span>
        </div>
        {error && <p className="notice error" role="alert">{error}</p>}
        <p className="notice"><ShieldCheck aria-hidden /><span>Google və Apple ilə giriş növbəti mərhələdə əlavə olunacaq.</span></p>
      </form>
    </Sheet>
  );
}
