import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import type { Role } from '../../common/constants';

export const AUTH_KEY = 'vadolli:auth';
export const ROLES_KEY = 'vadolli:roles';

/** Daxil olmuş istifadəçi tələb olunur. Mesaj 401 cavabında göstərilir. */
export const Authenticated = (message = 'Əvvəl hesabına daxil ol.') =>
  applyDecorators(SetMetadata(AUTH_KEY, message), ApiBearerAuth());

/** Göstərilən rollardan biri tələb olunur (admin hər zaman keçir). */
export const Roles = (...roles: Role[]) =>
  applyDecorators(Authenticated(), SetMetadata(ROLES_KEY, roles));
