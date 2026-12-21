import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import { readConfig } from '../config/env';
import { User } from '../modules/users/user.entity';
import { AppSetting } from '../modules/settings/app-setting.entity';
import { Category } from '../modules/offers/category.entity';
import { Offer } from '../modules/offers/offer.entity';
import { OfferPhoto } from '../modules/offers/offer-photo.entity';
import { Review } from '../modules/moderation/review.entity';
import { Report } from '../modules/reports/report.entity';
import { Init1765900000000 } from './migrations/1765900000000-Init';
import { CatalogMapSocial1766000000000 } from './migrations/1766000000000-CatalogMapSocial';
import { CatalogI18n1766300000000 } from './migrations/1766300000000-CatalogI18n';
import { Marketplace1766400000000 } from './migrations/1766400000000-Marketplace';

export const ENTITIES = [User, AppSetting, Category, Offer, OfferPhoto, Review, Report];
/** Yeni migrasiya: migrations/ qovluğuna əlavə et və bu siyahıya yaz. */
export const MIGRATIONS = [Init1765900000000, CatalogMapSocial1766000000000, CatalogI18n1766300000000, Marketplace1766400000000];

export function dataSourceOptions(): DataSourceOptions {
  const config = readConfig();
  return {
    type: 'postgres',
    url: config.databaseUrl,
    ssl: config.databaseSsl ? { rejectUnauthorized: false } : false,
    entities: ENTITIES,
    migrations: MIGRATIONS,
    migrationsTableName: 'vadolli_migrations',
    migrationsRun: true,
    synchronize: false,
    installExtensions: false, // gen_random_uuid() PostgreSQL 13+ nüvəsindədir; Supabase-də extension icazəsi lazım deyil
    extra: { max: Number(process.env.DATABASE_POOL_MAX) || 10, connectionTimeoutMillis: 15000 },
  };
}

export function createDataSource(): DataSource {
  return new DataSource(dataSourceOptions());
}
