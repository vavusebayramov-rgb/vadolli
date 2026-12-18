/** Fəaliyyət növləri və qiymət vahidləri. Yeni dəyər əlavə etmək üçün həm burada, həm də migrasiyada CHECK-i yenilə. */
export const KINDS = ['Sabit', 'Səyyar', 'Fərdi', 'Evdən'] as const;
export type Kind = (typeof KINDS)[number];

export const UNITS = ['', 'porsiya', 'ədəd', 'kq', 'litr', 'xidmət', 'gecə', 'gün', 'ay', 'saat', 'nəfər', 'bilet', 'paket', 'km'] as const;
export type Unit = (typeof UNITS)[number];

export const REPORT_CATEGORIES = ['Yanlış məlumat', 'Qayda pozuntusu', 'Digər'] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export const OFFER_STATES = ['pending', 'approved', 'rejected'] as const;
export type OfferState = (typeof OFFER_STATES)[number];

export const ROLES = ['user', 'moderator', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const CURRENCY = 'TRY';
export const MAX_PHOTO_BYTES = 1_048_576;
