import { DynamicModule, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { existsSync } from 'node:fs';
import { readConfig } from './config/env';
import { dataSourceOptions } from './database/data-source';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { MetaModule } from './modules/meta/meta.module';
import { ModerationModule } from './modules/moderation/moderation.module';
import { OffersModule } from './modules/offers/offers.module';
import { SettingsModule } from './modules/settings/settings.module';
import { UsersModule } from './modules/users/users.module';

/** Veb tətbiqin build-i (web/dist) varsa, eyni serverdən verilir: bir deploy kifayətdir. */
function webApp(): DynamicModule[] {
  const { webDist } = readConfig();
  if (!existsSync(webDist)) return [];
  return [ServeStaticModule.forRoot({ rootPath: webDist, exclude: ['/api/{*path}'] })];
}

/**
 * Yeni funksionallıq = yeni modul (modules/<ad>/) + bu siyahıya əlavə.
 * Məs.: FavoritesModule, ReviewsModule (rəylər), NotificationsModule, PaymentsModule.
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({ useFactory: dataSourceOptions }),
    ThrottlerModule.forRoot({ throttlers: [{ ttl: 60_000, limit: 300 }], skipIf: () => process.env.NODE_ENV === 'test' }),
    SettingsModule,
    UsersModule,
    AuthModule,
    MetaModule,
    OffersModule,
    ModerationModule,
    HealthModule,
    ...webApp(),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
