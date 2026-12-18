import { Compass, Heart, LayoutList, LogOut, Plus, Shield, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, hasToken, setToken } from './lib/api';
import { useFavorites } from './lib/favorites';
import { currentPosition, distanceMeters, type Point } from './lib/geo';
import type { Comparison, Meta, Offer, User } from './lib/types';
import { AuthSheet } from './components/AuthSheet';
import { CompareSheet } from './components/CompareSheet';
import { Logo } from './components/icons';
import { OfferDetail } from './components/OfferDetail';
import { OfferForm } from './components/OfferForm';
import { ReportSheet } from './components/ReportSheet';
import { Sheet } from './components/Sheet';
import { useToast } from './components/Toast';
import { Explore } from './views/Explore';
import { Favorites } from './views/Favorites';
import { Moderation } from './views/Moderation';
import { MyOffers } from './views/MyOffers';

type Tab = 'explore' | 'favorites' | 'mine' | 'moderation';
const TABS: Tab[] = ['explore', 'favorites', 'mine', 'moderation'];
const tabFromHash = (): Tab => (TABS.find((t) => location.hash === `#/${t}`) ?? 'explore');

export default function App() {
  const [tab, setTabState] = useState<Tab>(tabFromHash);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [position, setPosition] = useState<Point | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const [detail, setDetail] = useState<Offer | null>(null);
  const [compare, setCompare] = useState<Comparison | null>(null);
  const [reporting, setReporting] = useState<Offer | null>(null);
  const [auth, setAuth] = useState<{ open: boolean; reason?: string; then?: () => void }>({ open: false });
  const [account, setAccount] = useState(false);
  const [adding, setAdding] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const fav = useFavorites();
  const toast = useToast();

  const setTab = (t: Tab) => { location.hash = `#/${t}`; setTabState(t); window.scrollTo({ top: 0 }); };
  useEffect(() => {
    const on = () => setTabState(tabFromHash());
    const sc = () => setScrolled(window.scrollY > 8);
    window.addEventListener('hashchange', on); window.addEventListener('scroll', sc, { passive: true });
    return () => { window.removeEventListener('hashchange', on); window.removeEventListener('scroll', sc); };
  }, []);

  useEffect(() => {
    api.meta().then(setMeta).catch((e) => toast(e.message, 'error'));
    if (hasToken()) api.me().then(setUser).catch(() => setToken(null));
  }, [toast]);

  const requireAuth = useCallback((reason: string, then: () => void) => {
    if (user) return then();
    setAuth({ open: true, reason, then });
  }, [user]);

  // Qorunan bölmələrə girişdə hesab tələb et
  useEffect(() => {
    if ((tab === 'mine' || tab === 'moderation') && !user && !hasToken()) {
      setTab('explore');
      setAuth({ open: true, reason: 'Elanlarını görmək üçün daxil ol.', then: () => setTab('mine') });
    }
    if (tab === 'moderation' && user && !user.moderator) setTab('explore');
  }, [tab, user]); // eslint-disable-line

  async function locate() {
    setGeoBusy(true);
    try { setPosition(await currentPosition()); toast('GPS aktivdir. Məkanın serverə göndərilmir.'); }
    catch (e) { toast((e as Error).message, 'error'); }
    finally { setGeoBusy(false); }
  }

  async function openCompare(o: Offer) {
    try { const c = await api.compare(o.id); setDetail(null); setCompare(c); } catch (e) { toast((e as Error).message, 'error'); }
  }

  async function removeOffer(o: Offer) {
    if (!confirm('Elan silinsin? Bu əməliyyat geri qaytarılmır.')) return;
    try { await api.deleteOffer(o.id); setDetail(null); setReloadKey((k) => k + 1); toast('Elan silindi.'); }
    catch (e) { toast((e as Error).message, 'error'); }
  }

  function logout() {
    setToken(null); setUser(null); setAccount(false); setTab('explore'); setReloadKey((k) => k + 1);
    toast('Hesabdan çıxdın.');
  }

  const startAdd = () => requireAuth('Elan əlavə etmək üçün daxil ol və ya hesab yarat.', () => setAdding(true));
  const catBy = (slug?: string) => meta?.categories.find((c) => c.slug === slug);
  const detailDistance = detail && position && detail.lat !== null && detail.lon !== null
    ? distanceMeters(position, { lat: detail.lat, lon: detail.lon }) : undefined;

  const navItems: Array<{ id: Tab; label: string; icon: React.ReactNode; show: boolean }> = [
    { id: 'explore', label: 'Kəşf et', icon: <Compass />, show: true },
    { id: 'favorites', label: 'Seçilmişlər', icon: <Heart />, show: true },
    { id: 'mine', label: 'Elanlarım', icon: <LayoutList />, show: true },
    { id: 'moderation', label: 'Moderasiya', icon: <Shield />, show: !!user?.moderator },
  ];

  return (
    <div className="shell">
      <a className="skip-link" href="#main">Əsas məzmuna keç</a>
      <header className={'topbar' + (scrolled ? ' scrolled' : '')}>
        <div className="container">
          <a className="logo" href="#/explore" onClick={(e) => { e.preventDefault(); setTab('explore'); }} aria-label="Vadolli — ana səhifə">
            <Logo /> <span className="wordmark">Vado<b>lli</b></span>
          </a>
          <nav className="topnav" aria-label="Əsas naviqasiya">
            {navItems.filter((n) => n.show).map((n) => (
              <button key={n.id} className={'btn btn-ghost' + (tab === n.id ? ' active' : '')} aria-current={tab === n.id ? 'page' : undefined}
                onClick={() => (n.id === 'mine' ? requireAuth('Elanlarını görmək üçün daxil ol.', () => setTab('mine')) : setTab(n.id))}>
                {n.icon} {n.label}
              </button>
            ))}
          </nav>
          <div className="spacer" />
          <button className="btn btn-primary fab-add" onClick={startAdd}><Plus /> Elan əlavə et</button>
          <button className="btn" onClick={() => (user ? setAccount(true) : setAuth({ open: true }))} aria-label={user ? `Hesab: ${user.username}` : 'Daxil ol'}>
            <UserRound /> <span>{user ? user.username : 'Daxil ol'}</span>
          </button>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {tab === 'explore' && (
          <Explore meta={meta} position={position} geoBusy={geoBusy} onLocate={locate} onForget={() => { setPosition(null); toast('Məkan unudulub.'); }}
            onPickPosition={(p) => { setPosition(p); toast('Mövqe xəritədən seçildi (yalnız bu cihazda).'); }}
            isFav={fav.has} onFav={fav.toggle} onOpen={setDetail} reloadKey={reloadKey} />
        )}
        {tab === 'favorites' && (
          <Favorites meta={meta} ids={fav.ids} position={position} onFav={fav.toggle} onOpen={setDetail} onGone={fav.remove} onExplore={() => setTab('explore')} />
        )}
        {tab === 'mine' && user && (
          <MyOffers meta={meta} reloadKey={reloadKey} isFav={fav.has} onFav={fav.toggle} onOpen={setDetail} onAdd={startAdd} />
        )}
        {tab === 'moderation' && user?.moderator && <Moderation meta={meta} />}
        <footer className="footer container">
          Vadolli 1.0 · Qapalı sınaq · Nümunə qiymətlər real deyil · Məkanın cihazında qalır
        </footer>
      </main>

      <nav className="bottomnav" aria-label="Alt naviqasiya">
        {navItems.slice(0, 2).map((n) => (
          <button key={n.id} aria-current={tab === n.id ? 'page' : undefined} onClick={() => setTab(n.id)}>
            <span className="ind">{n.icon}</span>{n.label}
          </button>
        ))}
        <button className="add" onClick={startAdd}><span className="ind"><Plus /></span>Əlavə et</button>
        <button aria-current={tab === 'mine' ? 'page' : undefined} onClick={() => requireAuth('Elanlarını görmək üçün daxil ol.', () => setTab('mine'))}>
          <span className="ind"><LayoutList /></span>Elanlarım
        </button>
        <button aria-current={tab === 'moderation' ? 'page' : undefined} onClick={() => (user ? setAccount(true) : setAuth({ open: true }))}>
          <span className="ind"><UserRound /></span>{user ? 'Hesab' : 'Daxil ol'}
        </button>
      </nav>

      <OfferDetail offer={detail} meta={meta} category={catBy(detail?.category)} distance={detailDistance}
        favorite={!!detail && fav.has(detail.id)} onClose={() => setDetail(null)} onFavorite={() => detail && fav.toggle(detail.id)}
        onCompare={() => detail && openCompare(detail)}
        onReport={() => detail && requireAuth('Şikayət göndərmək üçün daxil ol.', () => { setReporting(detail); setDetail(null); })}
        onDelete={() => detail && removeOffer(detail)} />
      <CompareSheet data={compare} onClose={() => setCompare(null)} onOpen={(o) => { setCompare(null); setDetail(o); }} />
      <ReportSheet offer={reporting} categories={meta?.reportCategories ?? []} onClose={() => setReporting(null)} />
      <AuthSheet open={auth.open} reason={auth.reason} googleClientId={meta?.auth?.googleClientId} onClose={() => setAuth({ open: false })}
        onAuth={(u) => { setUser(u); const then = auth.then; setAuth({ open: false }); toast(`Xoş gəldin, ${u.username}!`); setReloadKey((k) => k + 1); then?.(); }} />
      {meta && (
        <OfferForm open={adding} meta={meta} onClose={() => setAdding(false)}
          onCreated={() => { setAdding(false); setTab('mine'); setReloadKey((k) => k + 1); toast('Elan göndərildi. Moderator təsdiqindən sonra hamıya görünəcək.'); }} />
      )}
      <Sheet open={account} title="Hesab" onClose={() => setAccount(false)}
        footer={<button className="btn btn-danger btn-lg" onClick={logout}><LogOut /> Çıxış</button>}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="empty" style={{ padding: 0 }}><div className="ico"><UserRound /></div></div>
          <div>
            <p style={{ fontWeight: 700, fontSize: 'var(--fs-lg)' }}>{user?.username}</p>
            <p style={{ color: 'var(--muted)' }}>{user?.moderator ? 'Moderator' : 'İstifadəçi'}</p>
          </div>
        </div>
        <div className="actions" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <button className="btn btn-lg" onClick={() => { setAccount(false); setTab('mine'); }}><LayoutList /> Elanlarım</button>
          {user?.moderator && <button className="btn btn-lg" onClick={() => { setAccount(false); setTab('moderation'); }}><Shield /> Moderasiya paneli</button>}
        </div>
      </Sheet>
    </div>
  );
}
