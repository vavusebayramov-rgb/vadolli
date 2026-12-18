import { MigrationInterface, QueryRunner } from 'typeorm';
import { seedCatalog } from '../../catalog/seed';

/**
 * 1) Yeni qiymət vahidləri (gecə, gün, ay, saat, nəfər, bilet, paket, km).
 * 2) Elanlarda alt qrup (sub): kateqoriya daxilində "Dönər", "Hostel" və s.
 * 3) Google / Apple ilə giriş: şifrəsiz hesablar, e-poçt və provayder identifikatorları.
 * 4) İstanbul turist kataloqu: kateqoriyalar və nümunə elanlar.
 */
export class CatalogMapSocial1766000000000 implements MigrationInterface {
  name = 'CatalogMapSocial1766000000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE offers DROP CONSTRAINT IF EXISTS offers_unit_check`);
    await q.query(`ALTER TABLE offers ADD CONSTRAINT offers_unit_check CHECK (unit IN
      ('','porsiya','ədəd','kq','litr','xidmət','gecə','gün','ay','saat','nəfər','bilet','paket','km'))`);
    await q.query(`ALTER TABLE offers ADD COLUMN sub text NOT NULL DEFAULT '' CHECK (sub ~ '^[a-z_]{0,40}$')`);
    await q.query(`CREATE INDEX offers_category_sub_idx ON offers(category, sub)`);

    await q.query(`ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL`);
    await q.query(`ALTER TABLE users ADD COLUMN email text`);
    await q.query(`ALTER TABLE users ADD COLUMN google_sub text UNIQUE`);
    await q.query(`ALTER TABLE users ADD COLUMN apple_sub text UNIQUE`);
    await q.query(`ALTER TABLE users ADD CONSTRAINT users_has_login
      CHECK (password_hash IS NOT NULL OR google_sub IS NOT NULL OR apple_sub IS NOT NULL)`);

    await seedCatalog(q);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`DELETE FROM offers WHERE is_demo = true AND owner_id IS NULL`);
    await q.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_has_login`);
    await q.query(`DELETE FROM users WHERE password_hash IS NULL`);
    await q.query(`ALTER TABLE users DROP COLUMN apple_sub, DROP COLUMN google_sub, DROP COLUMN email`);
    await q.query(`ALTER TABLE users ALTER COLUMN password_hash SET NOT NULL`);
    await q.query(`ALTER TABLE offers DROP COLUMN sub`);
    await q.query(`UPDATE offers SET unit = '' WHERE unit NOT IN ('','porsiya','ədəd','kq','litr','xidmət')`);
    await q.query(`ALTER TABLE offers DROP CONSTRAINT IF EXISTS offers_unit_check`);
    await q.query(`ALTER TABLE offers ADD CONSTRAINT offers_unit_check CHECK (unit IN ('','porsiya','ədəd','kq','litr','xidmət'))`);
  }
}
