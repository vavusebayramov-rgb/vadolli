import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService, toPublicUser } from './auth.service';
import { CredentialsDto } from './auth.dto';
import { Authenticated } from './auth.decorators';
import { AuthUser, CurrentUser } from '../../common/current-user.decorator';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  register(@Body() body: CredentialsDto) {
    return this.auth.register(body.username, body.password);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post('login')
  login(@Body() body: CredentialsDto) {
    return this.auth.login(body.username, body.password);
  }

  @Authenticated()
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return toPublicUser(user);
  }
}
