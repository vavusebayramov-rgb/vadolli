import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Yeganə məcburi dəyişən DATABASE_URL-dir. Qalanları təhlükəsiz standart dəyərlərlə işləyir.
 * .env faylı backend/ qovluğunda axtarılır; real mühitdə dəyişənlər birbaşa verilə bilər.
 */
let loaded = false;
export function loadEnv(): void {
  if (loaded) return;
  loaded = true;
  const file = resolve(__dirname, '..', '..', '.env');
  if (existsSync(file)) process.loadEnvFile(file);
}

export interface AppConfig {
  databaseUrl: string;
  databaseSsl: boolean;
  port: number;
  jwtSecret?: string;
  corsOrigins: string[] | '*';
  webDist: string;
  isProduction: boolean;
  /** Google OAuth client ID-ləri (vergüllə). Birincisi 'Web' client-dir: mobil tətbiq onu serverClientId kimi istifadə edir. */
  googleClientIds: string[];
  /** Apple: bundle ID (iOS) və Services ID (veb), vergüllə. */
  appleClientIds: string[];
}

function sslFor(url: string): boolean {
  const flag = (process.env.DATABASE_SSL ?? 'auto').toLowerCase();
  if (flag === 'true') return true;
  if (flag === 'false') return false;
  try {
    const parsed = new URL(url);
    if (parsed.searchParams.get('sslmode') === 'disable') return false;
    return !['localhost', '127.0.0.1', '::1', 'postgres', 'db'].includes(parsed.hostname);
  } catch {
    return true;
  }
}

const list = (v: string | undefined) => (v ?? '').split(',').map((s) => s.trim()).filter(Boolean);

/** Veb build-in yolu (DATABASE_URL tələb etmir). */
export function webDistPath(): string {
  loadEnv();
  return process.env.WEB_DIST?.trim() || resolve(__dirname, '..', '..', '..', 'web', 'dist');
}

export function readConfig(): AppConfig {
  loadEnv();
  const databaseUrl = (process.env.DATABASE_URL ?? '').trim();
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL boşdur. backend/.env faylına Supabase bağlantı linkini yapışdır (README.md → Supabase).',
    );
  }
  if (databaseUrl.includes('[YOUR-PASSWORD]')) {
    throw new Error('DATABASE_URL içində [YOUR-PASSWORD] hissəsini öz Supabase baza şifrənlə əvəz et.');
  }
  const origins = (process.env.CORS_ORIGINS ?? '*').trim();
  return {
    databaseUrl,
    databaseSsl: sslFor(databaseUrl),
    port: Number(process.env.PORT) || 3000,
    jwtSecret: process.env.JWT_SECRET?.trim() || undefined,
    corsOrigins: origins === '*' || !origins ? '*' : origins.split(',').map((o) => o.trim()).filter(Boolean),
    webDist: webDistPath(),
    isProduction: process.env.NODE_ENV === 'production',
    googleClientIds: list(process.env.GOOGLE_CLIENT_IDS),
    appleClientIds: list(process.env.APPLE_CLIENT_IDS),
  };
}
