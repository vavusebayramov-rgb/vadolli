# CLAUDE.md — Vadolli

Yaxınlıqdakı məhsul/xidmət axtarışı və qiymət müqayisəsi. Monorepo: `backend/` (NestJS), `web/` (React), `mobile/` (Flutter).
İstifadəçi interfeysi, xəta mesajları və sənədlər **Azərbaycan dilindədir** — yeni mətnləri də belə yaz.

## Komandalar

```bash
# Backend (backend/)
npm run build                 # nest build → dist/
npm start                     # dist/main.js (web/dist varsa onu da verir)
npm run start:dev
npm test                      # build + node:test unit (test/unit/*.test.mts)
TEST_DATABASE_URL=postgresql://vadolli:vadolli@localhost:5432/vadolli_test npm run test:e2e   # public sxemini SİLİR
npm run typecheck
npm run moderator:grant -- <username>
npm run admin:grant -- <username>

# Web (web/)
npm run dev                   # :5173, /api → :3000 proxy
npm run build                 # tsc -b && vite build
npm run typecheck

# Mobile (mobile/)
flutter analyze && flutter test
flutter run --dart-define=API_URL=http://10.0.2.2:3000
flutter run --dart-define=DEMO=true          # serversiz demo (lib/data/demo_backend.dart)
python3 tool/i18n_build.py                   # web/i18n + mobile/i18n → lib/l10n/strings.dart
```

Dəyişiklikdən sonra: backend → `npm run typecheck && npm test && npm run test:e2e`; web → `npm run build`;
mobile → `flutter analyze && flutter test`. Hamısı yaşıl olmalıdır.

## Arxitektura

- **Konfiqurasiya:** `backend/src/config/env.ts`. Yeganə məcburi dəyişən `DATABASE_URL`. JWT açarı yoxdursa
  `app_settings` cədvəlində yaradılır (`SettingsService.jwtSecret`). Yeni env dəyişəni əlavə etsən, standart dəyər ver.
- **Baza:** TypeORM, `synchronize: false`, `migrationsRun: true`. Sxem dəyişikliyi = yeni migrasiya faylı
  `backend/src/database/migrations/<timestamp>-<Ad>.ts` + `data-source.ts`-də `MIGRATIONS` siyahısına əlavə.
  Mövcud migrasiyanı dəyişmə. Yeni cədvəldə `ENABLE ROW LEVEL SECURITY` yaz (Supabase PostgREST-dən qorunma).
  Supabase-də extension yaratma icazəsinə güvənmə (`installExtensions: false`; `gen_random_uuid()` nüvədədir).
- **Modullar:** `backend/src/modules/<ad>/` — entity, dto, service, controller, module. `app.module.ts`-ə əlavə et.
  - `auth` — qlobal `AuthGuard` Bearer tokeni oxuyur (qonaq da keçir). Qorunan marşrut: `@Authenticated()`,
    rol: `@Roles('moderator')`. Rol hər sorğuda bazadan oxunur.
  - `offers` — siyahı/axtarış/müqayisə/şəkil/yaratma/silmə/şikayət. Şəkil baytları `offer_photos`-da;
    ictimai olmayan elanın şəkli 1 saatlıq imzalı `?t=` linki ilə verilir.
  - `moderation` — növbə, qərar, şikayət həlli. Moderator öz elanına qərar verə bilməz (SQL şərtində).
  - `meta` — kateqoriyalar (bazada, `categories`), kataloq (qrup → növ → qiymət aralığı), vahidlər, sosial giriş
    client ID-ləri — müştərilər lüğətləri buradan alır.
  - `ratings` (1–5, öz elanına 403), `requests` (rezervasiya; sahibsiz TEST elanı → 409), `notifications`
    (`NotificationsService.notify(userId, type, data, m?)` — mətn yox, növ + data; müştəri öz dilində qurur),
    `admin` (`@Roles('admin')`: stats, users, role).
  - `assistant` — `parse.ts` qayda əsaslı 4 dilli təhlil (LLM yox); `POST /assistant/parse`; `mcp.controller.ts`
    əl ilə yazılmış MCP (JSON-RPC) `POST /api/mcp`; `common/llms.ts` → `/llms.txt`. MCP-də koordinat yox, rayon adı.
    Mobil demo üçün Dart portu: `mobile/lib/data/assistant_parser.dart` — qaydanı dəyişsən ikisini də yenilə.
  - `common/hours.ts` ↔ `mobile/lib/utils/hours.dart` — “indi açıq” (İstanbul vaxtı); `OPEN_NOW_SQL` eyni qayda SQL-də.
  - `auth/social.ts` — Google/Apple ID token yoxlaması (`jose`, provayderin JWKS-i, issuer + audience).
    e2e testi `SocialTokenVerifier.setKeySet()` ilə lokal açar verir. Sosial hesab şifrəli hesaba e-poçtla bağlanmır.
- **Kataloq:** tək mənbə `catalog/build-catalog.mjs` → `node catalog/build-catalog.mjs` iki eyni JSON yazır:
  `backend/src/catalog/istanbul.json` (meta + miqrasiya `seedCatalog()`) və `mobile/assets/istanbul_catalog.json`
  (Flutter demo backend). JSON-u əl ilə dəyişmə. Elanın `sub` sahəsi qrup slug-ıdır (`doner`, `hostel`…).
  Kataloq dəyişikliyini bazaya çatdırmaq = `seedCatalog(q)` çağıran yeni miqrasiya.
- **Xəritə:** veb `components/MapView.tsx` (Leaflet), mobil `widgets/offers_map.dart` (flutter_map). Plitələr
  `tile.openstreetmap.org` (açarsız; helmet CSP-də icazəli; CARTO açar tələb etdiyi üçün çıxarıldı). Radius filtri və məsafə **müştəridə** hesablanır.
- **Axtarış:** `common/search.ts` `searchWords()` — veb prototipindəki eyni normallaşdırma. `offers.search_text`
  yazılarkən hesablanır; sorğu hər söz üçün `search_text ~ '(^| )söz'`. Normallaşdırmanı dəyişsən mövcud sətirləri
  yeniləyən migrasiya lazımdır.
- **Məxfilik qaydaları (pozma):** alıcının GPS mövqeyi serverə göndərilmir (yaxınlıq sıralaması müştəridə);
  şikayətçinin kimliyi API cavablarında yoxdur; görünməyən elan üçün 404 (403 yox).
- **Çoxdillilik (az, en, tr, ru):** açar = Azərbaycan mətni. Veb `t()` / `L()` (`web/src/lib/i18n.ts`), mobil
  `tr()` / `loc()` (`mobile/lib/l10n/l10n.dart`). Lüğət: `web/i18n/*.tsv` (ümumi) + `mobile/i18n/mobile.tsv`.
  Yeni mətn yazanda tərcüməsini də TSV-yə əlavə et; `npm run build` (veb) və `flutter test` (mobil) çatışmayanı tutur.
  Backend xəta mesajları `common/i18n.ts`-də (`Accept-Language`). Kataloq tərcümələri `catalog/translations.tsv`.
- **TEST obyektləri:** `is_demo`/`owner_id IS NULL` nümunələr hər yerdə “TEST” nişanı ilə göstərilir; onlara sorğu getmir
  (demo rejimində mobil `DemoBackend` avtomatik qəbul edir ki, axın sınansın).
- **Xətalar:** `{ statusCode, error }` formatı (`common/http-exception.filter.ts`). DTO mesajları Azərbaycanca.
- **API müqaviləsi:** `backend/src/modules/offers/offer.view.ts` ↔ `web/src/lib/types.ts` ↔ `mobile/lib/data/models.dart`.
  Sahə əlavə edəndə üçünü də yenilə.

## Texniki qeydlər / tələlər

- **NestJS 12 paketləri ESM-dir**, backend CommonJS-ə kompilyasiya olunur və Node-un `require(esm)` dəstəyi ilə işləyir
  (Node ≥ 22.12). Jest ESM Nest-i yükləyə bilmir → testlər `node:test` ilə, **kompilyasiya olunmuş `dist/`** üzərində
  (`test/*.mts`). `@nestjs/testing` istifadə edilmir; e2e `NestFactory.create(AppModule)` ilə qurulur.
- TypeORM 1.x: `EntityManager.query()` strukturlaşdırılmış nəticə vermir; `affected` lazımdırsa `m.queryRunner!.query(sql, params, true)`.
- Test rejimində (`NODE_ENV=test`) rate limit söndürülür.
- **Flutter 3.50-də Material ayrı paketdir:** `import 'package:material_ui/material_ui.dart';`
  (`package:flutter/material.dart` deyil).
- Flutter-də `toUpperCase()` Azərbaycan `i → İ` qaydasını bilmir — `utils/format.dart` `azUpper()` istifadə et.
- Veb `Intl` `az-AZ` ay adları bəzi brauzerlərdə yoxdur — `web/src/lib/format.ts` `formatDate()` istifadə et.

## Dizayn

`docs/DESIGN.md`. Tokenlər: `web/src/styles/tokens.css` ↔ `mobile/lib/theme/tokens.dart` (sinxron saxla).
Toxunma sahəsi ≥ 44px/48dp, WCAG AA kontrast, hər asinxron ekranda yükləmə + boş + xəta vəziyyəti,
geri qaytarılmayan əməldən əvvəl təsdiq. Veb komponentləri hazır UI kitabxanasızdır (yalnız `lucide-react` ikonları və xəritə üçün `leaflet`).

## Etmə

- Real istifadəçi məlumatı, şifrə, `.env` və açarları repoya yazma (`.env` gitignore-dadır).
- `synchronize: true` yandırma. Mövcud migrasiyanı redaktə etmə.
- e2e testlərini Supabase-in əsas bazasına qarşı işlətmə (sxemi silir).
- `docs/legacy-0.7/` — yalnız istinad; dəyişmə.
- Google/Apple client ID, keystore və ya imza SHA-1-lərini repoya yazma — env dəyişəni / `--dart-define` ilə ver.
