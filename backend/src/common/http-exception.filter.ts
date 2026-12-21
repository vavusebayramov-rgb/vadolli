import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { pickLang, translate } from './i18n';

/** Bütün xətalar vahid formada qaytarılır: { statusCode, error }. Mesaj Accept-Language-ə görə tərcümə olunur (az/en/tr/ru). */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('HTTP');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const req = host.switchToHttp().getRequest<Request>();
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
    if (status === 404 && message.startsWith('Cannot ')) message = 'Səhifə tapılmadı.';
    res.status(status).json({ statusCode: status, error: translate(message, pickLang(req?.headers?.['accept-language'])) });
  }
}
