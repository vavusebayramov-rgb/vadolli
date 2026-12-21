"""lib/**/*.dart içindəki tr('…') açarlarını çıxarır və lüğətdə olmayanları göstərir.
İstifadə: python3 tool/i18n_keys.py  (test/i18n_test.dart eyni yoxlamanı edir)."""
import glob, os, re
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
keys = set()
for f in glob.glob(os.path.join(here, 'lib', '**', '*.dart'), recursive=True):
    if f.endswith('strings.dart'):
        continue
    src = open(f, encoding='utf8').read()
    for m in re.finditer(r"\btr\(\s*'((?:[^'\\]|\\.)*)'", src):
        keys.add(m.group(1).replace("\\'", "'"))
known = set()
for f in glob.glob(os.path.join(here, '..', 'web', 'i18n', '*.tsv')) + glob.glob(os.path.join(here, 'i18n', '*.tsv')):
    for ln in open(f, encoding='utf8'):
        if ln.strip() and not ln.startswith('#'):
            known.add(ln.split('\t')[0])
for k in sorted(keys - known):
    print(k)
