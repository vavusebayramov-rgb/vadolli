# Vadolli

Yaxınlıqdakı məhsul və xidmətləri tapmaq, qiymətləri müqayisə etmək üçün platforma
(dönərçi, hostel, hamam, eSIM, Boğaz turu, dərzi, aptek, səyyar satıcılar…). İlk bazar: İstanbul — turist üçün.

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
<img src="docs/screenshots/mobile-catalog.png" width="180" alt="Kataloq: Yemək → Dönər">
<img src="docs/screenshots/mobile-map-radius.png" width="180" alt="Xəritə: radius və məsafə">
</p>

## 📱 Telefonda sına (Android, demo)

**[⬇️ Vadolli-1.2.1-demo.apk endir](https://github.com/vavusebayramov-rgb/vadolli/raw/main/releases/Vadolli-1.2.1-demo.apk)** — Android 7.0+ (64-bit)

Demo rejimi: server lazım deyil, məlumat telefonda saxlanılır və tətbiq bağlananda sıfırlanır.
Yeni hesab **admin** kimi açılır (elan, moderasiya, sorğu, admin paneli). **TEST** işarəli 323 obyekt
nümunədir, real satıcı deyil; demoda TEST obyektinə göndərilən sorğu bir neçə saniyəyə avtomatik qəbul edilir. Quraşdırma: faylı aç → “Bu mənbəyə icazə ver” → **Quraşdır**
(Play Protect xəbərdarlıq edərsə: **Yenə də quraşdır**).

## 🌐 Brauzerdə, 💻 masaüstündə, 🍏 iOS-da

| Platforma | Necə açılır |
|---|---|
| **Brauzer (link)** | https://vavusebayramov-rgb.github.io/vadolli/ — quraşdırmadan, telefonda və kompüterdə (demo) |
| **Android** | yuxarıdakı APK |
| **Windows / macOS / Linux** | [Releases](https://github.com/vavusebayramov-rgb/vadolli/releases) → `Vadolli-windows-x64.zip`, `Vadolli-macos.zip`, `Vadolli-linux-x64.tar.gz` |
| **iOS** | Releases → `Vadolli-ios-simulator.zip` (Appetize.io-ya yüklə → brauzerdə iPhone kimi açılır, və ya Xcode Simulator); real iPhone üçün Apple Developer imzası + TestFlight lazımdır |

Qurulmalar GitHub Actions ilə avtomatikdir: `.github/workflows/release.yml` (teq `v*` push edəndə bütün platformalar →
GitHub Release), `pages.yml` (veb demo → `gh-pages`), `ci.yml` (testlər). Pages ilk dəfə: **Settings → Pages →
Branch: `gh-pages` / root → Save**.

## Funksiyalar

- **Axtarış** Azərbaycan hərfləri ilə və onlarsız: `shalvar qisaltma` = `Şalvar qısaltma`, söz sırası vacib deyil
- Kateqoriya, fəaliyyət növü (Sabit / Səyyar / Fərdi / Evdən), maksimum qiymət filtrləri; ən yeni / ən ucuz / **ən yaxın** sıralama
- **GPS** yalnız icazə ilə; alıcının mövqeyi **serverə göndərilmir**, məsafə cihazda hesablanır
- **Qiymət müqayisəsi:** eyni kateqoriya + eyni xidmət + eyni vahid üzrə, ucuzdan bahaya
- Hesab (hesab adı + şifrə, JWT), seçilmişlər (cihazda)
- **Elan əlavə etmə** (şəkil məcburi, ≤ 1 MB) → moderator təsdiqi → hamıya görünür
- **Şikayət** (bir istifadəçi = bir açıq şikayət; şikayətçi gizli) → moderator bağlayır və ya elanı gizlədir
- **Moderasiya paneli:** növbə, şikayətlər, qərar jurnalı. Moderator öz elanına qərar verə bilmir
- **İstanbul turist kataloqu:** 17 kateqoriya → 40 qrup → 234 növ, hər növ üçün 2026-cı ilin təxmini qiymət aralığı
  (məs. *Yemək → Dönər → İskender, dürüm, zurna, pilav üstü, yaprak, cağ kabab…*; qalacaq yer, transfer, Boğaz turu,
  muzey biletləri, hamam, eSIM, valyuta, suvenir, sağlamlıq turizmi, baqaj saxlama…). Elan formasında nümunədən seçmək
  bir toxunuşdur; elanın qiyməti “adi aralıqdadır / ucuzdur / bahadır” kimi göstərilir. 323 nümunə elan avtomatik yüklənir.
- **İnteraktiv xəritə** (Flutter: `flutter_map`, veb: Leaflet; CARTO/OpenStreetMap plitələri): sənin mövqeyin,
  **radius** dairəsi (500 m – 25 km), seçilmiş elana qədər xətt, **məsafə və piyada vaxtı**, “Yol göstər” (Google Maps).
  GPS yoxdursa xəritəyə uzun bas — mövqe həmin nöqtə sayılır. Mövqe yenə də **yalnız cihazda** qalır.
- **Google ilə giriş** (Android, iOS, veb) və **Apple ilə giriş** (iOS) — server ID token-i provayderin açarları ilə yoxlayır.
  Qurulması: aşağıda “Google və Apple ilə giriş”.
- **4 dil:** Azərbaycan, English, Türkçe, Русский — interfeys, kataloq adları (234 növ), xəta mesajları (`Accept-Language`),
  bildirişlər. Axtarış istənilən dildə işləyir: `doner`, `kebab`, `хостел`.
- **Ağıllı və səsli axtarış:** “Taksimdə ucuz hostel”, “300 liradan ucuz dönər”, “cheap kebab open now”, “хостел рядом” →
  kateqoriya, qrup, rayon, qiymət həddi, “indi açıq”, “yaxın”. Səs cihazda mətnə çevrilir, serverə yalnız mətn gedir.
- **İndi açıq** filtri (İstanbul vaxtı ilə iş saatı), **xəritədə “Bu ərazidə axtar”**, markerlərin qruplaşdırılması (klaster)
- **Reytinq və rəylər** (1–5 ulduz; öz elanına yox), **satıcı profili** (bütün elanları), **əlaqə**: zəng, WhatsApp, sayt
- **Rezervasiya / sifariş sorğusu:** tarix, saat, say, qeyd → satıcı qəbul / imtina edir, alıcı ləğv edir; ödəniş yerində
- **Bildirişlər** (elan təsdiqi/imtinası, yeni sorğu, sorğu cavabı, yeni rəy), **elanı redaktə** (yenidən moderasiyaya düşür)
- **Admin paneli:** göstəricilər (istifadəçilər, elanlar, sorğular, rəylər, kateqoriyalar üzrə), istifadəçilər və rollar
- **AI assistentlər üçün:** `/llms.txt` və `POST /api/mcp` (Model Context Protocol: `search_offers`, `compare_prices`,
  `list_categories`) — ChatGPT/Claude kimi assistentlər Vadolli-dən birbaşa qiymət soruşa bilər
- **TEST işarələri:** nümunə obyektlər hər yerdə “TEST” nişanı ilə; sınaq versiyası zolağı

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
npm run admin:grant -- hesab_adi        # admin (rolları idarə edir, göstəriciləri görür)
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

### Google və Apple ilə giriş

Kod hazırdır; işləməsi üçün **sənin** Google Cloud / Apple hesabında açarlar yaradılmalıdır (repoya yazılmır):

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) → layihə → **OAuth consent screen** doldur.
2. **Credentials → Create credentials → OAuth client ID**:
   - **Web application** — bunun ID-si “server client ID”-dir (veb düymə və mobil `serverClientId` üçün).
   - **Android** — paket adı `app.vadolli.vadolli` + imza açarının **SHA-1**-i
     (`keytool -list -v -keystore <keystore> -alias <alias>`). Hər imza açarı (debug, release, Play) üçün ayrıca.
   - **iOS** — bundle ID; `ios/Runner/Info.plist`-ə `GIDClientID` və “reversed client ID” URL sxemi əlavə et
     ([google_sign_in_ios](https://pub.dev/packages/google_sign_in_ios#ios-integration)).
3. Serverdə: `GOOGLE_CLIENT_IDS=<web-client-id>,<android-client-id>,<ios-client-id>` (birincisi Web client olmalıdır).
   `/api/meta` Web client ID-ni tətbiqlərə özü ötürür; ayrıca `--dart-define=GOOGLE_SERVER_CLIENT_ID=...` də verilə bilər.
4. Apple (yalnız iOS, ödənişli Apple Developer hesabı): Xcode → Runner → *Signing & Capabilities* → **Sign in with Apple**;
   serverdə `APPLE_CLIENT_IDS=app.vadolli.vadolli`.

> Demo APK serversizdir və təsadüfi debug açarı ilə imzalanır, ona görə orada Google düyməsi
> “qoşulmayıb” mesajı göstərir. Real giriş üçün: server yayımla → açarları yarat → sabit keystore ilə APK imzala.

Sosial hesab avtomatik yaradılır (hesab adı e-poçtdan: `ali_veli_4821`), şifrəsi yoxdur; eyni e-poçtlu şifrəli
hesaba avtomatik bağlanmır (hesabın ələ keçirilməsinin qarşısını almaq üçün).

## 4. Testlər

```bash
cd backend && npm test                      # unit (axtarış, şifrə hash, kataloq sinxronluğu)
TEST_DATABASE_URL=postgresql://user:pass@localhost:5432/vadolli_test npm run test:e2e
cd web && npm run build                     # i18n yoxlaması + typecheck + build
cd mobile && flutter analyze && flutter test  # o cümlədən: hər tr('…') açarının tərcüməsi var
```

> ⚠️ e2e testləri `TEST_DATABASE_URL` bazasının `public` sxemini **silir**. Supabase-in əsas bazasını vermə —
> lokal PostgreSQL və ya ayrıca test layihəsi istifadə et.

E2E testləri 0.7 prototipinin bütün ssenarilərini əhatə edir: qeydiyyat/giriş, elan validasiyası,
moderasiya axını, şəkil görünürlüyü, imtina səbəbi, öz elanına qərar qadağası, icazənin geri alınması,
şikayət məxfiliyi və dublikatı, gizlətmə, qiymət müqayisəsi, silinmədə şikayətlərin bağlanması,
kataloq və alt qrup filtri, Google ID token yoxlaması (imza, audience, saxta açar), çoxdillilik, redaktə,
reytinq, sorğular, bildirişlər, admin, ağıllı axtarış, “indi açıq”, bbox, llms.txt və MCP.

### Tərcümələr

Açar Azərbaycan mətninin özüdür: veb `t('Kəşf et')`, mobil `tr('Kəşf et')`. Lüğət TSV fayllarındadır
(`az<TAB>en<TAB>tr<TAB>ru`): ümumi mətnlər `web/i18n/*.tsv`, yalnız mobil mətnlər `mobile/i18n/mobile.tsv`.
Dəyişdikdən sonra: `cd web && npm run i18n:build`, `cd mobile && python3 tool/i18n_build.py`.
Çatışmayan açarlar: `npm run i18n:check` (veb), `python3 tool/i18n_keys.py` (mobil).

## 5. Yayımlama (deploy)

API + veb tək Node prosesidir. İstənilən Node hostinqi (Render, Railway, Fly.io, VPS) uyğundur:

```bash
npm run setup && npm run build
DATABASE_URL=... NODE_ENV=production npm start
```

İstəyə görə mühit dəyişənləri: `PORT` (3000), `JWT_SECRET`, `CORS_ORIGINS` (vergüllə; standart `*`),
`DATABASE_SSL` (`auto`/`true`/`false`), `DATABASE_POOL_MAX` (10), `WEB_DIST`,
`GOOGLE_CLIENT_IDS`, `APPLE_CLIENT_IDS` (boşdursa sosial giriş düymələri gizlənir / 503 qaytarır).

## 6. API qısa xülasə

| Metod | Yol | Giriş |
|---|---|---|
| GET | `/api/meta` | — kateqoriyalar, kataloq (qruplar, növlər, qiymət aralıqları), vahidlər, sosial giriş client ID |
| POST | `/api/auth/register`, `/api/auth/login` | — `{ username, password }` → `{ accessToken, user }` |
| POST | `/api/auth/google`, `/api/auth/apple` | — `{ idToken }` → `{ accessToken, user, created }` |
| GET | `/api/auth/me` | Bearer |
| GET | `/api/offers?q=&category=&sub=&kind=&maxPrice=&openNow=&bbox=s,w,n,e&seller=&sort=recent\|price&limit=` | — (limit ≤ 500) |
| GET | `/api/offers/:id`, `/api/offers/:id/compare`, `/api/offers/:id/photo` | — |
| GET | `/api/offers/mine` | Bearer |
| POST | `/api/offers` | Bearer — şəkil `data:image/...;base64` |
| PATCH, DELETE | `/api/offers/:id` | Bearer (sahib); redaktə → yenidən moderasiya |
| GET, POST | `/api/offers/:id/ratings`; DELETE `/api/offers/:id/ratings/:ratingId` | POST/DELETE: Bearer |
| POST | `/api/offers/:id/requests` | Bearer — rezervasiya / sifariş sorğusu |
| GET | `/api/requests/mine`, `/api/requests/incoming`; POST `/api/requests/:id/status` | Bearer |
| GET | `/api/notifications`, `/api/notifications/unread`; POST `/api/notifications/read-all` | Bearer |
| POST | `/api/assistant/parse` | — `{ text, lang }` → filtrlər (ağıllı / səsli axtarış) |
| GET | `/api/admin/stats`, `/api/admin/users?q=`; POST `/api/admin/users/:id/role` | Admin |
| POST | `/api/mcp` | — MCP (JSON-RPC 2.0) AI assistentlər üçün; `/llms.txt` — təsvir |
| POST | `/api/offers/:id/reports` | Bearer |
| GET | `/api/moderation/queue`, `/history`, `/reports` | Moderator |
| POST | `/api/moderation/offers/:id/decision`, `/api/moderation/reports/:id/decision` | Moderator |

Tam sxem: `/api/docs`.

## Kataloqu dəyişmək

Tək mənbə: [`catalog/build-catalog.mjs`](catalog/build-catalog.mjs). Dəyiş → `node catalog/build-catalog.mjs` →
`backend/src/catalog/istanbul.json` və `mobile/assets/istanbul_catalog.json` yenilənir (unit test eyniliyini yoxlayır).
Mövcud bazaya tətbiq etmək üçün `seedCatalog()` çağıran yeni miqrasiya əlavə et. Qiymətlər təxminidir
(turist bölgələri, 2026; mənbələr: yemek.com, istanbul.com, rəsmi muzey tarifləri və s.) — real satıcı məlumatı deyil.

## 7. Növbəti mərhələlər

Onlayn ödəniş (Stripe / iyzico) · push bildirişlər (FCM/APNs) · Apple girişinin veb versiyası ·
şəkillərin Supabase Storage-ə köçürülməsi · PostGIS ilə server tərəfli “yaxınlıq” · LLM ilə sərbəst dialoq ·
yolüstü axtarış · yeni şəhərlər (Antalya, Bakı, Tbilisi).

## Lisenziya / License

Bütün hüquqlar qorunur — kod yalnız qiymətləndirmə üçün açıqdır, icazəsiz köçürmək və istifadə etmək olmaz. Ətraflı: [LICENSE](LICENSE).

All rights reserved — the code is public for evaluation only. See [LICENSE](LICENSE).
