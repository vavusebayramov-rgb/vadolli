import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { Repository } from 'typeorm';
import { AppSetting } from './app-setting.entity';

@Injectable()
export class SettingsService {
  constructor(@InjectRepository(AppSetting) private readonly repo: Repository<AppSetting>) {}

  async get(key: string): Promise<string | null> {
    return (await this.repo.findOneBy({ key }))?.value ?? null;
  }

  /** Dəyər yoxdursa yaradır; paralel işə salınmada da tək dəyər qalır. */
  async getOrCreate(key: string, factory: () => string): Promise<string> {
    await this.repo
      .createQueryBuilder()
      .insert()
      .values({ key, value: factory() })
      .orIgnore()
      .execute();
    return (await this.get(key))!;
  }

  /** JWT_SECRET verilməyibsə, açar bazada bir dəfə yaradılır: .env-də yalnız DATABASE_URL kifayətdir. */
  jwtSecret(fromEnv?: string): Promise<string> {
    if (fromEnv) return Promise.resolve(fromEnv);
    return this.getOrCreate('jwt_secret', () => randomBytes(48).toString('base64url'));
  }
}
