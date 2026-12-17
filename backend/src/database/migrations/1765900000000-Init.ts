import { MigrationInterface, QueryRunner } from 'typeorm';
import { searchText, serviceKey } from '../../common/search';

const DEMO: Array<[string, string, string, number, string, string, string, string, number, number]> = [
  // name, category, service, price, area, unit, hours, kind, lat, lon
  ['Beşiktaş dönərçisi', 'yemek', 'Toyuq dönər', 79, 'Beşiktaş', 'porsiya', '11:00–22:00', 'Sabit', 41.0431, 29.0068],
  ['Kadıköy dönərçisi', 'yemek', 'Toyuq dönər', 95, 'Kadıköy', 'porsiya', '12:00–23:00', 'Sabit', 40.9909, 29.0275],
  ['Məhəllə dərzisi', 'derzi', 'Şalvar qısaltma', 90, 'Beşiktaş', 'xidmət', '09:00–19:00', 'Sabit', 41.0447, 29.0021],
  ['Bərbər studiyası', 'berber', 'Saç kəsimi', 200, 'Şişli', 'xidmət', '10:00–20:00', 'Sabit', 41.0602, 28.9877],
  ['Səyyar qutabçı', 'yemek', 'Qutab', 45, 'Kadıköy', 'ədəd', '12:00–18:00', 'Səyyar', 40.9872, 29.0306],
  ['Avto mağaza', 'avtomobil', 'Təkər zənciri', 850, 'Fatih', 'ədəd', '10:00–19:00', 'Sabit', 41.0186, 28.9397],
  ['Məhəllə marketi', 'market', 'Su 1 litr', 15, 'Beyoğlu', 'ədəd', '08:00–22:00', 'Sabit', 41.0370, 28.9770],
  ['Aptek nümunəsi', 'aptek', 'Termometr', 120, 'Şişli', 'ədəd', '09:00–19:00', 'Sabit', 41.0565, 28.9921],
];

const CATEGORIES: Array<[string, string, string, number]> = [
  ['yemek', 'Yemək', 'restaurant', 10],
  ['berber', 'Bərbər', 'content_cut', 20],
  ['aptek', 'Aptek', 'local_pharmacy', 30],
  ['market', 'Market', 'shopping_basket', 40],
  ['derzi', 'Dərzi', 'checkroom', 50],
  ['avtomobil', 'Avtomobil', 'directions_car', 60],
];

/**
 * İlkin sxem. Supabase-də public sxemindəki cədvəllər PostgREST (anon açar) ilə açıq olduğu üçün
 * hər cədvəldə RLS aktivləşdirilir və siyasət yazılmır: məlumata yalnız bu backend (postgres rolu) çatır.
 */
export class Init1765900000000 implements MigrationInterface {
  name = 'Init1765900000000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);
    await q.query(`
      CREATE TABLE app_settings(
        key text PRIMARY KEY,
        value text NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`
      CREATE TABLE users(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_]{3,24}$'),
        display_name text,
        password_hash text NOT NULL,
        role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','moderator','admin')),
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`
      CREATE TABLE categories(
        slug text PRIMARY KEY,
        name text NOT NULL,
        icon text NOT NULL,
        sort_order int NOT NULL DEFAULT 0,
        active boolean NOT NULL DEFAULT true
      )`);
    await q.query(`
      CREATE TABLE offers(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        owner_id uuid REFERENCES users(id) ON DELETE CASCADE,
        name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
        category text NOT NULL REFERENCES categories(slug),
        service text NOT NULL CHECK (length(service) BETWEEN 1 AND 120),
        price numeric(12,2) NOT NULL CHECK (price >= 0 AND price <= 1000000),
        currency text NOT NULL DEFAULT 'TRY',
        unit text NOT NULL DEFAULT '' CHECK (unit IN ('','porsiya','ədəd','kq','litr','xidmət')),
        area text NOT NULL CHECK (length(area) BETWEEN 1 AND 160),
        city text NOT NULL DEFAULT 'İstanbul',
        kind text NOT NULL CHECK (kind IN ('Sabit','Səyyar','Fərdi','Evdən')),
        hours text NOT NULL DEFAULT '',
        notes text NOT NULL DEFAULT '',
        lat double precision CHECK (lat BETWEEN -90 AND 90),
        lon double precision CHECK (lon BETWEEN -180 AND 180),
        state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','approved','rejected')),
        is_demo boolean NOT NULL DEFAULT false,
        has_photo boolean NOT NULL DEFAULT false,
        hidden_at timestamptz,
        hidden_by uuid REFERENCES users(id) ON DELETE SET NULL,
        search_text text NOT NULL,
        service_key text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        CHECK ((lat IS NULL) = (lon IS NULL))
      )`);
    await q.query(`CREATE INDEX offers_public_idx ON offers(state, created_at DESC) WHERE hidden_at IS NULL`);
    await q.query(`CREATE INDEX offers_owner_idx ON offers(owner_id, created_at DESC)`);
    await q.query(`CREATE INDEX offers_compare_idx ON offers(category, unit, service_key, price)`);
    await q.query(`
      CREATE TABLE offer_photos(
        offer_id uuid PRIMARY KEY REFERENCES offers(id) ON DELETE CASCADE,
        mime text NOT NULL,
        data bytea NOT NULL
      )`);
    await q.query(`
      CREATE TABLE reviews(
        id bigserial PRIMARY KEY,
        offer_id uuid NOT NULL,
        reviewer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        decision text NOT NULL CHECK (decision IN ('approved','rejected')),
        reason text NOT NULL DEFAULT '',
        reviewed_at timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`
      CREATE TABLE reports(
        id bigserial PRIMARY KEY,
        offer_id uuid NOT NULL,
        reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        category text NOT NULL CHECK (category IN ('Yanlış məlumat','Qayda pozuntusu','Digər')),
        detail text NOT NULL DEFAULT '' CHECK (length(detail) <= 500),
        status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','dismissed','hidden','withdrawn')),
        created_at timestamptz NOT NULL DEFAULT now(),
        resolved_at timestamptz,
        resolver_id uuid REFERENCES users(id) ON DELETE SET NULL
      )`);
    await q.query(`CREATE UNIQUE INDEX one_open_report ON reports(offer_id, reporter_id) WHERE status = 'open'`);
    await q.query(`CREATE INDEX report_queue ON reports(status, created_at, id)`);

    for (const t of ['app_settings', 'users', 'categories', 'offers', 'offer_photos', 'reviews', 'reports']) {
      await q.query(`ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY`);
    }

    for (const [slug, name, icon, order] of CATEGORIES) {
      await q.query(`INSERT INTO categories(slug,name,icon,sort_order) VALUES($1,$2,$3,$4)`, [slug, name, icon, order]);
    }
    for (const [name, cat, service, price, area, unit, hours, kind, lat, lon] of DEMO) {
      const catName = CATEGORIES.find((c) => c[0] === cat)![1];
      await q.query(
        `INSERT INTO offers(name,category,service,price,area,unit,hours,kind,lat,lon,state,is_demo,search_text,service_key,notes)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'approved',true,$11,$12,$13)`,
        [name, cat, service, price, area, unit, hours, kind, lat, lon,
          searchText(name, service, catName, area, kind), serviceKey(service),
          'Nümunə satıcı profili. Qiymətlər və saatlar real deyil.'],
      );
    }
  }

  async down(q: QueryRunner): Promise<void> {
    for (const t of ['reports', 'reviews', 'offer_photos', 'offers', 'categories', 'users', 'app_settings']) {
      await q.query(`DROP TABLE IF EXISTS ${t}`);
    }
  }
}
