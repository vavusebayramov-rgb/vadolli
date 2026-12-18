import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, SelectQueryBuilder } from 'typeorm';
import { AuthUser, isModerator } from '../../common/current-user.decorator';
import { searchText, searchWords, serviceKey } from '../../common/search';
import { Category } from './category.entity';
import { OfferPhoto } from './offer-photo.entity';
import { Offer } from './offer.entity';
import { CreateOfferDto, ListOffersQuery } from './offer.dto';
import { OfferView, toView } from './offer.view';
import { decodePhoto } from './photo';
import { findGroup } from '../../catalog/catalog';

@Injectable()
export class OffersService {
  constructor(
    @InjectRepository(Offer) private readonly offers: Repository<Offer>,
    @InjectRepository(Category) private readonly categories: Repository<Category>,
    @InjectDataSource() private readonly ds: DataSource,
    private readonly jwt: JwtService,
  ) {}

  // ---------- oxuma ----------

  /** Hamıya açıq siyahı: yalnız təsdiqlənmiş və gizlədilməmiş elanlar. */
  async list(query: ListOffersQuery, viewer?: AuthUser) {
    const qb = this.offers.createQueryBuilder('o')
      .where("o.state = 'approved'")
      .andWhere('o.hidden_at IS NULL');
    this.applyFilters(qb, query);
    qb.orderBy(query.sort === 'price' ? 'o.price' : 'o.created_at', query.sort === 'price' ? 'ASC' : 'DESC')
      .addOrderBy('o.id', 'ASC')
      .take(query.limit ?? 100)
      .skip(query.offset ?? 0);
    const [rows, total] = await qb.getManyAndCount();
    return { items: await this.views(rows, viewer), total };
  }

  /** Sahibin bütün elanları, statusu ilə. */
  async mine(viewer: AuthUser) {
    const rows = await this.offers.find({ where: { ownerId: viewer.id }, order: { createdAt: 'DESC' }, take: 200 });
    return this.views(rows, viewer);
  }

  async findOne(id: string, viewer?: AuthUser): Promise<OfferView> {
    const offer = await this.visibleOrFail(id, viewer);
    return (await this.views([offer], viewer))[0];
  }

  /** Eyni kateqoriya + vahid + xidmət üzrə təsdiqlənmiş təkliflər, ucuzdan bahaya. */
  async compare(id: string, viewer?: AuthUser) {
    const base = await this.visibleOrFail(id, viewer);
    if (!base.unit) throw new BadRequestException('Qiymət vahidi göstərilməyən elan müqayisə edilmir.');
    const rows = await this.offers.createQueryBuilder('o')
      .where("o.state = 'approved'").andWhere('o.hidden_at IS NULL')
      .andWhere('o.category = :c AND o.unit = :u AND o.service_key = :k AND o.is_demo = :d', {
        c: base.categorySlug, u: base.unit, k: base.serviceKey, d: base.isDemo,
      })
      .orderBy('o.price', 'ASC').addOrderBy('o.updated_at', 'DESC').take(50).getMany();
    return { service: base.service, unit: base.unit, currency: base.currency, isDemo: base.isDemo, items: await this.views(rows, viewer) };
  }

  async photo(id: string, viewer: AuthUser | undefined, token?: string) {
    const offer = await this.offers.findOneBy({ id });
    if (!offer || !offer.hasPhoto) throw new NotFoundException('Şəkil tapılmadı.');
    const isPublic = offer.state === 'approved' && !offer.hiddenAt;
    if (!isPublic && !this.canSeePrivate(offer, viewer) && !(await this.validPhotoToken(token, id))) {
      throw new NotFoundException('Şəkil tapılmadı.');
    }
    const photo = await this.ds.getRepository(OfferPhoto).findOneByOrFail({ offerId: id });
    return { ...photo, isPublic };
  }

  // ---------- yazma ----------

  async create(dto: CreateOfferDto, owner: AuthUser): Promise<OfferView> {
    const category = await this.categories.findOneBy({ slug: dto.category, active: true });
    if (!category) throw new BadRequestException('Kateqoriyanı seç.');
    const lat = dto.lat ?? null, lon = dto.lon ?? null;
    if ((lat === null) !== (lon === null)) throw new BadRequestException('Məkan koordinatlarını yoxla.');
    const sub = dto.sub ?? '';
    const group = sub ? findGroup(category.slug, sub) : undefined;
    if (sub && !group) throw new BadRequestException('Seçilmiş qrup bu kateqoriyaya aid deyil.');
    const photo = decodePhoto(dto.photo);
    const saved = await this.ds.transaction(async (m) => {
      const offer = m.create(Offer, {
        ownerId: owner.id,
        name: dto.name, categorySlug: category.slug, sub, service: dto.service, price: dto.price,
        unit: dto.unit ?? '', area: dto.area, kind: dto.kind, hours: dto.hours ?? '', notes: dto.notes ?? '',
        lat, lon, state: 'pending', hasPhoto: true,
        searchText: searchText(dto.name, dto.service, group?.name, category.name, dto.area, dto.kind),
        serviceKey: serviceKey(dto.service),
      });
      const row = await m.save(offer);
      await m.insert(OfferPhoto, { offerId: row.id, mime: photo.mime, data: photo.data });
      return row;
    });
    return (await this.views([saved], owner))[0];
  }

  async remove(id: string, owner: AuthUser) {
    await this.ds.transaction(async (m) => {
      const res = await m.delete(Offer, { id, ownerId: owner.id });
      if (!res.affected) throw new NotFoundException('Silə biləcəyin belə bir elan tapılmadı.');
      await m.query(
        `UPDATE reports SET status='withdrawn', resolved_at=now() WHERE offer_id=$1 AND status='open'`, [id]);
    });
  }

  async report(id: string, reporter: AuthUser, category: string, detail: string) {
    try {
      const rows: unknown[] = await this.ds.query(
        `INSERT INTO reports(offer_id, reporter_id, category, detail)
         SELECT o.id, $2, $3, $4 FROM offers o
         WHERE o.id=$1 AND o.state='approved' AND o.hidden_at IS NULL AND o.owner_id IS DISTINCT FROM $2
         RETURNING id`, [id, reporter.id, category, detail]);
      if (!rows.length) throw new NotFoundException('Şikayət edilə bilən belə bir elan yoxdur.');
    } catch (e) {
      if ((e as { code?: string }).code === '23505') throw new ConflictException('Bu elanla bağlı açıq şikayətin artıq var.');
      throw e;
    }
    return { status: 'open' as const };
  }

  // ---------- köməkçilər ----------

  /** Mövcud olmayan və görünməyən elan eyni cavabı alır: 404. */
  async visibleOrFail(id: string, viewer?: AuthUser): Promise<Offer> {
    const offer = await this.offers.createQueryBuilder('o').addSelect('o.searchText').where('o.id = :id', { id }).getOne();
    const visible = offer && ((offer.state === 'approved' && !offer.hiddenAt) || this.canSeePrivate(offer, viewer));
    if (!visible) throw new NotFoundException('Elan tapılmadı.');
    return offer;
  }

  private canSeePrivate(o: Offer, viewer?: AuthUser) {
    return !!viewer && (o.ownerId === viewer.id || isModerator(viewer));
  }

  private applyFilters(qb: SelectQueryBuilder<Offer>, q: ListOffersQuery) {
    if (q.category) qb.andWhere('o.category = :category', { category: q.category });
    if (q.sub) qb.andWhere('o.sub = :sub', { sub: q.sub });
    if (q.kind) qb.andWhere('o.kind = :kind', { kind: q.kind });
    if (q.maxPrice !== undefined) qb.andWhere('o.price <= :maxPrice', { maxPrice: q.maxPrice });
    // Hər axtarış sözü elanın hansısa sözünün başlanğıcı olmalıdır; sözlərin sırası vacib deyil.
    searchWords(q.q ?? '').slice(0, 8).forEach((term, i) => {
      qb.andWhere(`o.search_text ~ :t${i}`, { [`t${i}`]: `(^| )${term}` });
    });
  }

  /** Şəkil URL-i: ictimai elan üçün sadə, digərləri üçün 1 saatlıq imzalı (veb <img> header göndərə bilmir). */
  async views(rows: Offer[], viewer?: AuthUser): Promise<OfferView[]> {
    return Promise.all(rows.map(async (o) => {
      let url: string | null = null;
      if (o.hasPhoto) {
        url = `/api/offers/${o.id}/photo?v=${o.updatedAt.getTime()}`;
        if (o.state !== 'approved' || o.hiddenAt) {
          url += `&t=${await this.jwt.signAsync({ photo: o.id }, { expiresIn: 3600 })}`;
        }
      }
      return toView(o, viewer?.id, url);
    }));
  }

  private async validPhotoToken(token: string | undefined, id: string) {
    if (!token) return false;
    try {
      return (await this.jwt.verifyAsync<{ photo?: string }>(token)).photo === id;
    } catch {
      return false;
    }
  }

  assertNotOwner(o: Offer, user: AuthUser) {
    if (o.ownerId === user.id) throw new ForbiddenException('Öz elanına qərar verə bilməzsən.');
  }
}
