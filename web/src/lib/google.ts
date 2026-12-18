/** Google Identity Services (veb). Script yalnız client ID konfiqurasiya olunubsa yüklənir. */
interface GoogleId {
  initialize(o: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: 'popup'; auto_select?: boolean }): void;
  renderButton(el: HTMLElement, o: Record<string, unknown>): void;
}
declare global { interface Window { google?: { accounts: { id: GoogleId } } } }

let loading: Promise<GoogleId> | null = null;
export function loadGoogle(): Promise<GoogleId> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error('Google yüklənmədi.')));
    s.onerror = () => { loading = null; reject(new Error('Google ilə giriş yüklənmədi. İnterneti yoxla.')); };
    document.head.appendChild(s);
  });
  return loading;
}
