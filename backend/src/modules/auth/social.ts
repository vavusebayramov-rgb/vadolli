import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { readConfig } from '../../config/env';

export type SocialProvider = 'google' | 'apple';

export interface SocialIdentity {
  provider: SocialProvider;
  sub: string;
  email: string | null;
  name: string | null;
}

const PROVIDERS: Record<SocialProvider, { jwks: string; issuer: string[] }> = {
  google: { jwks: 'https://www.googleapis.com/oauth2/v3/certs', issuer: ['https://accounts.google.com', 'accounts.google.com'] },
  apple: { jwks: 'https://appleid.apple.com/auth/keys', issuer: ['https://appleid.apple.com'] },
};

/**
 * Google / Apple ID token-ini (OpenID Connect JWT) yoxlayır: imza (provayderin açıq açarları), issuer,
 * audience (bizim client ID-lər) və müddət. Şifrə və ya provayder token-i saxlanmır.
 */
@Injectable()
export class SocialTokenVerifier {
  private readonly keys = new Map<SocialProvider, JWTVerifyGetKey>();

  /** Testlər üçün: provayderin açar dəstini əvəz et. */
  setKeySet(provider: SocialProvider, keys: JWTVerifyGetKey) {
    this.keys.set(provider, keys);
  }

  audiences(provider: SocialProvider): string[] {
    const c = readConfig();
    return provider === 'google' ? c.googleClientIds : c.appleClientIds;
  }

  async verify(provider: SocialProvider, idToken: string): Promise<SocialIdentity> {
    const audience = this.audiences(provider);
    if (!audience.length) {
      throw new ServiceUnavailableException(provider === 'google'
        ? 'Google ilə giriş hələ qoşulmayıb (serverdə GOOGLE_CLIENT_IDS yoxdur).'
        : 'Apple ilə giriş hələ qoşulmayıb (serverdə APPLE_CLIENT_IDS yoxdur).');
    }
    let keys = this.keys.get(provider);
    if (!keys) {
      keys = createRemoteJWKSet(new URL(PROVIDERS[provider].jwks));
      this.keys.set(provider, keys);
    }
    try {
      const { payload } = await jwtVerify(idToken, keys, {
        issuer: PROVIDERS[provider].issuer, audience, algorithms: ['RS256'], clockTolerance: 30,
      });
      if (!payload.sub) throw new Error('sub yoxdur');
      const verified = payload.email_verified === true || payload.email_verified === 'true';
      return {
        provider,
        sub: payload.sub,
        email: typeof payload.email === 'string' && verified ? payload.email.toLowerCase() : null,
        name: typeof payload.name === 'string' ? payload.name.slice(0, 80) : null,
      };
    } catch {
      throw new UnauthorizedException('Giriş təsdiqlənmədi. Yenidən cəhd et.');
    }
  }
}

/** E-poçtdan və ya addan oxunaqlı, unikal olmağa yaxın hesab adı: "ali_veli_4821". */
export function usernameFrom(identity: Pick<SocialIdentity, 'email' | 'name'>, suffix: number): string {
  const base = (identity.email?.split('@')[0] ?? identity.name ?? 'istifadeci')
    .toLowerCase()
    .normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/ə/g, 'e').replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
    .slice(0, 18) || 'istifadeci';
  return `${base.length < 3 ? `${base}_u` : base}_${suffix}`.slice(0, 24);
}
