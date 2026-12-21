/**
 * Server mesajlarının tərcüməsi. Açar — Azərbaycan mətni (kodda yazılan), dəyər — [en, tr, ru].
 * Müştəri `Accept-Language: en|tr|ru|az` göndərir; HttpExceptionFilter mesajı tərcümə edir.
 * Yeni mesaj əlavə edəndə buraya da yaz (unit test yoxlayır ki, tərcüməsiz mesaj qalmasın).
 */
export const LANGS = ['az', 'en', 'tr', 'ru'] as const;
export type Lang = (typeof LANGS)[number];

const M: Record<string, [string, string, string]> = {
  '3–24 simvolluq hesab adı seç (hərf, rəqəm, _).': ['Choose a 3–24 character username (letters, digits, _).', '3–24 karakterlik bir kullanıcı adı seç (harf, rakam, _).', 'Выберите имя пользователя из 3–24 символов (буквы, цифры, _).'],
  'Ad maksimum 80 simvol ola bilər.': ['Name can be at most 80 characters.', 'Ad en fazla 80 karakter olabilir.', 'Название — не более 80 символов.'],
  'Baza əlçatan deyil.': ['Database is unavailable.', 'Veritabanına ulaşılamıyor.', 'База данных недоступна.'],
  'Bu bölmə yalnız moderatorlar üçündür.': ['This section is for moderators only.', 'Bu bölüm yalnızca moderatörler içindir.', 'Этот раздел только для модераторов.'],
  'Bu bölmə yalnız adminlər üçündür.': ['This section is for admins only.', 'Bu bölüm yalnızca yöneticiler içindir.', 'Этот раздел только для администраторов.'],
  'Bu elanla bağlı açıq şikayətin artıq var.': ['You already have an open report on this listing.', 'Bu ilanla ilgili açık bir şikayetin zaten var.', 'У вас уже есть открытая жалоба на это объявление.'],
  'Bu hesab adı artıq istifadə olunur.': ['This username is already taken.', 'Bu kullanıcı adı zaten kullanılıyor.', 'Это имя пользователя уже занято.'],
  'Elan gözləmədə deyil və ya bu elana qərar verə bilməzsən.': ['The listing is not pending or you cannot decide on it.', 'İlan beklemede değil ya da bu ilan için karar veremezsin.', 'Объявление не ожидает проверки или вы не можете по нему решать.'],
  'Elan tapılmadı.': ['Listing not found.', 'İlan bulunamadı.', 'Объявление не найдено.'],
  'Fəaliyyət növünü yoxla.': ['Check the business type.', 'Faaliyet türünü kontrol et.', 'Проверьте тип деятельности.'],
  'Giriş token-i tələb olunur.': ['A sign-in token is required.', 'Giriş belirteci gerekli.', 'Требуется токен входа.'],
  'Giriş token-i yanlışdır.': ['Invalid sign-in token.', 'Giriş belirteci geçersiz.', 'Неверный токен входа.'],
  'Giriş təsdiqlənmədi. Yenidən cəhd et.': ['Sign-in could not be verified. Try again.', 'Giriş doğrulanamadı. Tekrar dene.', 'Вход не подтверждён. Попробуйте ещё раз.'],
  'Hesab adı və ya şifrə yanlışdır.': ['Wrong username or password.', 'Kullanıcı adı veya şifre hatalı.', 'Неверное имя пользователя или пароль.'],
  'Hesab adı və şifrə tələb olunur.': ['Username and password are required.', 'Kullanıcı adı ve şifre gerekli.', 'Требуются имя пользователя и пароль.'],
  'Hesab yaradıla bilmədi. Yenidən cəhd et.': ['Could not create the account. Try again.', 'Hesap oluşturulamadı. Tekrar dene.', 'Не удалось создать аккаунт. Попробуйте ещё раз.'],
  'Kateqoriyanı seç.': ['Choose a category.', 'Kategori seç.', 'Выберите категорию.'],
  'Maksimum qiyməti yoxla.': ['Check the maximum price.', 'Azami fiyatı kontrol et.', 'Проверьте максимальную цену.'],
  'Məhsul və ya xidməti yaz.': ['Enter the product or service.', 'Ürün veya hizmeti yaz.', 'Укажите товар или услугу.'],
  'Məhsul/xidmət maksimum 120 simvol ola bilər.': ['Product/service can be at most 120 characters.', 'Ürün/hizmet en fazla 120 karakter olabilir.', 'Товар/услуга — не более 120 символов.'],
  'Məkan koordinatlarını yoxla.': ['Check the location coordinates.', 'Konum koordinatlarını kontrol et.', 'Проверьте координаты.'],
  'Obyekt və ya satıcı adını yaz.': ['Enter the business or seller name.', 'İşletme veya satıcı adını yaz.', 'Укажите название заведения или продавца.'],
  'PNG, JPEG, GIF və ya WebP şəkli seç.': ['Choose a PNG, JPEG, GIF or WebP image.', 'PNG, JPEG, GIF veya WebP görsel seç.', 'Выберите изображение PNG, JPEG, GIF или WebP.'],
  'Qiymət vahidi göstərilməyən elan müqayisə edilmir.': ['Listings without a price unit cannot be compared.', 'Fiyat birimi olmayan ilanlar karşılaştırılamaz.', 'Объявления без единицы цены нельзя сравнить.'],
  'Qiymət vahidini yoxla.': ['Check the price unit.', 'Fiyat birimini kontrol et.', 'Проверьте единицу цены.'],
  'Qiyməti yoxla.': ['Check the price.', 'Fiyatı kontrol et.', 'Проверьте цену.'],
  'Qrupu yoxla.': ['Check the group.', 'Grubu kontrol et.', 'Проверьте группу.'],
  'Qərarı seç.': ['Choose a decision.', 'Karar seç.', 'Выберите решение.'],
  'Seçilmiş qrup bu kateqoriyaya aid deyil.': ['The selected group does not belong to this category.', 'Seçilen grup bu kategoriyeye ait değil.', 'Выбранная группа не относится к этой категории.'],
  'Silə biləcəyin belə bir elan tapılmadı.': ['No listing you can delete was found.', 'Silebileceğin böyle bir ilan bulunamadı.', 'Объявление, которое вы можете удалить, не найдено.'],
  'Səbəb maksimum 250 simvol ola bilər.': ['Reason can be at most 250 characters.', 'Sebep en fazla 250 karakter olabilir.', 'Причина — не более 250 символов.'],
  'Öz elanına qərar verə bilməzsən.': ['You cannot decide on your own listing.', 'Kendi ilanın için karar veremezsin.', 'Нельзя принимать решение по своему объявлению.'],
  'Ünvan maksimum 160 simvol ola bilər.': ['Address can be at most 160 characters.', 'Adres en fazla 160 karakter olabilir.', 'Адрес — не более 160 символов.'],
  'Ünvan və ya satış ərazisini yaz.': ['Enter the address or sales area.', 'Adres veya satış bölgesini yaz.', 'Укажите адрес или район продаж.'],
  'İmtina səbəbi məcburidir.': ['A rejection reason is required.', 'Ret sebebi zorunludur.', 'Укажите причину отказа.'],
  'İmtina səbəbi mətn olmalıdır.': ['The rejection reason must be text.', 'Ret sebebi metin olmalıdır.', 'Причина отказа должна быть текстом.'],
  'İzahat maksimum 500 simvol ola bilər.': ['Details can be at most 500 characters.', 'Açıklama en fazla 500 karakter olabilir.', 'Пояснение — не более 500 символов.'],
  'İş saatları maksimum 100 simvol ola bilər.': ['Opening hours can be at most 100 characters.', 'Çalışma saatleri en fazla 100 karakter olabilir.', 'Часы работы — не более 100 символов.'],
  'Şifrə ən azı 12 simvol olmalıdır.': ['Password must be at least 12 characters.', 'Şifre en az 12 karakter olmalıdır.', 'Пароль должен быть не короче 12 символов.'],
  'Şikayət artıq açıq deyil və ya bu elana qərar verə bilməzsən.': ['The report is no longer open or you cannot decide on it.', 'Şikayet artık açık değil ya da bu ilan için karar veremezsin.', 'Жалоба уже закрыта или вы не можете по ней решать.'],
  'Şikayət edilə bilən belə bir elan yoxdur.': ['There is no such listing that can be reported.', 'Şikayet edilebilecek böyle bir ilan yok.', 'Такого объявления для жалобы нет.'],
  'Şikayət səbəbini seç.': ['Choose a report reason.', 'Şikayet sebebini seç.', 'Выберите причину жалобы.'],
  'Şikayət tapılmadı.': ['Report not found.', 'Şikayet bulunamadı.', 'Жалоба не найдена.'],
  'Şəkil etibarsızdır və ya 1 MB həddini keçir.': ['The image is invalid or exceeds 1 MB.', 'Görsel geçersiz veya 1 MB sınırını aşıyor.', 'Изображение недопустимо или больше 1 МБ.'],
  'Şəkil tapılmadı.': ['Image not found.', 'Görsel bulunamadı.', 'Изображение не найдено.'],
  'Əlavə məlumat maksimum 500 simvol ola bilər.': ['Additional info can be at most 500 characters.', 'Ek bilgi en fazla 500 karakter olabilir.', 'Доп. информация — не более 500 символов.'],
  'Əvvəl hesabına daxil ol.': ['Please sign in first.', 'Önce hesabına giriş yap.', 'Сначала войдите в аккаунт.'],
  'Elan əlavə etmək üçün hesabına daxil ol.': ['Sign in to add a listing.', 'İlan eklemek için giriş yap.', 'Войдите, чтобы добавить объявление.'],
  'Şikayət üçün hesabına daxil ol.': ['Sign in to report.', 'Şikayet etmek için giriş yap.', 'Войдите, чтобы пожаловаться.'],
  'Serverdə gözlənilməz xəta baş verdi.': ['An unexpected server error occurred.', 'Sunucuda beklenmeyen bir hata oluştu.', 'На сервере произошла непредвиденная ошибка.'],
  'Çox sayda sorğu. Bir az sonra yenidən cəhd et.': ['Too many requests. Try again shortly.', 'Çok fazla istek. Biraz sonra tekrar dene.', 'Слишком много запросов. Попробуйте чуть позже.'],
  'Göndərilən məlumat çox böyükdür.': ['The request is too large.', 'Gönderilen veri çok büyük.', 'Слишком большой запрос.'],
  'Google ilə giriş hələ qoşulmayıb (serverdə GOOGLE_CLIENT_IDS yoxdur).': ['Google sign-in is not configured yet (GOOGLE_CLIENT_IDS missing on the server).', 'Google ile giriş henüz yapılandırılmadı (sunucuda GOOGLE_CLIENT_IDS yok).', 'Вход через Google ещё не настроен (нет GOOGLE_CLIENT_IDS на сервере).'],
  'Apple ilə giriş hələ qoşulmayıb (serverdə APPLE_CLIENT_IDS yoxdur).': ['Apple sign-in is not configured yet (APPLE_CLIENT_IDS missing on the server).', 'Apple ile giriş henüz yapılandırılmadı (sunucuda APPLE_CLIENT_IDS yok).', 'Вход через Apple ещё не настроен (нет APPLE_CLIENT_IDS на сервере).'],
  'İstifadəçi tapılmadı.': ['User not found.', 'Kullanıcı bulunamadı.', 'Пользователь не найден.'],
  'Rolu seç.': ['Choose a role.', 'Rol seç.', 'Выберите роль.'],
  'Öz rolunu dəyişə bilməzsən.': ['You cannot change your own role.', 'Kendi rolünü değiştiremezsin.', 'Нельзя изменить собственную роль.'],
  'Sorğunu yaz və ya de.': ['Type or say your request.', 'İsteğini yaz veya söyle.', 'Напишите или произнесите запрос.'],
  'Sorğu maksimum 300 simvol ola bilər.': ['The request can be at most 300 characters.', 'İstek en fazla 300 karakter olabilir.', 'Запрос может содержать не более 300 символов.'],
  'Ulduz sayını seç (1–5).': ['Choose 1–5 stars.', 'Yıldız sayısını seç (1–5).', 'Выберите от 1 до 5 звёзд.'],
  'Rəy mətn olmalıdır.': ['The review must be text.', 'Yorum metin olmalı.', 'Отзыв должен быть текстом.'],
  'Rəy maksimum 500 simvol ola bilər.': ['The review can be at most 500 characters.', 'Yorum en fazla 500 karakter olabilir.', 'Отзыв может содержать не более 500 символов.'],
  'Rəy tapılmadı.': ['Review not found.', 'Yorum bulunamadı.', 'Отзыв не найден.'],
  'Qiymətləndirmək üçün hesabına daxil ol.': ['Sign in to rate.', 'Puan vermek için giriş yap.', 'Войдите, чтобы поставить оценку.'],
  'Öz elanını qiymətləndirə bilməzsən.': ['You cannot rate your own listing.', 'Kendi ilanına puan veremezsin.', 'Нельзя оценивать собственное объявление.'],
  'Tarixi yoxla.': ['Check the date.', 'Tarihi kontrol et.', 'Проверьте дату.'],
  'Saatı yoxla (SS:DD).': ['Check the time (HH:MM).', 'Saati kontrol et (SS:DD).', 'Проверьте время (ЧЧ:ММ).'],
  'Sayı yoxla (1–100).': ['Check the quantity (1–100).', 'Adedi kontrol et (1–100).', 'Проверьте количество (1–100).'],
  'Qeyd maksimum 500 simvol ola bilər.': ['The note can be at most 500 characters.', 'Not en fazla 500 karakter olabilir.', 'Заметка может содержать не более 500 символов.'],
  'Əlaqə maksimum 100 simvol ola bilər.': ['Contact can be at most 100 characters.', 'İletişim en fazla 100 karakter olabilir.', 'Контакт может содержать не более 100 символов.'],
  'Statusu seç.': ['Choose a status.', 'Durumu seç.', 'Выберите статус.'],
  'Qeyd maksimum 250 simvol ola bilər.': ['The note can be at most 250 characters.', 'Not en fazla 250 karakter olabilir.', 'Заметка может содержать не более 250 символов.'],
  'Sorğu tapılmadı.': ['Request not found.', 'Talep bulunamadı.', 'Запрос не найден.'],
  'Sorğu göndərmək üçün hesabına daxil ol.': ['Sign in to send a request.', 'Talep göndermek için giriş yap.', 'Войдите, чтобы отправить запрос.'],
  'Bu TEST obyektidir: real satıcı yoxdur, sorğu göndərilmir.': ['This is a TEST listing: there is no real seller, so requests cannot be sent.', 'Bu bir TEST ilanıdır: gerçek satıcı yok, talep gönderilemez.', 'Это ТЕСТОВОЕ объявление: реального продавца нет, запрос отправить нельзя.'],
  'Öz elanına sorğu göndərə bilməzsən.': ['You cannot send a request to your own listing.', 'Kendi ilanına talep gönderemezsin.', 'Нельзя отправить запрос на собственное объявление.'],
  'Keçmiş tarix seçilə bilməz.': ['A past date cannot be chosen.', 'Geçmiş bir tarih seçilemez.', 'Нельзя выбрать прошедшую дату.'],
  'Cavab gözləyən sorğuların çoxdur; əvvəlcə onların cavabını gözlə.': ['You have too many pending requests; wait for replies first.', 'Yanıt bekleyen çok talebin var; önce yanıtları bekle.', 'У вас слишком много запросов без ответа; дождитесь ответов.'],
  'Bu əməliyyatı yalnız qarşı tərəf edə bilər.': ['Only the other party can do this.', 'Bu işlemi yalnızca karşı taraf yapabilir.', 'Это действие может выполнить только другая сторона.'],
  'Sorğunun statusu artıq dəyişib.': ['The request status has already changed.', 'Talebin durumu zaten değişti.', 'Статус запроса уже изменён.'],
  'Səhifə tapılmadı.': ['Page not found.', 'Sayfa bulunamadı.', 'Страница не найдена.'],
  'Telefon nömrəsini yoxla.': ['Check the phone number.', 'Telefon numarasını kontrol et.', 'Проверьте номер телефона.'],
  'WhatsApp nömrəsini yoxla.': ['Check the WhatsApp number.', 'WhatsApp numarasını kontrol et.', 'Проверьте номер WhatsApp.'],
  'Sayt ünvanı https:// ilə başlamalıdır.': ['The website must start with https://', 'Web sitesi https:// ile başlamalı.', 'Адрес сайта должен начинаться с https://'],
  'Xəritə pəncərəsini yoxla.': ['Check the map bounds.', 'Harita sınırlarını kontrol et.', 'Проверьте границы карты.'],
  'Redaktə edə biləcəyin belə bir elan tapılmadı.': ['No listing you can edit was found.', 'Düzenleyebileceğin böyle bir ilan bulunamadı.', 'Объявление, которое вы можете изменить, не найдено.'],
};

/** Accept-Language başlığından dəstəklənən dil (standart: az). */
export function pickLang(header: string | undefined | null): Lang {
  for (const part of (header ?? '').split(',')) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if ((LANGS as readonly string[]).includes(code)) return code as Lang;
  }
  return 'az';
}

export function translate(message: string, lang: Lang): string {
  if (lang === 'az') return message;
  const t = M[message];
  return t ? t[LANGS.indexOf(lang) - 1] : message;
}

export function addMessages(extra: Record<string, [string, string, string]>) {
  Object.assign(M, extra);
}

export const hasTranslation = (message: string) => message in M;
