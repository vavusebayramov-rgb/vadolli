import type { QueryRunner } from 'typeorm';
import { searchText, serviceKey } from '../common/search';
import { CATALOG, findGroup, searchExtras } from './catalog';

export const SAMPLE_NOTE =
  'TEST obyekti: real satıcı deyil. Qiymət İstanbul turist bölgələri üçün 2026-cı ilin təxmini aralığındadır.';

/**
 * Kataloqdakı kateqoriyaları bazaya yazır (upsert) və köhnə nümunə elanları yeniləri ilə əvəz edir.
 * Real istifadəçi elanlarına (is_demo = false) toxunmur. Kataloq dəyişəndə yeni miqrasiya bunu yenidən çağırır.
 */
export async function seedCatalog(q: QueryRunner): Promise<void> {
  for (const c of CATALOG.categories) {
    await q.query(
      `INSERT INTO categories(slug,name,icon,sort_order,active) VALUES($1,$2,$3,$4,true)
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, icon = EXCLUDED.icon, sort_order = EXCLUDED.sort_order, active = true`,
      [c.slug, c.name, c.icon, c.sort],
    );
  }
  const slugs = CATALOG.categories.map((c) => c.slug);
  // 1.0-dakı "Dərzi" kateqoriyası indi "Geyim və dərzi → Dərzi" qrupudur.
  if (slugs.includes('geyim')) {
    await q.query(`UPDATE offers SET category = 'geyim', sub = 'derzi' WHERE category = 'derzi'`);
  }
  // Kataloqda olmayan kateqoriyalar formalarda və filtrlərdə görünmür (köhnə elanlar silinmir).
  await q.query(`UPDATE categories SET active = false WHERE slug <> ALL($1::text[])`, [slugs]);
  await q.query(`DELETE FROM offers WHERE is_demo = true AND owner_id IS NULL`);
  const now = Date.now();
  for (const [i, s] of CATALOG.samples.entries()) {
    const cat = CATALOG.categories.find((c) => c.slug === s.category)!;
    const group = findGroup(s.category, s.sub)!;
    await q.query(
      `INSERT INTO offers(name,category,sub,service,price,area,unit,hours,kind,lat,lon,state,is_demo,search_text,service_key,notes,created_at,updated_at)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'approved',true,$12,$13,$14,$15,$15)`,
      [s.name, s.category, s.sub, s.service, s.price, s.area, s.unit, s.hours, s.kind, s.lat, s.lon,
        searchText(s.name, s.service, group.name, cat.name, s.area, s.kind, ...searchExtras(s.category, s.sub, s.service, serviceKey)),
        serviceKey(s.service), SAMPLE_NOTE,
        new Date(now - i * 60_000)],
    );
  }
}
