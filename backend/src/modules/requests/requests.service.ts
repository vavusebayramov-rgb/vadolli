import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AuthUser } from '../../common/current-user.decorator';
import { NotificationsService } from '../notifications/notifications.service';
import { OffersService } from '../offers/offers.service';
import { CreateRequestDto } from './request.dto';

const SELECT = `
  SELECT r.id, r.offer_id AS "offerId", o.name AS "offerName", o.service AS "offerService",
         o.price::float AS price, o.unit, r.date::text AS date, r.time, r.quantity, r.note, r.contact,
         r.status, r.seller_note AS "sellerNote", c.username AS customer, s.username AS seller,
         r.created_at AS "createdAt", r.updated_at AS "updatedAt"
  FROM requests r JOIN offers o ON o.id = r.offer_id
  JOIN users c ON c.id = r.customer_id JOIN users s ON s.id = r.seller_id`;

@Injectable()
export class RequestsService {
  constructor(
    @InjectDataSource() private readonly ds: DataSource,
    private readonly offers: OffersService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(offerId: string, user: AuthUser, dto: CreateRequestDto) {
    const offer = await this.offers.visibleOrFail(offerId, user);
    if (offer.state !== 'approved' || offer.hiddenAt) throw new NotFoundException('Elan tapılmadı.');
    if (!offer.ownerId) throw new ConflictException('Bu TEST obyektidir: real satıcı yoxdur, sorğu göndərilmir.');
    if (offer.ownerId === user.id) throw new ForbiddenException('Öz elanına sorğu göndərə bilməzsən.');
    if (dto.date && dto.date < new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)) {
      throw new BadRequestException('Keçmiş tarix seçilə bilməz.');
    }
    const [open] = await this.ds.query(
      `SELECT count(*)::int AS n FROM requests WHERE customer_id = $1 AND status = 'new'`, [user.id]);
    if (open.n >= 20) throw new ConflictException('Cavab gözləyən sorğuların çoxdur; əvvəlcə onların cavabını gözlə.');
    const id = await this.ds.transaction(async (m) => {
      const [row] = await m.query(
        `INSERT INTO requests(offer_id, customer_id, seller_id, date, time, quantity, note, contact)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [offerId, user.id, offer.ownerId, dto.date ?? null, dto.time ?? '', dto.quantity ?? 1, dto.note ?? '', dto.contact ?? '']);
      await this.notifications.notify(offer.ownerId, 'request_new',
        { requestId: row.id, offerId, offerName: offer.name, customer: user.username }, m);
      return row.id as string;
    });
    return this.one(id);
  }

  mine(user: AuthUser) {
    return this.ds.query(`${SELECT} WHERE r.customer_id = $1 ORDER BY r.created_at DESC LIMIT 100`, [user.id]);
  }

  incoming(user: AuthUser) {
    return this.ds.query(
      `${SELECT} WHERE r.seller_id = $1 ORDER BY (r.status = 'new') DESC, r.created_at DESC LIMIT 100`, [user.id]);
  }

  /** Satıcı: new → accepted/declined. Müştəri: new/accepted → cancelled. Başqası üçün 404. */
  async setStatus(id: string, user: AuthUser, status: 'accepted' | 'declined' | 'cancelled', note: string) {
    const target = await this.ds.transaction(async (m) => {
      const [r] = await m.query('SELECT * FROM requests WHERE id = $1 FOR UPDATE', [id]);
      if (!r || (r.seller_id !== user.id && r.customer_id !== user.id)) throw new NotFoundException('Sorğu tapılmadı.');
      const bySeller = status !== 'cancelled';
      if (bySeller ? r.seller_id !== user.id : r.customer_id !== user.id) {
        throw new ForbiddenException('Bu əməliyyatı yalnız qarşı tərəf edə bilər.');
      }
      const allowed = bySeller ? r.status === 'new' : r.status === 'new' || r.status === 'accepted';
      if (!allowed) throw new ConflictException('Sorğunun statusu artıq dəyişib.');
      await m.query(
        `UPDATE requests SET status = $2, seller_note = CASE WHEN $4 THEN $3 ELSE seller_note END, updated_at = now() WHERE id = $1`,
        [id, status, note, bySeller]);
      const [o] = await m.query('SELECT name FROM offers WHERE id = $1', [r.offer_id]);
      await this.notifications.notify(bySeller ? r.customer_id : r.seller_id, 'request_status',
        { requestId: id, offerId: r.offer_id, offerName: o?.name ?? '', status, by: user.username }, m);
      return id;
    });
    return this.one(target);
  }

  private async one(id: string) {
    const [row] = await this.ds.query(`${SELECT} WHERE r.id = $1`, [id]);
    return row;
  }
}
