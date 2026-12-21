import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class RateOfferDto {
  @ApiProperty({ minimum: 1, maximum: 5 })
  @IsInt({ message: 'Ulduz sayını seç (1–5).' }) @Min(1, { message: 'Ulduz sayını seç (1–5).' }) @Max(5, { message: 'Ulduz sayını seç (1–5).' })
  stars: number;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Rəy mətn olmalıdır.' })
  @MaxLength(500, { message: 'Rəy maksimum 500 simvol ola bilər.' })
  text?: string;
}
