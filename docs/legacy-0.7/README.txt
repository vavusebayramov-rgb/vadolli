VADOLLI 0.7 | İstanbul qiymət müqayisəsi
=================================
Bu, ayrıca cihazda yayımlanmış tətbiq deyil. 0.3 prototipinin axtarışını,
filtrlərini, sınaq hesablarını və SQLite bazasını saxlayır.

1. Bu qovluqda "python server.py" (Windows: "py -3 server.py";
   macOS/Linux: "python3 server.py") komandasını çalışdır.
2. http://127.0.0.1:8000 ünvanında iki ayrı brauzer profilində satıcı və
   administrator üçün iki sınaq hesabı yarat. Real şifrələrdən istifadə etmə.
3. Başqa terminalda həmin qovluqda "python server.py --grant-moderator HESAB_ADI"
   komandasını çalışdır. Açıq admin səhifəsini yenilə. İcazəni geri almaq üçün
   eyni qayda ilə --revoke-moderator istifadə et. Admin öz elanına qərar verə bilmir.
4. Satıcı elan göndərir. Təsdiqədək onu yalnız satıcı və yoxlayan admin görür.
   Admin "Elan yoxlaması" bölməsində qərar verir. İmtina səbəbi məcburidir.
   Təsdiqlənən elanı digər istifadəçilər, o cümlədən qonaqlar görür.
5. Avtomatik sınaq: "python -m unittest -v test_pilot".

0.3 bazası istifadə olunacaqsa, əvvəl onun nüsxəsini çıxar. Köhnə elanların
statusu ehtiyat üçün "Yoxlama gözləyir" olur. Müstəqil yeni sınaq üçün 0.6
paketini ayrı qovluğa çıxart. Yalnız yerli test üçündür: real şəxsi məlumat,
Google/Apple girişi, daxili xəritə, canlı hostinq və iOS/Android paketləri daxil deyil.

Axtarış Azərbaycan hərfləri və onların klaviatura əvəzləmələri ilə işləyir:
məsələn, "shalvar qisaltma" və "qutab seyyar". Sözlərin sırası vacib deyil.
Əlavə brauzer testi üçün test_browser.cjs daxil edilib. Bu yalnız ayrıca sınaq
bazasında, Playwright və Chromium quraşdırılmış inkişaf mühitində işlədilir.

Şikayətlər: Başqasının yayımlanmış elanının "Ətraflı" görünüşündən
"Şikayət et" düyməsini seç. Eyni hesab eyni elan üçün yalnız bir açıq
şikayət göndərə bilər. Şikayətçi məlumatı satıcıya və qonağa göstərilmir.
Admin "Elan yoxlaması" bölməsində şikayəti bağlaya və ya elanı yayımdan
gizlədə bilər. Gizlənmiş elan yalnız sahibində statusla görünür. Qərar və
onun vaxtı saxlanılır. Bu versiyada geri yayımlama düyməsi yoxdur.

İstanbul kataloqu: "toyuq doner" axtar, nümunə satıcı profilini aç və
"Qiymətləri müqayisə et" düyməsini seç. Eyni kateqoriyada, eyni ad və vahid
üzrə təkliflər ucuzdan bahaya göstərilir. Nümunə qiymətlər, rayonlar və iş
saatları real deyil. Onlar sınaq hesablarının yaratdığı elanlarla
qarışdırılmır. Vahidi olmayan köhnə elanlar qiymət müqayisəsinə girmir.
Mənbə: 0.5 sınaq paketi + əvvəlki Work demosunun sənədləşdirilmiş axını;
Work deposunun öz faylları bu paketdə birləşdirilməyib.

0.7: GPS yalnız brauzer icazəsi ilə alınır; alıcının mövqeyi serverə
göndərilmir. Satıcı istəyə görə ictimai satış nöqtəsinin koordinatlarını
elana əlavə edir. Məsafə düz xətt üzrə hesablanır, yol məsafəsi deyil.
Xəritə OpenStreetMap-də açılır. GPS localhost və ya HTTPS tələb edir.
Nümunə elanların məsafəsi şərtidir və GPS aktiv olduqda göstərilmir.
Canlı cihaz GPS testi və internetdə yayımlama aparılmayıb.
