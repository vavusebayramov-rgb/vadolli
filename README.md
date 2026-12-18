# Vadolli

Yaxınlıqdakı məhsul və xidmətləri tapmaq, qiymətləri müqayisə etmək üçün platforma
(dönərçi, dərzi, bərbər, aptek, səyyar satıcılar…). İlk bazar: İstanbul.

| Hissə | Texnologiya | Qovluq |
|---|---|---|
| API | NestJS 12 + TypeORM + PostgreSQL (**Supabase**) | [`backend/`](backend) |
| Veb | React 19 + Vite, öz dizayn sistemi | [`web/`](web) |
| Mobil | Flutter 3.50 (Android, iOS) | [`mobile/`](mobile) |
| Dizayn | UX/UI prinsipləri və tokenlər | [`docs/DESIGN.md`](docs/DESIGN.md) |
| Köhnə prototip | 0.7 (Python + tək HTML), istinad üçün | [`docs/legacy-0.7/`](docs/legacy-0.7) |

<p>
<img src="docs/screenshots/web-desktop.png" width="560" alt="Veb, desktop">
<img src="docs/screenshots/web-mobile.png" width="180" alt="Veb, mobil">
<img src="docs/screenshots/flutter-explore.png" width="180" alt="Flutter tətbiqi">
</p>

## 📱 Telefonda sına (Android, demo)

**[⬇️ Vadolli-1.0-demo.apk endir](https://github.com/vavusebayramov-rgb/vadolli/raw/main/releases/Vadolli-1.0-demo.apk)** — 19 MB, Android 7.0+ (64-bit)

Demo rejimi: server lazım deyil, məlumat telefonda saxlanılır və tətbiq bağlananda sıfırlanır.
Yeni hesab moderator kimi açılır. Quraşdırma: faylı aç → “Bu mənbəyə icazə ver” → **Quraşdır**
(Play Protect xəbərdarlıq edərsə: **Yenə də quraşdır**).

## Funksiyalar

- **Axtarış** Azərbaycan hərfləri ilə və onlarsız: `shalvar qisaltma` = `Şalvar qısaltma`, söz sırası vacib deyil
- Kateqoriya, fəaliyyət növü (Sabit / Səyyar / Fərdi / Evdən), maksimum qiymət filtrləri; ən yeni / ən ucuz / **ən yaxın** sıralama
- **GPS** yalnız icazə ilə; alıcının mövqeyi **serverə göndərilmir**, məsafə cihazda hesablanır
- **Qiymət müqayisəsi:** eyni kateqoriya + eyni xidmət + eyni vahid üzrə, ucuzdan bahaya
- Hesab (hesab adı + şifrə, JWT), seçilmişlər (cihazda)
- **Elan əlavə etmə** (şəkil məcburi, ≤ 1 MB) → moderator təsdiqi → hamıya görünür
- **Şikayət** (bir istifadəçi = bir açıq şikayət; şikayətçi gizli) → moderator bağlayır və ya elanı gizlədir
- **Moderasiya paneli:** növbə, şikayətlər, qərar jurnalı. Moderator öz elanına qərar verə bilmir
- İstanbul nümunə kataloqu (8 elan) avtomatik yüklənir

---

## 1. Supabase bağlantısı (yeganə tələb olunan parametr)

1. [supabase.com](https://supabase.com) → layihə yarat (region: Frankfurt `eu-central-1` İstanbula yaxındır).
2. Layihədə yuxarıdakı **Connect** düyməsi → **Connection string** → **URI** → **Session pooler** sətrini kopyala.
   Görünüşü belədir:
   ```
   postgresql://postgres.abcdefghijkl:[YOUR-PASSWORD]@aws-0-eu-central-1.pooler.supabase.com:5432/postgres
   ```
3. `[YOUR-PASSWORD]` hissəsini layihə yaradanda seçdiyin **baza şifrəsi** ilə əvəz et.
4. `backend/.env` faylını aç və linki yapışdır:
   ```env
   DATABASE_URL=postgresql://postgres.abcdefghijkl:SENIN_SIFREN@aws-0-eu-central-1.pooler.supabase.com:5432/postgres
   ```

Başqa heç nə lazım deyil:
- Cədvəllər ilk işə salınmada **avtomatik** yaradılır (migrasiyalar), nümunə kataloq əlavə olunur.
- JWT açarı verilməyibsə, bir dəfə yaradılıb bazada saxlanılır.
- SSL Supabase üçün avtomatik aktivləşir.
- Bütün cədvəllərdə **Row Level Security** aktivdir: Supabase-in `anon` açarı ilə məlumata çatmaq olmur,
  məlumata yalnız bu API çatır. `anon`/`service_role` açarları **lazım deyil**.

> “Direct connection” (`db.xxx.supabase.co`) yalnız IPv6 ilə işləyir; əksər şəbəkələr üçün **Session pooler** seç.
> Şifrədə `@`, `#`, `/` kimi simvollar varsa, onları URL-kodla (`@` → `%40`).

## 2. İşə salma

Tələblər: Node.js ≥ 22, (mobil üçün) Flutter ≥ 3.50.

```bash
npm run setup          # backend + web asılılıqları
npm run build          # web build + API build
npm start              # http://localhost:3000  (veb + API bir yerdə)
```

- Veb: <http://localhost:3000>
- API sənədləri (Swagger): <http://localhost:3000/api/docs>
- Sağlamlıq yoxlaması: <http://localhost:3000/api/health>

İnkişaf rejimi (iki terminal, avtomatik yenilənmə):

```bash
npm run dev:api        # NestJS, :3000
npm run dev:web        # Vite, :5173 (/api → :3000)
```

### Moderator təyin etmək

Hesabı əvvəl tətbiqdə yarat, sonra:

```bash
cd backend
npm run moderator:grant -- hesab_adi
npm run moderator:revoke -- hesab_adi   # geri almaq
```

Rol hər sorğuda bazadan oxunur — dəyişiklik dərhal qüvvəyə minir.

## 3. Mobil tətbiq (Flutter)

```bash
cd mobile
flutter pub get
# Android emulyatoru (kompüterdəki API-yə 10.0.2.2 ilə çatır):
flutter run
# Real cihaz / server:
flutter run --dart-define=API_URL=https://api.senin-domenin.com
# APK:
flutter build apk --release --dart-define=API_URL=https://api.senin-domenin.com
```

- Real cihazda API **HTTPS** olmalıdır (Android şifrələnməmiş HTTP-ni yalnız `10.0.2.2`/`localhost` üçün buraxır).
- Eyni Wi-Fi-da lokal sınaq üçün: `--dart-define=API_URL=http://KOMPYUTERIN_IP:3000` və
  `android/app/src/main/res/xml/network_security_config.xml` faylına həmin IP-ni əlavə et.

## 4. Testlər

```bash
cd backend && npm test                      # unit (axtarış normallaşdırması, şifrə hash)
TEST_DATABASE_URL=postgresql://user:pass@localhost:5432/vadolli_test npm run test:e2e
cd web && npm run typecheck
cd mobile && flutter analyze && flutter test
```

> ⚠️ e2e testləri `TEST_DATABASE_URL` bazasının `public` sxemini **silir**. Supabase-in əsas bazasını vermə —
> lokal PostgreSQL və ya ayrıca test layihəsi istifadə et.

E2E testləri 0.7 prototipinin bütün ssenarilərini əhatə edir: qeydiyyat/giriş, elan validasiyası,
moderasiya axını, şəkil görünürlüyü, imtina səbəbi, öz elanına qərar qadağası, icazənin geri alınması,
şikayət məxfiliyi və dublikatı, gizlətmə, qiymət müqayisəsi, silinmədə şikayətlərin bağlanması.

## 5. Yayımlama (deploy)

API + veb tək Node prosesidir. İstənilən Node hostinqi (Render, Railway, Fly.io, VPS) uyğundur:

```bash
npm run setup && npm run build
DATABASE_URL=... NODE_ENV=production npm start
```

İstəyə görə mühit dəyişənləri: `PORT` (3000), `JWT_SECRET`, `CORS_ORIGINS` (vergüllə; standart `*`),
`DATABASE_SSL` (`auto`/`true`/`false`), `DATABASE_POOL_MAX` (10), `WEB_DIST`.

## 6. API qısa xülasə

| Metod | Yol | Giriş |
|---|---|---|
| GET | `/api/meta` | — kateqoriyalar, növlər, vahidlər |
| POST | `/api/auth/register`, `/api/auth/login` | — `{ username, password }` → `{ accessToken, user }` |
| GET | `/api/auth/me` | Bearer |
| GET | `/api/offers?q=&category=&kind=&maxPrice=&sort=recent\|price` | — |
| GET | `/api/offers/:id`, `/api/offers/:id/compare`, `/api/offers/:id/photo` | — |
| GET | `/api/offers/mine` | Bearer |
| POST | `/api/offers` | Bearer — şəkil `data:image/...;base64` |
| DELETE | `/api/offers/:id` | Bearer (sahib) |
| POST | `/api/offers/:id/reports` | Bearer |
| GET | `/api/moderation/queue`, `/history`, `/reports` | Moderator |
| POST | `/api/moderation/offers/:id/decision`, `/api/moderation/reports/:id/decision` | Moderator |

Tam sxem: `/api/docs`.

## 7. Növbəti mərhələlər

Google/Apple girişi · şəkillərin Supabase Storage-ə köçürülməsi · PostGIS ilə server tərəfli “yaxınlıq” ·
rəy və reytinq · iş saatına görə “indi açıqdır” filtri · push bildirişlər · çoxdillilik (tr, en) ·
AI səsli axtarış · yolüstü axtarış.
