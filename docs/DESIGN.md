# Vadolli dizayn sistemi

Veb (`web/src/styles/tokens.css`) və mobil (`mobile/lib/theme/tokens.dart`) **eyni tokenləri** istifadə edir.
Token dəyişəndə hər iki faylı yenilə.

## Prinsiplər (UX/UI)

| Prinsip | Necə tətbiq olunub |
|---|---|
| **Əsas tapşırıq birinci** | Ana ekran = axtarış. Böyük axtarış sahəsi, altında kateqoriya çipləri, nəticə sayı canlı yenilənir. |
| **Tanınma, xatırlamaq yox** | Kateqoriyalarda ikon + mətn; filtr seçimləri görünən çip/düymələrdə. |
| **Bağışlayan axtarış** | “shalvar qisaltma” = “Şalvar qısaltma”: ə/ı/ş/ç/ğ və sh/ch/kh/gh əvəzləmələri, söz sırası vacib deyil. |
| **Vəziyyətin görünməsi** | Skeleton yükləmə, boş vəziyyət ekranları (izah + növbəti addım), toast bildirişləri, elan statusu nişanları (Gözləyir / Yayımda / Rədd / Gizli). |
| **Səhvlərin qarşısını almaq** | Formada sahə səviyyəsində validasiya; geri qaytarılmayan əməllər (silmək, gizlətmək) təsdiq dialoqu ilə; imtina səbəbi məcburidir. |
| **Məxfilik dizaynda** | Alıcının GPS mövqeyi yalnız cihazda qalır (serverə getmir); satıcı koordinat paylaşmazdan əvvəl xəbərdarlıq; şikayətçinin adı satıcıya göstərilmir. |
| **Fitts qanunu / toxunma** | Minimum toxunma sahəsi 44px (veb) / 48dp (mobil); əsas əməl (“Əlavə et”) alt naviqasiyanın mərkəzində. |
| **Ardıcıllıq** | Veb mobil görünüşü ilə Flutter tətbiqi eyni naviqasiya: Kəşf et · Seçilmişlər · ＋ · Elanlarım · Hesab. |
| **Vizual iyerarxiya** | Qiymət ən iri element (ən çox müqayisə edilən məlumat); ən ucuz təklif müqayisədə vurğu rəngi + “Ən ucuz” nişanı. |
| **Əlçatanlıq (WCAG 2.2 AA)** | Mətn kontrastı ≥ 4.5:1; `:focus-visible` halqası; `aria-live` nəticə sayı; `<dialog>` ilə fokus tələsi və Esc; “Əsas məzmuna keç” linki; `prefers-reduced-motion`; Flutter-də `Semantics` və tooltip-lər. |
| **Tünd rejim** | Sistem seçiminə uyğun (`prefers-color-scheme` / `ThemeMode.system`). |

## Tokenlər

| Token | Açıq | Tünd | İstifadə |
|---|---|---|---|
| brand-500 | `#0A7D68` | `#3CC2A4` | Əsas düymələr, aktiv vəziyyət, ikonlar |
| accent-500 | `#F2A33A` | — | “Ən ucuz” vurğusu |
| bg | `#F5F7F6` | `#0E1A17` | Səhifə fonu |
| surface | `#FFFFFF` | `#15231F` | Kartlar, panellər |
| ink | `#10241F` | `#E8F1EE` | Əsas mətn |
| muted | `#5B6F69` | `#9AB0A9` | İkinci dərəcəli mətn |
| border | `#DCE5E1` | `#2A3E38` | Kənar xətlər |
| success / warning / danger | `#137A4B` / `#8A5A00` / `#B3261E` | | Status nişanları |

- **Aralıq:** 4/8pt şəbəkə — 4, 8, 12, 16, 20, 24, 32, 48
- **Radius:** 8 (kiçik), 12 (sahələr), 16 (kartlar), 24 (panellər), tam (düymə/çip)
- **Tipoqrafiya:** sistem şrifti (Inter varsa), şkala 12 / 14 / 16 / 18 / 22 / 28 / 36; başlıqlar 800 qalınlıq, mənfi hərf aralığı

## Komponentlər

Kart (mobil: üfüqi, desktop: şəbəkə) · Çip · Seqmentli seçim · Alt panel (mobil) / dialoq (desktop) ·
Status nişanı · Boş vəziyyət · Skeleton · Toast · Alt naviqasiya · Tab-lar (moderasiya).
