import { INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { json } from 'express';
import helmet from 'helmet';
import { readConfig } from './config/env';
import { HttpExceptionFilter } from './common/http-exception.filter';
import { llmsTxt } from './common/llms';

/** main.ts və e2e testləri eyni konfiqurasiyanı istifadə edir. */
export function configureApp(app: INestApplication) {
  const config = readConfig();
  app.setGlobalPrefix('api');
  app.getHttpAdapter().get('/llms.txt', llmsTxt);
  app.use(json({ limit: '1600kb' }));
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        // Xəritə plitələri (CARTO / OpenStreetMap) və Google ilə giriş (Google Identity Services).
        imgSrc: ["'self'", 'data:', 'blob:', 'https://*.basemaps.cartocdn.com', 'https://*.googleusercontent.com'],
        connectSrc: ["'self'", 'https://accounts.google.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://accounts.google.com'],
        scriptSrc: ["'self'", 'https://accounts.google.com'],
        frameSrc: ['https://accounts.google.com'],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  app.enableCors({
    origin: config.corsOrigins === '*' ? true : config.corsOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept-Language', 'Mcp-Protocol-Version', 'Mcp-Session-Id'],
    maxAge: 600,
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: false, transform: true }));
  app.useGlobalFilters(new HttpExceptionFilter());

  const doc = new DocumentBuilder()
    .setTitle('Vadolli API')
    .setDescription('Yaxınlıqdakı məhsul və xidmətlər: elanlar, qiymət müqayisəsi, şikayət və moderasiya.')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));
  return config;
}
