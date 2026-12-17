import { NotFoundException, ParseUUIDPipe } from '@nestjs/common';

/** Yanlış formatlı ID üçün 400 əvəzinə 404 qaytarır (mövcudluq barədə məlumat sızmır). */
export const UuidParam = new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException('Elan tapılmadı.') });
