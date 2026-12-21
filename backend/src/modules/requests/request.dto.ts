import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** Rezervasiya / sifariş sorğusu. Ödəniş tətbiqdə deyil, yerində edilir. */
export class CreateRequestDto {
  @ApiPropertyOptional({ example: '2026-12-24', description: 'Gün (YYYY-MM-DD), istəyə görə' })
  @IsOptional() @Matches(/^20[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/, { message: 'Tarixi yoxla.' })
  date?: string;

  @ApiPropertyOptional({ example: '19:30' })
  @IsOptional() @Matches(/^(|([01][0-9]|2[0-3]):[0-5][0-9])$/, { message: 'Saatı yoxla (SS:DD).' })
  time?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 1 })
  @IsOptional() @IsInt({ message: 'Sayı yoxla (1–100).' }) @Min(1, { message: 'Sayı yoxla (1–100).' }) @Max(100, { message: 'Sayı yoxla (1–100).' })
  quantity?: number;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(500, { message: 'Qeyd maksimum 500 simvol ola bilər.' })
  note?: string;

  @ApiPropertyOptional({ maxLength: 100, description: 'Telefon, WhatsApp və ya otel adı — yalnız satıcı görür' })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(100, { message: 'Əlaqə maksimum 100 simvol ola bilər.' })
  contact?: string;
}

export class RequestStatusDto {
  @ApiProperty({ enum: ['accepted', 'declined', 'cancelled'] })
  @IsIn(['accepted', 'declined', 'cancelled'], { message: 'Statusu seç.' })
  status: 'accepted' | 'declined' | 'cancelled';

  @ApiPropertyOptional({ maxLength: 250 })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(250, { message: 'Qeyd maksimum 250 simvol ola bilər.' })
  note?: string;
}
