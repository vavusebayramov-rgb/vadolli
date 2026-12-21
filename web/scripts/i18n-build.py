"""web/i18n/*.tsv (az<TAB>en<TAB>tr<TAB>ru) → src/lib/strings.ts. İstifadə: npm run i18n:build"""
import glob, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rows = {}
for f in sorted(glob.glob(os.path.join(root, 'i18n', '*.tsv'))):
    for ln in open(f, encoding='utf8'):
        ln = ln.rstrip('\n')
        if not ln or ln.startswith('#'):
            continue
        parts = ln.split('\t')
        if len(parts) != 4:
            raise SystemExit(f'{f}: 4 sütun gözlənilir: {ln}')
        rows[parts[0]] = parts[1:]
q = lambda s: "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"
out = ['/** Veb interfeys tərcümələri: Azərbaycan mətni → [en, tr, ru]. Mənbə: web/i18n/*.tsv (npm run i18n:build). */',
       'export const STRINGS: Record<string, [string, string, string]> = {']
out += [f'  {q(k)}: [{q(v[0])}, {q(v[1])}, {q(v[2])}],' for k, v in rows.items()]
out.append('};\n')
open(os.path.join(root, 'src', 'lib', 'strings.ts'), 'w', encoding='utf8').write('\n'.join(out))
print(f'{len(rows)} tərcümə yazıldı.')
