import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';

/**
 * Bildiriş növləri. Mətni server yox, müştəri öz dilində qurur (`type` + `data`):
 * beləliklə istifadəçi dili dəyişəndə köhnə bildirişlər də yeni dildə görünür.
 */
export const NOTIFICATION_TYPES = ['offer_approved', 'offer_rejected', 'request_new', 'request_status', 'rating_new'] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

@Injectable()
export class NotificationsService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  /** Tranzaksiya daxilində çağırıla bilər (`m`), əks halda ümumi bağlantı ilə. */
  async notify(userId: string | null | undefined, type: NotificationType, data: Record<string, unknown>, m?: EntityManager) {
    if (!userId) return;
    await (m ?? this.ds.manager).query(
      'INSERT INTO notifications(user_id, type, data) VALUES($1, $2, $3::jsonb)', [userId, type, JSON.stringify(data)]);
  }

  async list(userId: string) {
    const rows: Array<Record<string, unknown>> = await this.ds.query(
      `SELECT id, type, data, created_at AS "createdAt", read_at AS "readAt"
       FROM notifications WHERE user_id = $1 ORDER BY id DESC LIMIT 100`, [userId]);
    const unread = rows.filter((r) => !r.readAt).length;
    return { items: rows.map((r) => ({ ...r, id: String(r.id) })), unread };
  }

  async unread(userId: string) {
    const [row] = await this.ds.query(
      'SELECT count(*)::int AS n FROM notifications WHERE user_id = $1 AND read_at IS NULL', [userId]);
    return { unread: row.n as number };
  }

  async readAll(userId: string) {
    await this.ds.query('UPDATE notifications SET read_at = now() WHERE user_id = $1 AND read_at IS NULL', [userId]);
    return { unread: 0 };
  }
}
