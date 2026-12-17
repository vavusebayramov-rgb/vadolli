import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';

/** Bütün xətalar vahid formada qaytarılır: { statusCode, error }. Mesajlar Azərbaycan dilindədir. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('HTTP');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Serverdə gözlənilməz xəta baş verdi.';
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      const raw = typeof body === 'string' ? body : (body as { message?: unknown }).message;
      message = Array.isArray(raw) ? String(raw[0]) : typeof raw === 'string' ? raw : message;
      if (status === 429) message = 'Çox sayda sorğu. Bir az sonra yenidən cəhd et.';
      if (status === 413) message = 'Göndərilən məlumat çox böyükdür.';
    } else if (typeof exception === 'object' && exception && 'type' in exception &&
      (exception as { type: string }).type === 'entity.too.large') {
      status = 413;
      message = 'Göndərilən məlumat çox böyükdür.';
    } else {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }
    res.status(status).json({ statusCode: status, error: message });
  }
}
