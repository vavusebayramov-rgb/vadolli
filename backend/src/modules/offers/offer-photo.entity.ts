import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { Offer } from './offer.entity';

/**
 * Şəkil baytları ayrıca cədvəldə saxlanılır ki, siyahı sorğuları yüngül qalsın.
 * Gələcəkdə Supabase Storage-ə keçid yalnız OffersService.photo() və create() daxilində dəyişiklik tələb edir.
 */
@Entity({ name: 'offer_photos' })
export class OfferPhoto {
  @PrimaryColumn({ name: 'offer_id', type: 'uuid' })
  offerId: string;

  @OneToOne(() => Offer, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'offer_id' })
  offer?: Offer;

  @Column({ type: 'text' })
  mime: string;

  @Column({ type: 'bytea' })
  data: Buffer;
}
