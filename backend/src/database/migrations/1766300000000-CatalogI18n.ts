import { MigrationInterface, QueryRunner } from 'typeorm';
import { seedCatalog } from '../../catalog/seed';

/** Kataloq v2: en/tr/ru tərcümələri axtarış mətninə düşür, TEST obyektləri türkcə vitrin adları alır. */
export class CatalogI18n1766300000000 implements MigrationInterface {
  name = 'CatalogI18n1766300000000';

  async up(q: QueryRunner): Promise<void> {
    await seedCatalog(q);
  }

  async down(): Promise<void> {
    // Nümunə məlumatı geri qaytarılmır (yalnız is_demo sətirləri dəyişir).
  }
}
