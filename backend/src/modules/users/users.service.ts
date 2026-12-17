import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import type { Role } from '../../common/constants';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  findById(id: string) {
    return this.repo.findOneBy({ id });
  }

  findByUsername(username: string, withPassword = false) {
    if (!withPassword) return this.repo.findOneBy({ username });
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.username = :username', { username })
      .getOne();
  }

  create(username: string, passwordHash: string) {
    return this.repo.save(this.repo.create({ username, passwordHash, role: 'user' }));
  }

  async setRole(username: string, role: Role): Promise<boolean> {
    const res = await this.repo.update({ username: username.toLowerCase() }, { role });
    return !!res.affected;
  }
}
