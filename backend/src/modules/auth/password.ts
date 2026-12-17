import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';

const N = 16384, R = 8, P = 1, KEYLEN = 32;

function scrypt(secret: string, salt: Buffer, n = N, r = R, p = P): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scryptCb(secret, salt, KEYLEN, { N: n, r, p, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? reject(e) : resolve(k))),
  );
}

/** Format: scrypt$N$r$p$saltHex$hashHex — parametrlər gələcəkdə dəyişsə köhnə hash-lər işləməyə davam edir. */
export async function hashPassword(secret: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(secret, salt);
  return ['scrypt', N, R, P, salt.toString('hex'), key.toString('hex')].join('$');
}

const DUMMY = 'scrypt$16384$8$1$' + '0'.repeat(32) + '$' + '0'.repeat(64);

/** Hesab olmadıqda da eyni müddətdə işləyir (istifadəçi adlarının sınaqla tapılmasının qarşısını alır). */
export async function verifyPassword(secret: string, stored: string | null | undefined): Promise<boolean> {
  const [algo, n, r, p, saltHex, hashHex] = (stored || DUMMY).split('$');
  if (algo !== 'scrypt') return false;
  const key = await scrypt(secret, Buffer.from(saltHex, 'hex'), Number(n), Number(r), Number(p));
  const expected = Buffer.from(hashHex, 'hex');
  return !!stored && expected.length === key.length && timingSafeEqual(expected, key);
}
