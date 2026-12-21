import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { AUTH_KEY, ROLES_KEY } from './auth.decorators';
import type { Role } from '../../common/constants';

/**
 * Qlobal guard: Bearer token varsa istifadəçini müəyyən edir (qonaqlar üçün də işləyir),
 * @Authenticated / @Roles olan marşrutlarda isə girişi məcburi edir.
 * Rol hər sorğuda bazadan oxunur: moderator icazəsinin geri alınması dərhal qüvvəyə minir.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const header: string = req.headers.authorization ?? '';
    if (header.startsWith('Bearer ')) {
      try {
        const payload = await this.jwt.verifyAsync<{ sub: string }>(header.slice(7));
        const user = await this.users.findById(payload.sub);
        if (user) req.user = { id: user.id, username: user.username, role: user.role };
      } catch {
        /* etibarsız və ya vaxtı keçmiş token: qonaq kimi davam et */
      }
    }
    const targets = [ctx.getHandler(), ctx.getClass()];
    const authMessage = this.reflector.getAllAndOverride<string | undefined>(AUTH_KEY, targets);
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, targets);
    if ((authMessage || roles) && !req.user) throw new UnauthorizedException(authMessage ?? 'Əvvəl hesabına daxil ol.');
    if (roles?.length && req.user.role !== 'admin' && !roles.includes(req.user.role)) {
      throw new ForbiddenException(roles.includes('moderator') ? 'Bu bölmə yalnız moderatorlar üçündür.' : 'Bu bölmə yalnız adminlər üçündür.');
    }
    return true;
  }
}
