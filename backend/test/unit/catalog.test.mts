import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const backend = readFileSync(new URL('../../src/catalog/istanbul.json', import.meta.url), 'utf8');
const mobile = readFileSync(new URL('../../../mobile/assets/istanbul_catalog.json', import.meta.url), 'utf8');

test('backend və mobil kataloq eynidir (node catalog/build-catalog.mjs)', () => {
  assert.equal(backend, mobile);
});

test('kataloq tutarlıdır: unikal slug-lar, aralıqda qiymətlər, qrupu olan nümunələr', () => {
  const c = JSON.parse(backend);
  const slugs = c.categories.map((x: any) => x.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const s of c.samples) {
    const g = c.categories.find((x: any) => x.slug === s.category)?.groups.find((x: any) => x.slug === s.sub);
    assert.ok(g, `${s.category}/${s.sub}`);
    const item = g.items.find((i: any) => i.name === s.service);
    assert.ok(item && s.price >= item.min && s.price <= item.max && s.unit === item.unit, s.service);
    assert.ok(Math.abs(s.lat - 41.0) < 0.4 && Math.abs(s.lon - 29.0) < 0.4, `${s.name} İstanbuldan kənardadır`);
  }
});
