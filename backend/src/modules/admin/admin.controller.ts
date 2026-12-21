import { Body, Controller, Get, Header, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../common/current-user.decorator';
import { Roles } from '../auth/auth.decorators';
import { SetRoleDto } from './admin.dto';
import { AdminService } from './admin.service';

const UserId = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException('İstifadəçi tapılmadı.') });

@ApiTags('admin')
@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('users')
  @Header('Cache-Control', 'no-store')
  users(@Query('q') q?: string) {
    return this.admin.users(typeof q === 'string' ? q.slice(0, 40) : '');
  }

  @HttpCode(200)
  @Post('users/:id/role')
  setRole(@Param('id', UserId) id: string, @Body() body: SetRoleDto, @CurrentUser() user: AuthUser) {
    return this.admin.setRole(id, body.role, user);
  }

  @Get('stats')
  @Header('Cache-Control', 'no-store')
  stats() {
    return this.admin.stats();
  }
}
