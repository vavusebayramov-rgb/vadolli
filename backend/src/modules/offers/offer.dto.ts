import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength, ValidateIf,
} from 'class-validator';
import { KINDS, REPORT_CATEGORIES, UNITS } from '../../common/constants';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const emptyToNull = ({ value }: { value: unknown }) => (value === '' || value === undefined ? null : value);

export class CreateOfferDto {
  @ApiProperty({ maxLength: 80, example: 'Beşiktaş dönərçisi' })
  @Transform(trim) @IsString() @MinLength(1, { message: 'Obyekt və ya satıcı adını yaz.' })
  @MaxLength(80, { message: 'Ad maksimum 80 simvol ola bilər.' })
  name: string;

  @ApiProperty({ example: 'yemek', description: 'GET /api/meta → categories[].slug' })
  @IsString({ message: 'Kateqoriyanı seç.' })
  category: string;

  @ApiPropertyOptional({ example: 'doner', description: 'GET /api/meta → catalog[].groups[].slug' })
  @IsOptional() @IsString() @Matches(/^[a-z_]{0,40}$/, { message: 'Qrupu yoxla.' })
  sub?: string;

  @ApiProperty({ maxLength: 120, example: 'Toyuq dönər' })
  @Transform(trim) @IsString() @MinLength(1, { message: 'Məhsul və ya xidməti yaz.' })
  @MaxLength(120, { message: 'Məhsul/xidmət maksimum 120 simvol ola bilər.' })
  service: string;

  @ApiProperty({ example: 79.5 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false }, { message: 'Qiyməti yoxla.' })
  @Min(0, { message: 'Qiyməti yoxla.' }) @Max(1_000_000, { message: 'Qiyməti yoxla.' })
  price: number;

  @ApiPropertyOptional({ enum: UNITS, default: '' })
  @IsOptional() @IsIn(UNITS as unknown as string[], { message: 'Qiymət vahidini yoxla.' })
  unit?: (typeof UNITS)[number];

  @ApiProperty({ maxLength: 160, example: 'Beşiktaş, Çarşı' })
  @Transform(trim) @IsString() @MinLength(1, { message: 'Ünvan və ya satış ərazisini yaz.' })
  @MaxLength(160, { message: 'Ünvan maksimum 160 simvol ola bilər.' })
  area: string;

  @ApiProperty({ enum: KINDS })
  @IsIn(KINDS as unknown as string[], { message: 'Fəaliyyət növünü yoxla.' })
  kind: (typeof KINDS)[number];

  @ApiPropertyOptional({ maxLength: 100, example: '09:00–21:00' })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(100, { message: 'İş saatları maksimum 100 simvol ola bilər.' })
  hours?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(500, { message: 'Əlavə məlumat maksimum 500 simvol ola bilər.' })
  notes?: string;

  @ApiPropertyOptional({ nullable: true, example: 41.043 })
  @Transform(emptyToNull) @ValidateIf((o) => o.lat != null || o.lon != null)
  @Type(() => Number) @IsNumber({}, { message: 'Məkan koordinatlarını yoxla.' })
  @Min(-90, { message: 'Məkan koordinatlarını yoxla.' }) @Max(90, { message: 'Məkan koordinatlarını yoxla.' })
  lat?: number | null;

  @ApiPropertyOptional({ nullable: true, example: 29.006 })
  @Transform(emptyToNull) @ValidateIf((o) => o.lat != null || o.lon != null)
  @Type(() => Number) @IsNumber({}, { message: 'Məkan koordinatlarını yoxla.' })
  @Min(-180, { message: 'Məkan koordinatlarını yoxla.' }) @Max(180, { message: 'Məkan koordinatlarını yoxla.' })
  lon?: number | null;

  @ApiPropertyOptional({ example: '+90 532 000 00 00' })
  @IsOptional() @Transform(trim) @IsString() @Matches(/^[+0-9 ()-]{0,24}$/, { message: 'Telefon nömrəsini yoxla.' })
  phone?: string;

  @ApiPropertyOptional({ example: '+90 532 000 00 00' })
  @IsOptional() @Transform(trim) @IsString() @Matches(/^[+0-9 ()-]{0,24}$/, { message: 'WhatsApp nömrəsini yoxla.' })
  whatsapp?: string;

  @ApiPropertyOptional({ example: 'https://example.com' })
  @IsOptional() @Transform(trim) @IsString() @Matches(/^(|https:\/\/[^ ]{3,200})$/, { message: 'Sayt ünvanı https:// ilə başlamalıdır.' })
  website?: string;

  @ApiProperty({ description: 'data:image/(png|jpeg|webp|gif);base64,… — maksimum 1 MB' })
  @IsString({ message: 'PNG, JPEG, GIF və ya WebP şəkli seç.' })
  @Matches(/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/, { message: 'PNG, JPEG, GIF və ya WebP şəkli seç.' })
  photo: string;
}

/** Redaktə: bütün sahələr istəyə görədir; şəkil verilməsə köhnəsi qalır. Elan yenidən yoxlamaya düşür. */
export class UpdateOfferDto extends PartialType(CreateOfferDto) {}

export class ListOffersQuery {
  @ApiPropertyOptional({ description: 'Axtarış: "shalvar qisaltma", "toyuq doner"' })
  @IsOptional() @IsString() @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ example: 'yemek' })
  @IsOptional() @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'doner' })
  @IsOptional() @IsString() @Matches(/^[a-z_]{1,40}$/)
  sub?: string;

  @ApiPropertyOptional({ enum: KINDS })
  @IsOptional() @IsIn(KINDS as unknown as string[], { message: 'Fəaliyyət növünü yoxla.' })
  kind?: string;

  @ApiPropertyOptional({
    example: '40.99,28.95,41.03,29.01',
    description: 'Xəritə pəncərəsi: minLat,minLon,maxLat,maxLon. Müştəri onu ~1 km-ə yuvarlaqlaşdırır (dəqiq mövqe göndərilmir).',
  })
  @IsOptional() @Matches(/^-?\d{1,2}(\.\d{1,4})?,-?\d{1,3}(\.\d{1,4})?,-?\d{1,2}(\.\d{1,4})?,-?\d{1,3}(\.\d{1,4})?$/, { message: 'Xəritə pəncərəsini yoxla.' })
  bbox?: string;

  @ApiPropertyOptional({ description: 'Yalnız indi açıq olanlar (İstanbul vaxtı ilə)' })
  @IsOptional() @Transform(({ value }) => value === true || value === 'true' || value === '1') @IsBoolean()
  openNow?: boolean;

  @ApiPropertyOptional({ description: 'Satıcının hesab adı (profil səhifəsi)' })
  @IsOptional() @Matches(/^[a-z0-9_]{3,24}$/)
  seller?: string;

  @ApiPropertyOptional()
  @IsOptional() @Type(() => Number) @IsNumber({}, { message: 'Maksimum qiyməti yoxla.' }) @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional({ enum: ['recent', 'price'], default: 'recent' })
  @IsOptional() @IsIn(['recent', 'price'])
  sort?: 'recent' | 'price';

  @ApiPropertyOptional({ default: 100, maximum: 500, description: 'Xəritə üçün 500-ə qədər' })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(500)
  limit?: number;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0)
  offset?: number;
}

export class CreateReportDto {
  @ApiProperty({ enum: REPORT_CATEGORIES })
  @IsIn(REPORT_CATEGORIES as unknown as string[], { message: 'Şikayət səbəbini seç.' })
  category: (typeof REPORT_CATEGORIES)[number];

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(500, { message: 'İzahat maksimum 500 simvol ola bilər.' })
  detail?: string;
}
