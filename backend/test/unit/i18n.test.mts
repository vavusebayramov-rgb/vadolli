import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
// @ts-ignore — kompilyasiya olunmuş CJS modul
import i18n from '../../dist/common/i18n.js';

const { hasTranslation, pickLang, translate } = i18n as typeof import('../../src/common/i18n');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : [];
  });
}

test('istifadəçiyə gedən hər server mesajının en/tr/ru tərcüməsi var', () => {
  const src = new URL('../../src', import.meta.url).pathname;
  const re = /(?:Exception\(|message: |@Authenticated\(|(?<!description|example|instructions): \(?)'([A-ZÇƏĞIİÖŞÜ0-9][^']*[.!?])'/g;
  const missing = new Set<string>();
  for (const f of files(src)) {
    if (f.includes('/migrations/') || f.includes('/cli/') || f.endsWith('i18n.ts') || f.endsWith('env.ts') || f.endsWith('run-migrations.ts') || f.endsWith('mcp.controller.ts')) continue;
    for (const m of readFileSync(f, 'utf8').matchAll(re)) if (!hasTranslation(m[1])) missing.add(`${m[1]}  (${f.split('/src/')[1]})`);
  }
  assert.deepEqual([...missing], []);
});

test('Accept-Language seçimi və tərcümə', () => {
  assert.equal(pickLang('en-US,en;q=0.9'), 'en');
  assert.equal(pickLang('de-DE, ru;q=0.8'), 'ru');
  assert.equal(pickLang(undefined), 'az');
  assert.equal(translate('Elan tapılmadı.', 'tr'), 'İlan bulunamadı.');
  assert.equal(translate('Elan tapılmadı.', 'az'), 'Elan tapılmadı.');
});
