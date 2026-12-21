import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AuthUser } from '../../common/current-user.decorator';
import type { Role } from '../../common/constants';

@Injectable()
export class AdminService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  /** E-poçt və sosial ID-lər qaytarılmır: admin paneli üçün hesab adı kifayətdir. */
  async users(q: string) {
    const term = q.trim().toLowerCase().replace(/[%_\\]/g, '');
    return this.ds.query(
      `SELECT u.id, u.username, u.display_name AS "displayName", u.role, u.created_at AS "createdAt",
              (SELECT count(*)::int FROM offers o WHERE o.owner_id = u.id) AS offers
       FROM users u WHERE ($1 = '' OR u.username LIKE '%' || $1 || '%')
       ORDER BY u.created_at DESC LIMIT 100`, [term]);
  }

  async setRole(id: string, role: Role, admin: AuthUser) {
    if (id === admin.id) throw new BadRequestException('Öz rolunu dəyişə bilməzsən.');
    const res = await this.ds.createQueryBuilder().update('users').set({ role }).where('id = :id', { id }).execute();
    if (!res.affected) throw new NotFoundException('İstifadəçi tapılmadı.');
    return { id, role };
  }

  async stats() {
    const [row] = await this.ds.query(`
      SELECT
        (SELECT count(*)::int FROM users) AS users,
        (SELECT count(*)::int FROM users WHERE created_at > now() - interval '7 days') AS "usersWeek",
        (SELECT count(*)::int FROM offers WHERE owner_id IS NOT NULL) AS offers,
        (SELECT count(*)::int FROM offers WHERE owner_id IS NULL) AS "testOffers",
        (SELECT count(*)::int FROM offers WHERE state = 'pending') AS pending,
        (SELECT count(*)::int FROM reports WHERE status = 'open') AS "openReports",
        (SELECT count(*)::int FROM requests) AS requests,
        (SELECT count(*)::int FROM requests WHERE status = 'accepted') AS "acceptedRequests",
        (SELECT count(*)::int FROM ratings) AS ratings`);
    const byCategory = await this.ds.query(`
      SELECT c.slug, c.name, count(o.id)::int AS n FROM categories c
      LEFT JOIN offers o ON o.category = c.slug AND o.state = 'approved' AND o.hidden_at IS NULL
      WHERE c.active GROUP BY c.slug, c.name, c.sort_order ORDER BY c.sort_order`);
    return { ...row, byCategory };
  }
}
