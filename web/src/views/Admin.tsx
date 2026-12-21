import { BarChart3, Search, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatDate } from '../lib/format';
import { L, t } from '../lib/i18n';
import type { AdminStats, AdminUser, Meta, User } from '../lib/types';
import { useToast } from '../components/Toast';

const ROLE = (r: User['role']) => ({ user: t('İstifadəçi'), moderator: t('Moderator'), admin: t('Admin') })[r];

export function Admin({ meta, me }: { meta: Meta | null; me: User }) {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const toast = useToast();
  useEffect(() => { api.adminStats().then(setStats).catch((e) => setError(e.message)); }, []);
  useEffect(() => {
    const h = setTimeout(() => api.adminUsers(q).then(setUsers).catch((e) => setError(e.message)), 250);
    return () => clearTimeout(h);
  }, [q]);

  async function setRole(u: AdminUser, role: User['role']) {
    try { await api.setRole(u.id, role); setUsers((xs) => xs?.map((x) => (x.id === u.id ? { ...x, role } : x)) ?? null); toast(t('Rol yeniləndi.')); }
    catch (e) { toast((e as Error).message, 'error'); }
  }

  const max = Math.max(1, ...(stats?.byCategory.map((c) => c.n) ?? [1]));
  const tiles: Array<[string, number | undefined]> = [
    [t('İstifadəçilər'), stats?.users], [t('Son 7 gündə yeni'), stats?.usersWeek], [t('Real elanlar'), stats?.offers],
    [t('TEST obyektləri'), stats?.testOffers], [t('Yoxlama gözləyir'), stats?.pending], [t('Açıq şikayətlər'), stats?.openReports],
    [t('Sorğular'), stats?.requests], [t('Qəbul edilmiş sorğular'), stats?.acceptedRequests], [t('Rəylər'), stats?.ratings],
  ];
  return (
    <div className="container">
      <header className="page-head"><h1>{t('Admin paneli')}</h1><p>{t('İstifadəçilər, rollar və platformanın göstəriciləri.')}</p></header>
      {error && <p className="notice error">{error}</p>}
      <section aria-labelledby="st"><h2 id="st" className="section-title"><BarChart3 aria-hidden /> {t('Göstəricilər')}</h2>
        <div className="stat-grid">
          {tiles.map(([label, v]) => <div key={label} className="stat"><b>{v ?? '…'}</b><span>{label}</span></div>)}
        </div>
        <ul className="cat-bars">
          {stats?.byCategory.map((c) => (
            <li key={c.slug}><span>{L(meta?.categories.find((x) => x.slug === c.slug)) || c.name}</span>
              <span className="bar"><i style={{ width: `${(c.n / max) * 100}%` }} /></span><b>{c.n}</b></li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="us"><h2 id="us" className="section-title"><Users aria-hidden /> {t('İstifadəçilər')}</h2>
        <div className="search compact"><Search aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Hesab adı ilə axtar')} aria-label={t('Hesab adı ilə axtar')} />
        </div>
        <table className="table">
          <thead><tr><th>{t('Hesab')}</th><th>{t('Qeydiyyat')}</th><th>{t('Elan')}</th><th>{t('Rol')}</th></tr></thead>
          <tbody>
            {users?.map((u) => (
              <tr key={u.id}>
                <td>@{u.username}</td><td>{formatDate(u.createdAt)}</td><td>{u.offers}</td>
                <td>
                  <select className="select" value={u.role} disabled={u.id === me.id} aria-label={t('Rol')}
                    onChange={(e) => setRole(u, e.target.value as User['role'])}>
                    {(['user', 'moderator', 'admin'] as const).map((r) => <option key={r} value={r}>{ROLE(r)}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
