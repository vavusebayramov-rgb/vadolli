import { Controller, Get, Header } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CURRENCY, KINDS, REPORT_CATEGORIES, UNITS } from '../../common/constants';
import { CATALOG } from '../../catalog/catalog';
import { readConfig } from '../../config/env';
import { Category } from '../offers/category.entity';

/** Müştərilərin formaları və filtrləri üçün lüğətlər — bir mənbədən. */
@ApiTags('meta')
@Controller('meta')
export class MetaController {
  constructor(@InjectRepository(Category) private readonly categories: Repository<Category>) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=300')
  async meta() {
    const categories = await this.categories.find({ where: { active: true }, order: { sortOrder: 'ASC' } });
    const config = readConfig();
    return {
      city: 'İstanbul',
      currency: CURRENCY,
      categories: categories.map(({ slug, name, icon }) => ({
        slug, name, icon, i18n: CATALOG.categories.find((c) => c.slug === slug)?.i18n ?? null,
      })),
      languages: CATALOG.languages,
      kinds: KINDS,
      units: UNITS.filter(Boolean),
      reportCategories: REPORT_CATEGORIES,
      limits: { photoBytes: 1_048_576, passwordMin: 12 },
      /** Kateqoriya → qrup → növ (təxmini qiymət aralığı ilə). Formada seçim və kəşfdə alt filtrlər üçün. */
      catalog: CATALOG.categories.map(({ slug, groups }) => ({ slug, groups })),
      catalogNote: CATALOG.note,
      areas: CATALOG.areas,
      /** Sosial giriş: açıq (public) client ID-lər. Boşdursa düymə göstərilmir. */
      auth: {
        googleClientId: config.googleClientIds[0] ?? null,
        apple: config.appleClientIds.length > 0,
      },
    };
  }
}
