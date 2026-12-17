import { useCallback, useEffect, useState } from 'react';

const KEY = 'vadolli.fav';
const read = (): string[] => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};

/** Seçilmişlər bu cihazda saxlanılır (hesab tələb olunmur). */
export function useFavorites() {
  const [ids, setIds] = useState<string[]>(read);
  useEffect(() => {
    const sync = (e: StorageEvent) => e.key === KEY && setIds(read());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const toggle = useCallback((id: string) => {
    setIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* yaddaş yoxdur */ }
      return next;
    });
  }, []);
  const remove = useCallback((gone: string[]) => setIds((prev) => {
    const next = prev.filter((x) => !gone.includes(x));
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* */ }
    return next;
  }), []);
  return { ids, has: (id: string) => ids.includes(id), toggle, remove };
}
