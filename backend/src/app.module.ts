import { DynamicModule, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { existsSync } from 'node:fs';
import { webDistPath } from './config/env';
import { dataSourceOptions } from './database/data-source';
import { AdminModule } from './modules/admin/admin.module';
import { AssistantModule } from './modules/assistant/assistant.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { MetaModule } from './modules/meta/meta.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { RatingsModule } from './modules/ratings/ratings.module';
import { RequestsModule } from './modules/requests/requests.module';
import { ModerationModule } from './modules/moderation/moderation.module';
import { OffersModule } from './modules/offers/offers.module';
import { SettingsModule } from './modules/settings/settings.module';
import { UsersModule } from './modules/users/users.module';

/** Veb tətbiqin build-i (web/dist) varsa, eyni serverdən verilir: bir deploy kifayətdir. */
function webApp(): DynamicModule[] {
  const webDist = webDistPath();
  if (!existsSync(webDist)) return [];
  return [ServeStaticModule.forRoot({ rootPath: webDist, exclude: ['/api/{*path}'] })];
}

/**
 * Yeni funksionallıq = yeni modul (modules/<ad>/) + bu siyahıya əlavə.
 * Məs.: FavoritesModule, PaymentsModule.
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
    NotificationsModule,
    RatingsModule,
    RequestsModule,
    AdminModule,
    AssistantModule,
    HealthModule,
    ...webApp(),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
