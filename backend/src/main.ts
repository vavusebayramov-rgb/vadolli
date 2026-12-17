import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';
import { readConfig } from './config/env';

async function main() {
  readConfig(); // konfiqurasiya xətasını Nest başlamazdan əvvəl aydın mesajla göstər
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const config = configureApp(app);
  app.enableShutdownHooks();
  await app.listen(config.port, '0.0.0.0');
  Logger.log(`Vadolli API: http://localhost:${config.port}/api  ·  Sənədlər: /api/docs`, 'Bootstrap');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
