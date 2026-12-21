// Bütün t('…') açarlarının en/tr/ru tərcüməsi olduğunu yoxlayır. İstifadə: npm run i18n:check
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src', import.meta.url).pathname;
const files = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : []; });
// Bazada Azərbaycanca saxlanılan və göstərilərkən t() ilə tərcümə olunan dəyərlər.
const DYNAMIC = [
  'porsiya', 'ədəd', 'kq', 'litr', 'xidmət', 'gecə', 'gün', 'ay', 'saat', 'nəfər', 'bilet', 'paket', 'km',
  'Sabit', 'Səyyar', 'Fərdi', 'Evdən', '24 saat', 'Razılaşma ilə',
  'Yanlış məlumat', 'Qayda pozuntusu', 'Digər',
  'Hamısı', 'Gözləyir', 'Yayımda', 'Rədd', 'Gizli',
  'Açıq', 'Bağlandı', 'Elan gizlədildi', 'Elan silinib',
];
const keys = new Set(DYNAMIC);
for (const f of files(root)) {
  if (f.endsWith('strings.ts')) continue;
  for (const m of readFileSync(f, 'utf8').matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)) keys.add(m[1].replace(/\\'/g, "'"));
}
const src = readFileSync(join(root, 'lib/strings.ts'), 'utf8');
const have = new Set([...src.matchAll(/^\s*'((?:[^'\\]|\\.)*)':/gm)].map((m) => m[1].replace(/\\'/g, "'")));
const missing = [...keys].filter((k) => !have.has(k));
const unused = [...have].filter((k) => !keys.has(k));
if (process.argv.includes('--list')) { console.log(missing.join('\n')); process.exit(0); }
if (unused.length) console.warn(`İstifadə olunmayan ${unused.length} açar:\n  ${unused.join('\n  ')}`);
if (missing.length) { console.error(`Tərcüməsi olmayan ${missing.length} açar:\n  ${missing.join('\n  ')}`); process.exit(1); }
console.log(`i18n: ${keys.size} açarın hamısı tərcümə olunub (en, tr, ru).`);
