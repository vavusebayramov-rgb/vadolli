/**
 * Uçdan-uca testlər real PostgreSQL üzərində işləyir.
 * TEST_DATABASE_URL verilməlidir; baza hər işə salınmada sıfırlanır (public sxemi silinir!).
 *   TEST_DATABASE_URL=postgresql://user:pass@localhost:5432/vadolli_test npm run test:e2e
 */
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import pg from 'pg';
import request from 'supertest';
import { NestFactory } from '@nestjs/core';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';

const { Client } = pg;

/** Kiçik, jest-ə bənzər köməkçi (node:assert üzərində). */
function expect(actual: any) {
  const api = {
    toBe: (v: unknown) => assert.equal(actual, v),
    toEqual: (v: unknown) => assert.deepEqual(actual, v),
    toContain: (v: unknown) => assert.ok(actual.includes(v), `${JSON.stringify(actual)} içində ${String(v)} yoxdur`),
    toHaveLength: (n: number) => assert.equal(actual.length, n),
    toBeGreaterThan: (n: number) => assert.ok(actual > n, `${actual} > ${n} deyil`),
    toMatchObject: (o: Record<string, unknown>) => {
      assert.ok(actual, 'obyekt tapılmadı');
      for (const [k, v] of Object.entries(o)) assert.deepEqual(actual[k], v, `${k} sahəsi uyğun deyil`);
    },
    not: { toContain: (v: unknown) => assert.ok(!actual.includes(v), `${String(v)} gözlənilmirdi`) },
  };
  return api;
}

const TEST_DB = process.env.TEST_DATABASE_URL;
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

describe('Vadolli API (e2e)', { skip: !TEST_DB && 'TEST_DATABASE_URL verilməyib' }, () => {
  let app: Awaited<ReturnType<typeof NestFactory.create>>;
  let http: ReturnType<typeof request>;

  const offer = (over: Record<string, unknown> = {}) => ({
    name: 'Test dönərçisi', category: 'yemek', service: 'Toyuq dönər', price: 80, unit: 'porsiya',
    area: 'Beşiktaş', kind: 'Sabit', hours: '10:00–22:00', notes: '', photo: PNG, ...over,
  });

  async function signup(username: string): Promise<string> {
    const res = await http.post('/api/auth/register').send({ username, password: 'uzun-sinaq-sifresi' }).expect(201);
    return res.body.accessToken;
  }
  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
  async function setRole(username: string, role: string) {
    const c = new Client({ connectionString: TEST_DB });
    await c.connect();
    await c.query('UPDATE users SET role=$1 WHERE username=$2', [role, username]);
    await c.end();
  }

  before(async () => {
    const c = new Client({ connectionString: TEST_DB });
    await c.connect();
    await c.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await c.end();
    process.env.DATABASE_URL = TEST_DB;
    process.env.WEB_DIST = '/nonexistent';
    process.env.NODE_ENV = 'test';
    process.env.GOOGLE_CLIENT_IDS = 'web-client.apps.googleusercontent.com,android-client.apps.googleusercontent.com';
    const { AppModule } = await import('../dist/app.module.js');
    const { configureApp } = await import('../dist/bootstrap.js');
    app = await NestFactory.create(AppModule, { bodyParser: false, logger: ['error'] });
    configureApp(app);
    await app.init();
    http = request(app.getHttpServer());
  });

  after(async () => app?.close());

  it('serves health, meta and seeded demo catalog', async () => {
    const health = await http.get('/api/health').expect(200);
    expect(health.body).toMatchObject({ status: 'ok', database: 'up' });
    const meta = await http.get('/api/meta').expect(200);
    expect(meta.body.categories.map((c: { slug: string }) => c.slug)).toContain('yemek');
    const list = await http.get('/api/offers').expect(200);
    expect(list.body.total).toBeGreaterThan(300);
    expect(list.body.items.every((o: { isDemo: boolean }) => o.isDemo)).toBe(true);
  });

  it('searches with Azerbaijani letters, transliteration and any word order', async () => {
    for (const q of ['shalvar qisaltma', 'qısaltma şalvar', 'qutab', 'iskender', 'simit seyyar', 'toyuq doner', 'hostel taksim']) {
      const res = await http.get('/api/offers').query({ q }).expect(200);
      expect(res.body.total).toBeGreaterThan(0);
    }
    const none = await http.get('/api/offers').query({ q: 'toyuq bərbər' }).expect(200);
    expect(none.body.total).toBe(0);
    const cheap = await http.get('/api/offers').query({ category: 'yemek', maxPrice: 80, sort: 'price' }).expect(200);
    const prices = cheap.body.items.map((o: { price: number }) => o.price);
    expect(prices.length).toBeGreaterThan(3);
    assert.ok(prices.every((p: number, i: number) => p <= 80 && (i === 0 || prices[i - 1] <= p)), 'qiymət sırası');
  });

  it('rejects duplicate signup, wrong password and weak credentials', async () => {
    await signup('dup_user');
    await http.post('/api/auth/register').send({ username: 'DUP_user', password: 'uzun-sinaq-sifresi' }).expect(409);
    await http.post('/api/auth/login').send({ username: 'dup_user', password: 'yanlis-sifre-123' }).expect(401);
    await http.post('/api/auth/login').send({ username: 'nobody_here', password: 'yanlis-sifre-123' }).expect(401);
    const short = await http.post('/api/auth/register').send({ username: 'ab', password: 'short' }).expect(400);
    assert.equal(typeof short.body.error, 'string');
    const ok = await http.post('/api/auth/login').send({ username: 'DUP_USER', password: 'uzun-sinaq-sifresi' }).expect(200);
    await http.get('/api/auth/me').set(auth(ok.body.accessToken)).expect(200);
    await http.get('/api/auth/me').set(auth('garbage')).expect(401);
  });

  it('validates offers and requires login', async () => {
    const t = await signup('validator');
    await http.post('/api/offers').send(offer()).expect(401);
    const bad = [
      { photo: 'data:image/png;base64,AAAA' },
      { photo: 'data:image/svg+xml;base64,PHN2Zz4=' },
      { category: 'yoxdur' },
      { price: 1.234 },
      { price: -1 },
      { kind: 'Başqa' },
      { unit: 'ton' },
      { lat: 41 },
      { lat: 91, lon: 29 },
      { name: '   ' },
    ];
    for (const b of bad) {
      const res = await http.post('/api/offers').set(auth(t)).send(offer(b));
      expect([400]).toContain(res.status);
    }
  });

  it('runs the full moderation flow: pending → approved, owner-only visibility, photos', async () => {
    const seller = await signup('seller_one');
    const mod = await signup('moder_one');
    const created = await http.post('/api/offers').set(auth(seller)).send(offer({ lat: 41.04, lon: 29.0 })).expect(201);
    expect(created.body).toMatchObject({ state: 'pending', mine: true, lat: 41.04 });
    const id = created.body.id;

    // Gözləyən elan qonağa və başqasına görünmür
    await http.get(`/api/offers/${id}`).expect(404);
    await http.get(`/api/offers/${id}`).set(auth(mod)).expect(404);
    await http.get(`/api/offers/${id}/photo`).expect(404);
    const mine = await http.get('/api/offers/mine').set(auth(seller)).expect(200);
    expect(mine.body).toHaveLength(1);
    // İmzalı şəkil linki sahib üçün işləyir
    await http.get(mine.body[0].photoUrl).expect(200).expect('Content-Type', 'image/png');

    // Moderator olmayan növbəyə baxa bilmir
    await http.get('/api/moderation/queue').set(auth(mod)).expect(403);
    await setRole('moder_one', 'moderator');
    const q = await http.get('/api/moderation/queue').set(auth(mod)).expect(200);
    expect(q.body.map((o: { id: string }) => o.id)).toContain(id);

    await http.post(`/api/moderation/offers/${id}/decision`).set(auth(mod)).send({ decision: 'approved' }).expect(200);
    await http.post(`/api/moderation/offers/${id}/decision`).set(auth(mod)).send({ decision: 'approved' }).expect(409);

    const pub = await http.get(`/api/offers/${id}`).expect(200);
    expect(pub.body).toMatchObject({ state: 'approved', mine: false });
    await http.get(`/api/offers/${id}/photo`).expect(200).expect('Cache-Control', /public/);
    const hist = await http.get('/api/moderation/history').set(auth(mod)).expect(200);
    expect(hist.body[0]).toMatchObject({ offerId: id, decision: 'approved', reviewer: 'moder_one' });
  });

  it('requires a rejection reason, blocks self-review, and revocation takes effect immediately', async () => {
    const mod = await signup('moder_two');
    await setRole('moder_two', 'moderator');
    const own = await http.post('/api/offers').set(auth(mod)).send(offer()).expect(201);
    const q = await http.get('/api/moderation/queue').set(auth(mod)).expect(200);
    expect(q.body.map((o: { id: string }) => o.id)).not.toContain(own.body.id);
    await http.post(`/api/moderation/offers/${own.body.id}/decision`).set(auth(mod)).send({ decision: 'approved' }).expect(409);

    const seller = await signup('seller_two');
    const x = await http.post('/api/offers').set(auth(seller)).send(offer()).expect(201);
    await http.post(`/api/moderation/offers/${x.body.id}/decision`).set(auth(mod)).send({ decision: 'rejected' }).expect(400);
    await http.post(`/api/moderation/offers/${x.body.id}/decision`).set(auth(mod)).send({ decision: 'rejected', reason: '  ' }).expect(400);
    await http.post(`/api/moderation/offers/${x.body.id}/decision`).set(auth(mod))
      .send({ decision: 'rejected', reason: 'Şəkil xidmətə uyğun deyil' }).expect(200);
    const mine = await http.get('/api/offers/mine').set(auth(seller)).expect(200);
    expect(mine.body[0].state).toBe('rejected');
    await http.get(`/api/offers/${x.body.id}`).expect(404);

    await setRole('moder_two', 'user');
    await http.get('/api/moderation/queue').set(auth(mod)).expect(403);
  });

  it('handles reports privately: no self-report, no duplicates, hide removes from public', async () => {
    const seller = await signup('seller_three');
    const buyer = await signup('buyer_three');
    const mod = await signup('moder_three');
    await setRole('moder_three', 'moderator');
    const x = await http.post('/api/offers').set(auth(seller)).send(offer({ service: 'Qutab' })).expect(201);
    const id = x.body.id;

    await http.post(`/api/offers/${id}/reports`).set(auth(buyer)).send({ category: 'Digər' }).expect(404); // hələ pending
    await http.post(`/api/moderation/offers/${id}/decision`).set(auth(mod)).send({ decision: 'approved' }).expect(200);

    await http.post(`/api/offers/${id}/reports`).send({ category: 'Digər' }).expect(401);
    await http.post(`/api/offers/${id}/reports`).set(auth(seller)).send({ category: 'Digər' }).expect(404);
    await http.post(`/api/offers/${id}/reports`).set(auth(buyer)).send({ category: 'Səhv' }).expect(400);
    await http.post(`/api/offers/${id}/reports`).set(auth(buyer)).send({ category: 'Yanlış məlumat', detail: 'Qiymət köhnədir' }).expect(201);
    await http.post(`/api/offers/${id}/reports`).set(auth(buyer)).send({ category: 'Digər' }).expect(409);

    await http.get('/api/moderation/reports').set(auth(buyer)).expect(403);
    const reports = await http.get('/api/moderation/reports').set(auth(mod)).expect(200);
    const open = reports.body.find((r: { offerId: string }) => r.offerId === id);
    expect(open).toMatchObject({ status: 'open', category: 'Yanlış məlumat' });
    expect(JSON.stringify(open)).not.toContain('buyer_three'); // şikayətçi gizlidir

    await http.post(`/api/moderation/reports/${open.id}/decision`).set(auth(mod)).send({ decision: 'hide' }).expect(200);
    await http.post(`/api/moderation/reports/${open.id}/decision`).set(auth(mod)).send({ decision: 'dismiss' }).expect(409);
    await http.get(`/api/offers/${id}`).expect(404);
    const list = await http.get('/api/offers').query({ q: 'qutab' }).expect(200);
    expect(list.body.items.map((o: { id: string }) => o.id)).not.toContain(id);
    const mine = await http.get('/api/offers/mine').set(auth(seller)).expect(200);
    expect(mine.body[0].state).toBe('hidden');
  });

  it('compares prices for the same service and unit, and deleting withdraws open reports', async () => {
    const mod = await signup('moder_four');
    await setRole('moder_four', 'moderator');
    const a = await signup('seller_a');
    const b = await signup('seller_b');
    const buyer = await signup('buyer_four');
    const x = await http.post('/api/offers').set(auth(a)).send(offer({ service: 'Lahmacun', price: 60 })).expect(201);
    const y = await http.post('/api/offers').set(auth(b)).send(offer({ service: 'LAHMACUN ', price: 45.5 })).expect(201);
    const z = await http.post('/api/offers').set(auth(b)).send(offer({ service: 'Lahmacun', price: 10, unit: 'ədəd' })).expect(201);
    for (const id of [x.body.id, y.body.id, z.body.id]) {
      await http.post(`/api/moderation/offers/${id}/decision`).set(auth(mod)).send({ decision: 'approved' }).expect(200);
    }
    const cmp = await http.get(`/api/offers/${x.body.id}/compare`).expect(200);
    expect(cmp.body.items.map((o: { price: number }) => o.price)).toEqual([45.5, 60]);

    const demo = (await http.get('/api/offers').query({ q: 'toyuq doner' })).body.items.find((o: { isDemo: boolean }) => o.isDemo);
    const demoCmp = await http.get(`/api/offers/${demo.id}/compare`).expect(200);
    const demoPrices = demoCmp.body.items.map((o: { price: number }) => o.price);
    expect(demoPrices).toHaveLength(2);
    assert.ok(demoPrices[0] <= demoPrices[1]);

    await http.post(`/api/offers/${x.body.id}/reports`).set(auth(buyer)).send({ category: 'Digər' }).expect(201);
    await http.delete(`/api/offers/${x.body.id}`).set(auth(b)).expect(404);
    await http.delete(`/api/offers/${x.body.id}`).set(auth(a)).expect(204);
    const reports = await http.get('/api/moderation/reports').set(auth(mod)).expect(200);
    expect(reports.body.find((r: { offerId: string }) => r.offerId === x.body.id)).toMatchObject({ status: 'withdrawn', offerName: 'Silinmiş elan' });
    await http.get('/api/offers/not-a-uuid').expect(404);
  });

  it('exposes the Istanbul catalog and filters by sub-group', async () => {
    const meta = await http.get('/api/meta').expect(200);
    const food = meta.body.catalog.find((c: { slug: string }) => c.slug === 'yemek');
    const doner = food.groups.find((g: { slug: string }) => g.slug === 'doner');
    expect(doner.items.map((i: { name: string }) => i.name)).toContain('İskender kabab (ət dönərdən)');
    expect(meta.body.units).toContain('gecə');
    expect(meta.body.auth).toEqual({ googleClientId: 'web-client.apps.googleusercontent.com', apple: false });
    expect(meta.body.categories.map((c: { slug: string }) => c.slug)).not.toContain('derzi');
    for (const slug of ['qalma', 'neqliyyat', 'tur', 'bilet', 'hamam', 'rabite', 'suvenir', 'geyim']) {
      expect(meta.body.categories.map((c: { slug: string }) => c.slug)).toContain(slug);
    }
    const list = await http.get('/api/offers').query({ category: 'yemek', sub: 'doner', limit: 500 }).expect(200);
    expect(list.body.total).toBeGreaterThan(20);
    assert.ok(list.body.items.every((o: { sub: string }) => o.sub === 'doner'));

    const t = await signup('sub_seller');
    await http.post('/api/offers').set(auth(t)).send(offer({ sub: 'hostel' })).expect(400);
    const ok = await http.post('/api/offers').set(auth(t)).send(offer({ sub: 'doner', service: 'İskender kabab', unit: 'porsiya' })).expect(201);
    expect(ok.body.sub).toBe('doner');
    await http.post('/api/offers').set(auth(t)).send(offer({ unit: 'gecə', category: 'qalma', sub: 'hostel' })).expect(201);
  });

  it('signs in with a Google ID token: verifies signature and audience, creates the account once', async () => {
    const { publicKey, privateKey } = await generateKeyPair('RS256');
    const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256' };
    const { SocialTokenVerifier } = await import('../dist/modules/auth/social.js');
    app.get(SocialTokenVerifier).setKeySet('google', createLocalJWKSet({ keys: [jwk] }));
    const token = (claims: Record<string, unknown>, aud = 'android-client.apps.googleusercontent.com') =>
      new SignJWT({ email: 'Ali.Veli@example.com', email_verified: true, name: 'Əli Vəli', ...claims })
        .setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer('https://accounts.google.com')
        .setAudience(aud).setSubject('google-123').setIssuedAt().setExpirationTime('5m').sign(privateKey);

    const first = await http.post('/api/auth/google').send({ idToken: await token({}) }).expect(200);
    expect(first.body.created).toBe(true);
    assert.match(first.body.user.username, /^ali_veli_\d{4}$/);
    const again = await http.post('/api/auth/google').send({ idToken: await token({}) }).expect(200);
    expect(again.body.created).toBe(false);
    expect(again.body.user.id).toBe(first.body.user.id);
    const me = await http.get('/api/auth/me').set(auth(again.body.accessToken)).expect(200);
    expect(me.body.username).toBe(first.body.user.username);

    await http.post('/api/auth/google').send({ idToken: await token({}, 'someone-else') }).expect(401);
    const other = await generateKeyPair('RS256');
    const forged = await new SignJWT({}).setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer('https://accounts.google.com')
      .setAudience('web-client.apps.googleusercontent.com').setSubject('x').setExpirationTime('5m').sign(other.privateKey);
    await http.post('/api/auth/google').send({ idToken: forged }).expect(401);
    await http.post('/api/auth/apple').send({ idToken: await token({}) }).expect(503);
    // Sosial hesabın şifrəsi yoxdur: şifrə ilə daxil olmaq alınmır.
    await http.post('/api/auth/login').send({ username: first.body.user.username, password: 'uzun-sinaq-sifresi' }).expect(401);
  });
});
