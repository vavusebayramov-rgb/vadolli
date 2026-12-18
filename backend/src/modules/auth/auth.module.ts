import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { SettingsService } from '../settings/settings.service';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { SocialTokenVerifier } from './social';
import { readConfig } from '../../config/env';

@Module({
  imports: [
    UsersModule,
    JwtModule.registerAsync({
      global: true,
      inject: [SettingsService],
      useFactory: async (settings: SettingsService) => ({
        secret: await settings.jwtSecret(readConfig().jwtSecret),
        signOptions: { issuer: 'vadolli' },
        verifyOptions: { issuer: 'vadolli' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, SocialTokenVerifier, { provide: APP_GUARD, useClass: AuthGuard }],
})
export class AuthModule {}
