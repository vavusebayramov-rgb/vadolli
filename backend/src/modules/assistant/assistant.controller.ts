import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { AuthUser, CurrentUser } from '../../common/current-user.decorator';
import { AssistantService } from './assistant.service';
import type { Lang } from './parse';

export class ParseDto {
  @ApiProperty({ example: 'Sultanahmetdə 300 liradan ucuz toyuq dönər' })
  @IsString({ message: 'Sorğunu yaz və ya de.' }) @MinLength(1, { message: 'Sorğunu yaz və ya de.' })
  @MaxLength(300, { message: 'Sorğu maksimum 300 simvol ola bilər.' })
  text: string;

  @ApiPropertyOptional({ enum: ['az', 'en', 'tr', 'ru'] })
  @IsOptional() @IsIn(['az', 'en', 'tr', 'ru'])
  lang?: Lang;
}

/** Səsli / sərbəst mətn axtarışı. Səs → mətn çevrilməsi cihazda olur; serverə yalnız mətn gəlir. */
@ApiTags('assistant')
@Controller('assistant')
export class AssistantController {
  constructor(private readonly assistant: AssistantService) {}

  @HttpCode(200)
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @Post('parse')
  parse(@Body() body: ParseDto, @CurrentUser() user?: AuthUser) {
    return this.assistant.parse(body.text, body.lang ?? 'az', user);
  }
}
