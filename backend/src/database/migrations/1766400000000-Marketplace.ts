import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Bazar funksiyaları:
 *  - elanda satıcı əlaqəsi (telefon, WhatsApp, sayt) və reytinq cəmi;
 *  - ratings: ulduz + rəy (bir istifadəçi = bir elana bir rəy);
 *  - requests: rezervasiya / sifariş sorğusu (ödəniş yerində);
 *  - notifications: tətbiqdaxili bildirişlər;
 *  - xəritə pəncərəsi (bbox) üzrə axtarış üçün indeks.
 */
export class Marketplace1766400000000 implements MigrationInterface {
  name = 'Marketplace1766400000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE offers
      ADD COLUMN phone text NOT NULL DEFAULT '' CHECK (phone ~ '^[+0-9 ()-]{0,24}$'),
      ADD COLUMN whatsapp text NOT NULL DEFAULT '' CHECK (whatsapp ~ '^[+0-9 ()-]{0,24}$'),
      ADD COLUMN website text NOT NULL DEFAULT '' CHECK (website = '' OR website ~ '^https://[^ ]{3,200}$'),
      ADD COLUMN rating_sum int NOT NULL DEFAULT 0,
      ADD COLUMN rating_count int NOT NULL DEFAULT 0`);
    await q.query(`CREATE INDEX offers_geo_idx ON offers(lat, lon) WHERE lat IS NOT NULL`);

    await q.query(`
      CREATE TABLE ratings(
        id bigserial PRIMARY KEY,
        offer_id uuid NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        stars int NOT NULL CHECK (stars BETWEEN 1 AND 5),
        text text NOT NULL DEFAULT '' CHECK (length(text) <= 500),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        UNIQUE (offer_id, user_id)
      )`);
    await q.query(`CREATE INDEX ratings_offer_idx ON ratings(offer_id, updated_at DESC)`);

    await q.query(`
      CREATE TABLE requests(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        offer_id uuid NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
        customer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        seller_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        date date,
        time text NOT NULL DEFAULT '' CHECK (time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR time = ''),
        quantity int NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 100),
        note text NOT NULL DEFAULT '' CHECK (length(note) <= 500),
        contact text NOT NULL DEFAULT '' CHECK (length(contact) <= 100),
        status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','accepted','declined','cancelled')),
        seller_note text NOT NULL DEFAULT '' CHECK (length(seller_note) <= 250),
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`CREATE INDEX requests_customer_idx ON requests(customer_id, created_at DESC)`);
    await q.query(`CREATE INDEX requests_seller_idx ON requests(seller_id, created_at DESC)`);

    await q.query(`
      CREATE TABLE notifications(
        id bigserial PRIMARY KEY,
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type text NOT NULL,
        data jsonb NOT NULL DEFAULT '{}',
        created_at timestamptz NOT NULL DEFAULT now(),
        read_at timestamptz
      )`);
    await q.query(`CREATE INDEX notifications_user_idx ON notifications(user_id, created_at DESC)`);

    for (const t of ['ratings', 'requests', 'notifications']) {
      await q.query(`ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY`);
    }
  }

  async down(q: QueryRunner): Promise<void> {
    for (const t of ['notifications', 'requests', 'ratings']) await q.query(`DROP TABLE IF EXISTS ${t}`);
    await q.query(`DROP INDEX IF EXISTS offers_geo_idx`);
    await q.query(`ALTER TABLE offers DROP COLUMN phone, DROP COLUMN whatsapp, DROP COLUMN website,
      DROP COLUMN rating_sum, DROP COLUMN rating_count`);
  }
}
