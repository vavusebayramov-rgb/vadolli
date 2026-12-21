import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-ignore — kompilyasiya olunmuş CJS modullar
import parseMod from '../../dist/modules/assistant/parse.js';
// @ts-ignore
import hoursMod from '../../dist/common/hours.js';

const { parseQuery } = parseMod as typeof import('../../src/modules/assistant/parse');
const { isOpenAt, istanbulMinute } = hoursMod as typeof import('../../src/common/hours');

test('səsli sorğu dörd dildə filtrlərə çevrilir', () => {
  const az = parseQuery('Sultanahmetdə 300 liradan ucuz toyuq dönər', 'az');
  assert.equal(az.sub, 'doner');
  assert.equal(az.maxPrice, 300);
  assert.equal(az.sort, 'price');
  assert.equal(az.area?.name, 'Sultanahmet');
  assert.equal(az.q, 'toyuq');

  const en = parseQuery('cheapest hostel near Taksim open now', 'en');
  assert.deepEqual([en.category, en.sub, en.near, en.openNow, en.area?.name], ['qalma', 'hostel', true, true, 'Taksim']);
  assert.ok(en.chips.includes('Open now'));

  const ru = parseQuery('дешёвый донер рядом', 'ru');
  assert.deepEqual([ru.sub, ru.near, ru.sort], ['doner', true, 'price']);

  const tr = parseQuery('tavuk dürüm 250 tl altı', 'tr');
  assert.deepEqual([tr.q, tr.maxPrice], ['tavuk durum', 250]);
});

test('iş saatı: gecəyarıdan sonra, 24 saat, naməlum format', () => {
  assert.equal(isOpenAt('09:00–22:00', 9 * 60), true);
  assert.equal(isOpenAt('09:00–22:00', 22 * 60), false);
  assert.equal(isOpenAt('10:00–02:00', 60), true);
  assert.equal(isOpenAt('10:00–02:00', 5 * 60), false);
  assert.equal(isOpenAt('12:00–00:00', 23 * 60 + 59), true);
  assert.equal(isOpenAt('24 saat', 3 * 60), true);
  assert.equal(isOpenAt('Razılaşma ilə', 600), null);
  assert.equal(istanbulMinute(new Date('2026-12-21T21:30:00Z')), 30); // İstanbulda 00:30
});
