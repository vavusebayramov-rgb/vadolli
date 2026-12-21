import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Not, Repository } from 'typeorm';
import { AuthUser } from '../../common/current-user.decorator';
import { Offer } from '../offers/offer.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { OffersService } from '../offers/offers.service';

@Injectable()
export class ModerationService {
  constructor(
    @InjectRepository(Offer) private readonly offers: Repository<Offer>,
    @InjectDataSource() private readonly ds: DataSource,
    private readonly offersService: OffersService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Yoxlama növbəsi: köhnədən yeniyə; moderator öz elanını görmür. */
  async queue(mod: AuthUser) {
    const rows = await this.offers.find({
      where: { state: 'pending', ownerId: Not(mod.id) },
      order: { createdAt: 'ASC' },
      take: 50,
    });
    return this.offersService.views(rows, mod);
  }

  async history() {
    const rows: Array<Record<string, unknown>> = await this.ds.query(
      `SELECT r.id, r.offer_id AS "offerId", r.decision, r.reason, r.reviewed_at AS "reviewedAt",
              u.username AS reviewer, COALESCE(o.name, 'Silinmiş elan') AS "offerName"
       FROM reviews r JOIN users u ON u.id = r.reviewer_id LEFT JOIN offers o ON o.id = r.offer_id
       ORDER BY r.id DESC LIMIT 50`);
    return rows.map((r) => ({ ...r, id: String(r.id) }));
  }

  async decideOffer(id: string, mod: AuthUser, decision: 'approved' | 'rejected', reason: string) {
    return this.ds.transaction(async (m) => {
      const res = await m.queryRunner!.query(
        `UPDATE offers SET state=$2, updated_at=now()
         WHERE id=$1 AND state='pending' AND owner_id IS DISTINCT FROM $3`, [id, decision, mod.id], true);
      if (!res.affected) throw new ConflictException('Elan gözləmədə deyil və ya bu elana qərar verə bilməzsən.');
      await m.query(`INSERT INTO reviews(offer_id, reviewer_id, decision, reason) VALUES($1,$2,$3,$4)`,
        [id, mod.id, decision, reason]);
      const [o] = await m.query('SELECT owner_id, name FROM offers WHERE id = $1', [id]);
      await this.notifications.notify(o?.owner_id, decision === 'approved' ? 'offer_approved' : 'offer_rejected',
        { offerId: id, offerName: o?.name ?? '', reason }, m);
      return { id, state: decision };
    });
  }

  async reports(mod: AuthUser) {
    const rows: Array<Record<string, unknown>> = await this.ds.query(
      `SELECT r.id, r.offer_id AS "offerId", r.category, r.detail, r.status,
              r.created_at AS "createdAt", r.resolved_at AS "resolvedAt",
              COALESCE(o.name, 'Silinmiş elan') AS "offerName", COALESCE(o.service, '') AS "offerService"
       FROM reports r LEFT JOIN offers o ON o.id = r.offer_id
       WHERE r.status <> 'open' OR o.owner_id IS DISTINCT FROM $1
       ORDER BY (r.status = 'open') DESC,
                CASE WHEN r.status = 'open' THEN r.created_at END ASC, r.id DESC
       LIMIT 100`, [mod.id]);
    return rows.map((r) => ({ ...r, id: String(r.id) }));
  }

  /** "hide": elan hamı üçün gizlədilir və həmin elana aid bütün açıq şikayətlər bağlanır. */
  async decideReport(reportId: string, mod: AuthUser, decision: 'dismiss' | 'hide') {
    return this.ds.transaction(async (m) => {
      const [item] = await m.query(
        `SELECT r.offer_id FROM reports r JOIN offers o ON o.id = r.offer_id
         WHERE r.id=$1 AND r.status='open' AND o.state='approved' AND o.hidden_at IS NULL
               AND o.owner_id IS DISTINCT FROM $2
         FOR UPDATE OF r, o`, [reportId, mod.id]);
      if (!item) throw new ConflictException('Şikayət artıq açıq deyil və ya bu elana qərar verə bilməzsən.');
      if (decision === 'hide') {
        await m.query(`UPDATE offers SET hidden_at=now(), hidden_by=$2, updated_at=now() WHERE id=$1`, [item.offer_id, mod.id]);
        await m.query(
          `UPDATE reports SET status='hidden', resolved_at=now(), resolver_id=$2 WHERE offer_id=$1 AND status='open'`,
          [item.offer_id, mod.id]);
      } else {
        await m.query(`UPDATE reports SET status='dismissed', resolved_at=now(), resolver_id=$2 WHERE id=$1`, [reportId, mod.id]);
      }
      return { status: decision === 'hide' ? 'hidden' : 'dismissed' };
    });
  }
}
