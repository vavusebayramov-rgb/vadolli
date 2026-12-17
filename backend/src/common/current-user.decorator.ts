import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Role } from './constants';

export interface AuthUser {
  id: string;
  username: string;
  role: Role;
}

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser | undefined => ctx.switchToHttp().getRequest().user,
);

export const isModerator = (u?: AuthUser) => !!u && (u.role === 'moderator' || u.role === 'admin');
