import { Bell, CalendarCheck, Compass, Gauge, Heart, Languages, LayoutList, LogOut, Plus, Shield, UserRound } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, hasToken, setToken } from './lib/api';
import { setCatalogMeta } from './lib/catalog';
import { useFavorites } from './lib/favorites';
import { currentPosition, distanceMeters, type Point } from './lib/geo';
import { getLang, LANGS, setLang, t, type Lang } from './lib/i18n';
import type { Comparison, Meta, Offer, User } from './lib/types';
import { AuthSheet } from './components/AuthSheet';
import { CompareSheet } from './components/CompareSheet';
import { Logo } from './components/icons';
import { NotificationsSheet } from './components/Notifications';
import { OfferDetail } from './components/OfferDetail';
import { OfferForm } from './components/OfferForm';
import { ReportSheet } from './components/ReportSheet';
import { RequestSheet } from './components/RequestSheet';
import { Sheet } from './components/Sheet';
import { useToast } from './components/Toast';
import { Admin } from './views/Admin';
import { Explore } from './views/Explore';
import { Favorites } from './views/Favorites';
import { Moderation } from './views/Moderation';
import { MyOffers } from './views/MyOffers';
import { Requests } from './views/Requests';

type Tab = 'explore' | 'favorites' | 'mine' | 'requests' | 'moderation' | 'admin';
const TABS: Tab[] = ['explore', 'favorites', 'mine', 'requests', 'moderation', 'admin'];
const PRIVATE: Tab[] = ['mine', 'requests', 'moderation', 'admin'];
const tabFromHash = (): Tab => (TABS.find((x) => location.hash === `#/${x}`) ?? 'explore');
const sellerFromHash = () => /^#\/seller\/([a-z0-9_]{3,24})$/.exec(location.hash)?.[1] ?? null;

export default function App() {
  const [lang, setLangState] = useState<Lang>(getLang());
  const [tab, setTabState] = useState<Tab>(tabFromHash);
  const [seller, setSeller] = useState<string | null>(sellerFromHash);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [position, setPosition] = useState<Point | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const [detail, setDetail] = useState<Offer | null>(null);
  const [compare, setCompare] = useState<Comparison | null>(null);
  const [reporting, setReporting] = useState<Offer | null>(null);
  const [requesting, setRequesting] = useState<Offer | null>(null);
  const [auth, setAuth] = useState<{ open: boolean; reason?: string; then?: () => void }>({ open: false });
  const [account, setAccount] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Offer | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const fav = useFavorites();
  const toast = useToast();

  const setTab = (x: Tab) => { location.hash = `#/${x}`; setTabState(x); setSeller(null); window.scrollTo({ top: 0 }); };
  const openSeller = (name: string) => { setDetail(null); location.hash = `#/seller/${name}`; };
  useEffect(() => {
    const on = () => { setTabState(tabFromHash()); setSeller(sellerFromHash()); };
    const sc = () => setScrolled(window.scrollY > 8);
    window.addEventListener('hashchange', on); window.addEventListener('scroll', sc, { passive: true });
    return () => { window.removeEventListener('hashchange', on); window.removeEventListener('scroll', sc); };
  }, []);

  useEffect(() => {
    api.meta().then((m) => { setCatalogMeta(m); setMeta(m); }).catch((e) => toast(e.message, 'error'));
    if (hasToken()) api.me().then(setUser).catch(() => setToken(null));
  }, [toast]);

  // Oxunmamış bildirişlər: daxil olmuş istifadəçi üçün dəqiqədə bir yoxlanır.
  useEffect(() => {
    if (!user) { setUnread(0); return; }
    const poll = () => api.unread().then((r) => setUnread(r.unread)).catch(() => {});
    poll();
    const h = setInterval(poll, 60_000);
    return () => clearInterval(h);
  }, [user, reloadKey]);

  const requireAuth = useCallback((reason: string, then: () => void) => {
    if (user) return then();
    setAuth({ open: true, reason, then });
  }, [user]);

  // Qorunan bölmələrə girişdə hesab tələb et
  useEffect(() => {
    if (PRIVATE.includes(tab) && !user && !hasToken()) {
      const target = tab;
      setTab('explore');
      setAuth({ open: true, reason: t('Bu bölmə üçün daxil ol.'), then: () => setTab(target) });
    }
    if (tab === 'moderation' && user && !user.moderator) setTab('explore');
    if (tab === 'admin' && user && user.role !== 'admin') setTab('explore');
  }, [tab, user]); // eslint-disable-line

  function changeLang(l: Lang) {
    setLang(l); setLangState(l); setLangOpen(false);
    api.meta().then((m) => { setCatalogMeta(m); setMeta(m); }).catch(() => {});
  }

  async function locate() {
    setGeoBusy(true);
    try { setPosition(await currentPosition()); toast(t('GPS aktivdir. Məkanın serverə göndərilmir.')); }
    catch (e) { toast((e as Error).message, 'error'); }
    finally { setGeoBusy(false); }
  }

  async function openCompare(o: Offer) {
    try { const c = await api.compare(o.id); setDetail(null); setCompare(c); } catch (e) { toast((e as Error).message, 'error'); }
  }

  async function openOffer(id: string) {
    try { setNotifOpen(false); setDetail(await api.offer(id)); } catch (e) { toast((e as Error).message, 'error'); }
  }

  async function removeOffer(o: Offer) {
    if (!confirm(t('Elan silinsin? Bu əməliyyat geri qaytarılmır.'))) return;
    try { await api.deleteOffer(o.id); setDetail(null); setReloadKey((k) => k + 1); toast(t('Elan silindi.')); }
    catch (e) { toast((e as Error).message, 'error'); }
  }

  function logout() {
    setToken(null); setUser(null); setAccount(false); setTab('explore'); setReloadKey((k) => k + 1);
    toast(t('Hesabdan çıxdın.'));
  }

  const startAdd = () => requireAuth(t('Elan əlavə etmək üçün daxil ol və ya hesab yarat.'), () => { setEditing(null); setAdding(true); });
  const catBy = (slug?: string) => meta?.categories.find((c) => c.slug === slug);
  const detailDistance = detail && position && detail.lat !== null && detail.lon !== null
    ? distanceMeters(position, { lat: detail.lat, lon: detail.lon }) : undefined;
  const go = (x: Tab) => (PRIVATE.includes(x) ? requireAuth(t('Bu bölmə üçün daxil ol.'), () => setTab(x)) : setTab(x));

  const navItems: Array<{ id: Tab; label: string; icon: React.ReactNode; show: boolean }> = [
    { id: 'explore', label: t('Kəşf et'), icon: <Compass />, show: true },
    { id: 'favorites', label: t('Seçilmişlər'), icon: <Heart />, show: true },
    { id: 'mine', label: t('Elanlarım'), icon: <LayoutList />, show: true },
    { id: 'requests', label: t('Sorğular'), icon: <CalendarCheck />, show: !!user },
    { id: 'moderation', label: t('Moderasiya'), icon: <Shield />, show: !!user?.moderator },
    { id: 'admin', label: t('Admin'), icon: <Gauge />, show: user?.role === 'admin' },
  ];
  const current = LANGS.find((l) => l.code === lang)!;

  return (
    <div className="shell" key={lang}>
      <a className="skip-link" href="#main">{t('Əsas məzmuna keç')}</a>
      <div className="test-strip" role="note">{t('SINAQ VERSİYASI · “TEST” işarəli obyektlər nümunədir, real satıcı deyil')}</div>
      <header className={'topbar' + (scrolled ? ' scrolled' : '')}>
        <div className="container">
          <a className="logo" href="#/explore" onClick={(e) => { e.preventDefault(); setTab('explore'); }} aria-label={t('Vadolli — ana səhifə')}>
            <Logo /> <span className="wordmark">Vado<b>lli</b></span>
          </a>
          <nav className="topnav" aria-label={t('Əsas naviqasiya')}>
            {navItems.filter((n) => n.show).map((n) => (
              <button key={n.id} className={'btn btn-ghost' + (tab === n.id && !seller ? ' active' : '')} aria-current={tab === n.id ? 'page' : undefined}
                onClick={() => go(n.id)}>
                {n.icon} {n.label}
              </button>
            ))}
          </nav>
          <div className="spacer" />
          <button className="btn btn-ghost lang-btn" onClick={() => setLangOpen(true)} aria-label={t('Dil: {l}', { l: current.label })}>
            <Languages /> <span>{current.code.toUpperCase()}</span>
          </button>
          {user && (
            <button className="btn btn-ghost icon-btn bell" onClick={() => setNotifOpen(true)} aria-label={t('Bildirişlər ({n} oxunmamış)', { n: unread })}>
              <Bell />{unread > 0 && <span className="dot">{unread > 9 ? '9+' : unread}</span>}
            </button>
          )}
          <button className="btn btn-primary fab-add" onClick={startAdd}><Plus /> {t('Elan əlavə et')}</button>
          <button className="btn" onClick={() => (user ? setAccount(true) : setAuth({ open: true }))} aria-label={user ? t('Hesab: {u}', { u: user.username }) : t('Daxil ol')}>
            <UserRound /> <span>{user ? user.username : t('Daxil ol')}</span>
          </button>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {(tab === 'explore' || seller) && (
          <Explore meta={meta} position={position} geoBusy={geoBusy} onLocate={locate} onForget={() => { setPosition(null); toast(t('Məkan unudulub.')); }}
            onPickPosition={(p) => { setPosition(p); toast(t('Mövqe xəritədən seçildi (yalnız bu cihazda).')); }}
            isFav={fav.has} onFav={fav.toggle} onOpen={setDetail} reloadKey={reloadKey} seller={seller} onClearSeller={() => setTab('explore')} />
        )}
        {!seller && tab === 'favorites' && (
          <Favorites meta={meta} ids={fav.ids} position={position} onFav={fav.toggle} onOpen={setDetail} onGone={fav.remove} onExplore={() => setTab('explore')} />
        )}
        {!seller && tab === 'mine' && user && (
          <MyOffers meta={meta} reloadKey={reloadKey} isFav={fav.has} onFav={fav.toggle} onOpen={setDetail} onAdd={startAdd} />
        )}
        {!seller && tab === 'requests' && user && <Requests reloadKey={reloadKey} />}
        {!seller && tab === 'moderation' && user?.moderator && <Moderation meta={meta} />}
        {!seller && tab === 'admin' && user?.role === 'admin' && <Admin meta={meta} me={user} />}
        <footer className="footer container">
          {t('Vadolli 1.2 · Sınaq versiyası · TEST obyektləri real deyil · Məkanın cihazında qalır')}
          {' · '}<a href="/llms.txt" target="_blank" rel="noopener">{t('AI assistentlər üçün')}</a>
        </footer>
      </main>

      <nav className="bottomnav" aria-label={t('Alt naviqasiya')}>
        {navItems.slice(0, 2).map((n) => (
          <button key={n.id} aria-current={tab === n.id ? 'page' : undefined} onClick={() => setTab(n.id)}>
            <span className="ind">{n.icon}</span>{n.label}
          </button>
        ))}
        <button className="add" onClick={startAdd}><span className="ind"><Plus /></span>{t('Əlavə et')}</button>
        <button aria-current={tab === 'mine' ? 'page' : undefined} onClick={() => go('mine')}>
          <span className="ind"><LayoutList /></span>{t('Elanlarım')}
        </button>
        <button onClick={() => (user ? setAccount(true) : setAuth({ open: true }))}>
          <span className="ind"><UserRound />{unread > 0 && <span className="dot" />}</span>{user ? t('Hesab') : t('Daxil ol')}
        </button>
      </nav>

      <OfferDetail offer={detail} meta={meta} user={user} category={catBy(detail?.category)} distance={detailDistance}
        favorite={!!detail && fav.has(detail.id)} requireAuth={requireAuth} onClose={() => setDetail(null)} onFavorite={() => detail && fav.toggle(detail.id)}
        onCompare={() => detail && openCompare(detail)}
        onReport={() => detail && requireAuth(t('Şikayət göndərmək üçün daxil ol.'), () => { setReporting(detail); setDetail(null); })}
        onRequest={() => detail && requireAuth(t('Sorğu göndərmək üçün hesabına daxil ol.'), () => { setRequesting(detail); setDetail(null); })}
        onEdit={() => detail && (setEditing(detail), setDetail(null), setAdding(true))}
        onSeller={openSeller}
        onRated={(avg, count) => detail && setDetail({ ...detail, rating: { avg, count } })}
        onDelete={() => detail && removeOffer(detail)} />
      <CompareSheet data={compare} onClose={() => setCompare(null)} onOpen={(o) => { setCompare(null); setDetail(o); }} />
      <ReportSheet offer={reporting} categories={meta?.reportCategories ?? []} onClose={() => setReporting(null)} />
      <RequestSheet offer={requesting} onClose={() => setRequesting(null)} onSent={() => { setRequesting(null); setTab('requests'); setReloadKey((k) => k + 1); }} />
      <NotificationsSheet open={notifOpen} onClose={() => setNotifOpen(false)} onRead={() => setUnread(0)} onOpenOffer={openOffer}
        onOpenRequests={() => { setNotifOpen(false); setTab('requests'); }} />
      <AuthSheet open={auth.open} reason={auth.reason} googleClientId={meta?.auth?.googleClientId} onClose={() => setAuth({ open: false })}
        onAuth={(u) => { setUser(u); const then = auth.then; setAuth({ open: false }); toast(t('Xoş gəldin, {u}!', { u: u.username })); setReloadKey((k) => k + 1); then?.(); }} />
      {meta && (
        <OfferForm open={adding} meta={meta} editing={editing} onClose={() => { setAdding(false); setEditing(null); }}
          onCreated={() => {
            const wasEdit = !!editing;
            setAdding(false); setEditing(null); setTab('mine'); setReloadKey((k) => k + 1);
            toast(wasEdit ? t('Dəyişiklik göndərildi. Moderator təsdiqindən sonra yenidən görünəcək.') : t('Elan göndərildi. Moderator təsdiqindən sonra hamıya görünəcək.'));
          }} />
      )}
      <Sheet open={langOpen} title={t('Dil')} onClose={() => setLangOpen(false)}>
        <div className="lang-list" role="radiogroup" aria-label={t('Dil')}>
          {LANGS.map((l) => (
            <button key={l.code} type="button" role="radio" aria-checked={l.code === lang} className={'btn btn-lg' + (l.code === lang ? ' btn-primary' : '')}
              onClick={() => changeLang(l.code)}>
              <span aria-hidden>{l.flag}</span> {l.label}
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet open={account} title={t('Hesab')} onClose={() => setAccount(false)}
        footer={<button className="btn btn-danger btn-lg" onClick={logout}><LogOut /> {t('Çıxış')}</button>}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="empty" style={{ padding: 0 }}><div className="ico"><UserRound /></div></div>
          <div>
            <p style={{ fontWeight: 700, fontSize: 'var(--fs-lg)' }}>{user?.username}</p>
            <p style={{ color: 'var(--muted)' }}>{user?.role === 'admin' ? t('Admin') : user?.moderator ? t('Moderator') : t('İstifadəçi')}</p>
          </div>
        </div>
        <div className="actions" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <button className="btn btn-lg" onClick={() => { setAccount(false); setNotifOpen(true); }}><Bell /> {t('Bildirişlər')}{unread > 0 && ` (${unread})`}</button>
          <button className="btn btn-lg" onClick={() => { setAccount(false); setTab('mine'); }}><LayoutList /> {t('Elanlarım')}</button>
          <button className="btn btn-lg" onClick={() => { setAccount(false); setTab('requests'); }}><CalendarCheck /> {t('Sorğular')}</button>
          {user && <button className="btn btn-lg" onClick={() => { setAccount(false); openSeller(user.username); }}><UserRound /> {t('Satıcı profilim')}</button>}
          {user?.moderator && <button className="btn btn-lg" onClick={() => { setAccount(false); setTab('moderation'); }}><Shield /> {t('Moderasiya paneli')}</button>}
          {user?.role === 'admin' && <button className="btn btn-lg" onClick={() => { setAccount(false); setTab('admin'); }}><Gauge /> {t('Admin paneli')}</button>}
          <button className="btn btn-lg" onClick={() => { setAccount(false); setLangOpen(true); }}><Languages /> {t('Dil')}: {current.label}</button>
        </div>
      </Sheet>
    </div>
  );
}
