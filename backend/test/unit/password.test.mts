import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hashPassword, verifyPassword } from '../../dist/modules/auth/password.js';

test('şifrə hash-i yoxlanılır, yanlış şifrə və boş hash rədd edilir', async () => {
  const h = await hashPassword('uzun-sinaq-sifresi');
  assert.match(h, /^scrypt\$16384\$8\$1\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
  assert.equal(await verifyPassword('uzun-sinaq-sifresi', h), true);
  assert.equal(await verifyPassword('basqa-sifre-12345', h), false);
  assert.equal(await verifyPassword('uzun-sinaq-sifresi', null), false);
});
