import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { AuthUser } from '../../common/current-user.decorator';
import { NotificationsService } from '../notifications/notifications.service';
import { OffersService } from '../offers/offers.service';

@Injectable()
export class RatingsService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly offers: OffersService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Rəylər ictimaidir; rəy yazanın yalnız hesab adı göstərilir. */
  async list(offerId: string, viewer?: AuthUser) {
    const offer = await this.offers.visibleOrFail(offerId, viewer);
    const rows: Array<Record<string, unknown>> = await this.ds.query(
      `SELECT r.id, r.stars, r.text, r.updated_at AS "updatedAt", u.username AS author, (r.user_id = $2) AS mine
       FROM ratings r JOIN users u ON u.id = r.user_id
       WHERE r.offer_id = $1 ORDER BY r.updated_at DESC LIMIT 100`, [offerId, viewer?.id ?? null]);
    return {
      avg: offer.ratingCount ? Math.round((offer.ratingSum / offer.ratingCount) * 10) / 10 : null,
      count: offer.ratingCount,
      items: rows.map((r) => ({ ...r, id: String(r.id) })),
    };
  }

  /** Bir istifadəçi bir elana bir rəy yazır; təkrar göndəriş köhnəsini yeniləyir. */
  async rate(offerId: string, user: AuthUser, stars: number, text: string) {
    const offer = await this.offers.visibleOrFail(offerId, user);
    if (offer.state !== 'approved' || offer.hiddenAt) throw new NotFoundException('Elan tapılmadı.');
    if (offer.ownerId === user.id) throw new ForbiddenException('Öz elanını qiymətləndirə bilməzsən.');
    await this.ds.transaction(async (m) => {
      await m.query(
        `INSERT INTO ratings(offer_id, user_id, stars, text) VALUES($1,$2,$3,$4)
         ON CONFLICT (offer_id, user_id) DO UPDATE SET stars = EXCLUDED.stars, text = EXCLUDED.text, updated_at = now()`,
        [offerId, user.id, stars, text]);
      await this.recompute(m, offerId);
      await this.notifications.notify(offer.ownerId, 'rating_new',
        { offerId, offerName: offer.name, stars, author: user.username }, m);
    });
    return this.list(offerId, user);
  }

  /** Rəyi müəllifi və ya moderator silə bilər. */
  async remove(offerId: string, ratingId: string, user: AuthUser, moderator: boolean) {
    await this.ds.transaction(async (m) => {
      const res = await m.queryRunner!.query(
        'DELETE FROM ratings WHERE id = $1 AND offer_id = $2 AND (user_id = $3 OR $4)',
        [ratingId, offerId, user.id, moderator], true);
      if (!res.affected) throw new NotFoundException('Rəy tapılmadı.');
      await this.recompute(m, offerId);
    });
  }

  private async recompute(m: EntityManager, offerId: string) {
    await m.query(
      `UPDATE offers SET rating_sum = s.sum, rating_count = s.cnt
       FROM (SELECT COALESCE(sum(stars), 0)::int AS sum, count(*)::int AS cnt FROM ratings WHERE offer_id = $1) s
       WHERE id = $1`, [offerId]);
  }
}
