import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  @Get()
  async check() {
    try {
      await this.ds.query('SELECT 1');
      return { status: 'ok', database: 'up', version: process.env.npm_package_version ?? '1.0.0' };
    } catch {
      throw new ServiceUnavailableException('Baza əlçatan deyil.');
    }
  }
}
