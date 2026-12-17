import { Controller, Get, Header } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CURRENCY, KINDS, REPORT_CATEGORIES, UNITS } from '../../common/constants';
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
    return {
      city: 'İstanbul',
      currency: CURRENCY,
      categories: categories.map(({ slug, name, icon }) => ({ slug, name, icon })),
      kinds: KINDS,
      units: UNITS.filter(Boolean),
      reportCategories: REPORT_CATEGORIES,
      limits: { photoBytes: 1_048_576, passwordMin: 12 },
    };
  }
}
