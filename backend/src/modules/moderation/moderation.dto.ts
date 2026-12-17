import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class OfferDecisionDto {
  @ApiProperty({ enum: ['approved', 'rejected'] })
  @IsIn(['approved', 'rejected'], { message: 'Qərarı seç.' })
  decision: 'approved' | 'rejected';

  @ApiPropertyOptional({ maxLength: 250, description: 'İmtina üçün məcburidir' })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'İmtina səbəbi mətn olmalıdır.' })
  @MaxLength(250, { message: 'Səbəb maksimum 250 simvol ola bilər.' })
  reason?: string;
}

export class ReportDecisionDto {
  @ApiProperty({ enum: ['dismiss', 'hide'] })
  @IsIn(['dismiss', 'hide'], { message: 'Qərarı seç.' })
  decision: 'dismiss' | 'hide';
}
