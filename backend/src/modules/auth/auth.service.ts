import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { User } from '../users/user.entity';
import { hashPassword, verifyPassword } from './password';
import { randomInt } from 'node:crypto';
import { SocialProvider, SocialTokenVerifier, usernameFrom } from './social';

export interface SessionDto {
  accessToken: string;
  expiresIn: number;
  user: PublicUser;
}
export interface PublicUser {
  id: string;
  username: string;
  role: User['role'];
  moderator: boolean;
}

export const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

export const toPublicUser = (u: Pick<User, 'id' | 'username' | 'role'>): PublicUser => ({
  id: u.id,
  username: u.username,
  role: u.role,
  moderator: u.role === 'moderator' || u.role === 'admin',
});

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly social: SocialTokenVerifier,
  ) {}

  /** Google / Apple: ID token yoxlanır; hesab yoxdursa yaradılır. Mövcud şifrəli hesaba e-poçtla avtomatik bağlanmır. */
  async socialLogin(provider: SocialProvider, idToken: string): Promise<SessionDto & { created: boolean }> {
    const identity = await this.social.verify(provider, idToken);
    const existing = await this.users.findBySocial(provider, identity.sub);
    if (existing) return { ...(await this.session(existing)), created: false };
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const user = await this.users.createSocial(
          provider, identity.sub, usernameFrom(identity, randomInt(1000, 10000)), identity.email, identity.name);
        return { ...(await this.session(user)), created: true };
      } catch (e) {
        if ((e as { code?: string }).code !== '23505') throw e;
        const raced = await this.users.findBySocial(provider, identity.sub);
        if (raced) return { ...(await this.session(raced)), created: false };
      }
    }
    throw new ConflictException('Hesab yaradıla bilmədi. Yenidən cəhd et.');
  }

  async register(username: string, password: string): Promise<SessionDto> {
    const name = username.toLowerCase();
    if (await this.users.findByUsername(name)) throw new ConflictException('Bu hesab adı artıq istifadə olunur.');
    try {
      const user = await this.users.create(name, await hashPassword(password));
      return this.session(user);
    } catch (e) {
      if ((e as { code?: string }).code === '23505') throw new ConflictException('Bu hesab adı artıq istifadə olunur.');
      throw e;
    }
  }

  async login(username: string, password: string): Promise<SessionDto> {
    const user = await this.users.findByUsername(username.toLowerCase(), true);
    const ok = await verifyPassword(password, user?.passwordHash);
    if (!user || !ok) throw new UnauthorizedException('Hesab adı və ya şifrə yanlışdır.');
    return this.session(user);
  }

  private async session(user: User): Promise<SessionDto> {
    const accessToken = await this.jwt.signAsync({ sub: user.id }, { expiresIn: TOKEN_TTL_SECONDS });
    return { accessToken, expiresIn: TOKEN_TTL_SECONDS, user: toPublicUser(user) };
  }
}
