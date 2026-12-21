import { CATALOG } from '../../catalog/catalog';
import { searchWords } from '../../common/search';

/**
 * Səsli / sərbəst mətn sorğusunu filtrlərə çevirir — LLM olmadan, qaydalarla və dörd dildə (az, en, tr, ru).
 * "Sultanahmetdə 300 liradan ucuz toyuq dönər", "cheapest hostel near Taksim open now",
 * "дешёвый донер рядом" → { category, sub, q, maxPrice, sort, near, openNow, area }.
 * Mobil demo backend-də eyni qaydaların Dart versiyası var (mobile/lib/data/assistant_parser.dart).
 */
export type Lang = 'az' | 'en' | 'tr' | 'ru';

export interface ParsedQuery {
  q: string;
  category: string | null;
  sub: string | null;
  maxPrice: number | null;
  sort: 'price' | 'distance' | null;
  near: boolean;
  openNow: boolean;
  area: { name: string; lat: number; lon: number } | null;
  /** İstifadəçiyə "belə başa düşdüm" kimi göstərilən etiketlər (seçilmiş dildə). */
  chips: string[];
}

const W = (s: string) => new Set(searchWords(s));
const CHEAP = W('ucuz ucuzu ən ucuz cheap cheapest budget inexpensive дешево дешевый дешёвый дешевле самый ekonomik uygun');
const NEAR = W('yaxın yaxında yaxınlıqda yaxinliqda near nearby close closest around yakın yakında yakınımda civar рядом близко поблизости ближайший недалеко');
const OPEN = W('açıq indi hazırda open now currently açık şimdi открыт открытый сейчас');
const LIMIT = W('qədər qeder aşağı altı alti -dan under below less max maximum up to kadar altında az до дешевле меньше максимум не дороже');
const CURRENCY = W('lira lirə tl try ₺ лир лиры лира');
const STOP = W(`mən mənə men mene bir harada harda hara var tap göstər axtar istəyirəm lazımdır olan üçün və ilə da də ən
  i me my a an the find show search where is are for in at to of with want need please some any get
  ben bana bir nerede var bul göster istiyorum lazım için ve ile de da en
  я мне где есть найди найти покажи хочу нужно нужен в на для и с самый
  istanbul istanbulda стамбул стамбуле`);

/** "liradan", "лиры", "250tl" — valyuta sözü şəkilçi ilə də tanınır. */
const isCurrency = (x: string) => CURRENCY.has(x) || /^\d+(tl|try|lira)$/.test(x) || ['lira', 'lire', 'лир'].some((c) => x.startsWith(c));
/** "300-dən ucuz" — hədd sözü; "ucuz" rəqəmin yanında da hədd sayılır. */
const isLimit = (x: string) => LIMIT.has(x) || CHEAP.has(x);

interface Named { slug: string; name: string; i18n: { en: string; tr: string; ru: string } }
const tokens = (x: Named) => new Set(searchWords([x.name, x.i18n.en, x.i18n.tr, x.i18n.ru].join(' ')).filter((t) => t.length >= 3));

const GROUPS = CATALOG.categories.flatMap((c) => c.groups.map((g) => ({ cat: c, group: g, tokens: tokens(g) })));
const CATS = CATALOG.categories.map((c) => ({ cat: c, tokens: tokens(c) }));
const AREAS = CATALOG.areas.map((a) => ({ area: a, tokens: searchWords(a.name) }));

/** Söz uyğunluğu: tam və ya kök (rus/türk/az şəkilçiləri üçün ən azı 4 hərflik ortaq başlanğıc). */
function matches(word: string, token: string) {
  if (word === token) return true;
  if (word.length >= 4 && token.startsWith(word)) return true;
  return token.length >= 4 && word.startsWith(token) && word.length - token.length <= 4;
}

function label(x: Named, lang: Lang) {
  return lang === 'az' ? x.name : x.i18n[lang];
}

export function parseQuery(text: string, lang: Lang = 'az'): ParsedQuery {
  const words = searchWords(text.slice(0, 300)).slice(0, 30);
  const used = new Set<number>();
  const chips: string[] = [];
  const r: ParsedQuery = { q: '', category: null, sub: null, maxPrice: null, sort: null, near: false, openNow: false, area: null, chips };

  // Qiymət həddi: hər hansı rəqəm + yaxınlıqda hədd və ya valyuta sözü.
  words.forEach((w, i) => {
    if (!/^\d{1,6}$/.test(w)) return;
    const around = words.slice(Math.max(0, i - 3), i + 4);
    if (around.some((x) => isLimit(x) || isCurrency(x))) {
      r.maxPrice = Number(w);
      used.add(i);
      words.forEach((x, j) => { if (Math.abs(j - i) <= 3 && (isLimit(x) || isCurrency(x))) used.add(j); });
    }
  });
  words.forEach((w, i) => {
    if (CHEAP.has(w)) { r.sort = 'price'; used.add(i); }
    if (NEAR.has(w)) { r.near = true; used.add(i); }
    if (OPEN.has(w)) { r.openNow = true; used.add(i); }
    if (STOP.has(w)) used.add(i);
  });

  // Rayon: "Sultanahmetdə", "Kadıköy'de", "Taksim".
  for (const a of AREAS) {
    const idx = a.tokens.map((t) => words.findIndex((w, i) => !used.has(i) && matches(w, t)));
    if (idx.every((i) => i >= 0)) { r.area = a.area; idx.forEach((i) => used.add(i)); break; }
  }

  // Qrup (məs. Dönər, Hostel) — tapılmasa kateqoriya.
  let best: { score: number; g: (typeof GROUPS)[number]; hit: number[] } | null = null;
  for (const g of GROUPS) {
    const hit = words.map((w, i) => (!used.has(i) && [...g.tokens].some((t) => matches(w, t)) ? i : -1)).filter((i) => i >= 0);
    if (hit.length && (!best || hit.length > best.score)) best = { score: hit.length, g, hit };
  }
  if (best) {
    r.category = best.g.cat.slug;
    r.sub = best.g.group.slug;
    best.hit.forEach((i) => used.add(i));
  } else {
    for (const c of CATS) {
      const hit = words.map((w, i) => (!used.has(i) && [...c.tokens].some((t) => matches(w, t)) ? i : -1)).filter((i) => i >= 0);
      if (hit.length) { r.category = c.cat.slug; hit.forEach((i) => used.add(i)); break; }
    }
  }

  r.q = words.filter((w, i) => !used.has(i) && !/^\d+$/.test(w)).join(' ');
  if (r.near && !r.area) r.sort = r.sort ?? 'distance';

  const cat = CATALOG.categories.find((c) => c.slug === r.category);
  const grp = cat?.groups.find((g) => g.slug === r.sub);
  if (grp) chips.push(label(grp, lang)); else if (cat) chips.push(label(cat, lang));
  if (r.q) chips.push(`“${r.q}”`);
  if (r.area) chips.push(`📍 ${r.area.name}`);
  const T = CHIPS[lang];
  if (r.maxPrice !== null) chips.push(`≤ ${r.maxPrice} ₺`);
  if (r.sort === 'price') chips.push(T.cheap);
  if (r.near) chips.push(T.near);
  if (r.openNow) chips.push(T.open);
  return r;
}

const CHIPS: Record<Lang, { cheap: string; near: string; open: string }> = {
  az: { cheap: 'Ucuzdan bahaya', near: 'Yaxınlıqda', open: 'İndi açıq' },
  en: { cheap: 'Cheapest first', near: 'Nearby', open: 'Open now' },
  tr: { cheap: 'Ucuzdan pahalıya', near: 'Yakında', open: 'Şimdi açık' },
  ru: { cheap: 'Сначала дешёвые', near: 'Рядом', open: 'Открыто сейчас' },
};
