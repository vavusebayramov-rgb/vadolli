import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService, toPublicUser } from './auth.service';
import { CredentialsDto, SocialLoginDto } from './auth.dto';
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

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(200)
  @Post('google')
  google(@Body() body: SocialLoginDto) {
    return this.auth.socialLogin('google', body.idToken);
  }

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(200)
  @Post('apple')
  apple(@Body() body: SocialLoginDto) {
    return this.auth.socialLogin('apple', body.idToken);
  }

  @Authenticated()
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return toPublicUser(user);
  }
}
