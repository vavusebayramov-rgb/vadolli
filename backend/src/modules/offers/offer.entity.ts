import {
  Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Category } from './category.entity';
import type { Kind, OfferState, Unit } from '../../common/constants';

const numeric = { to: (v?: number | null) => v, from: (v?: string | null) => (v == null ? null : Number(v)) };

@Entity({ name: 'offers' })
@Index('offers_public_idx', ['state', 'createdAt'])
export class Offer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id', type: 'uuid', nullable: true })
  ownerId: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'owner_id' })
  owner?: User;

  @Column({ type: 'text' })
  name: string;

  @Column({ name: 'category', type: 'text' })
  categorySlug: string;

  @ManyToOne(() => Category)
  @JoinColumn({ name: 'category' })
  category?: Category;

  /** Kateqoriya daxilində qrup (kataloq): "doner", "hostel"... Boş ola bilər. */
  @Column({ type: 'text', default: '' })
  sub: string;

  @Column({ type: 'text' })
  service: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numeric })
  price: number;

  @Column({ type: 'text', default: 'TRY' })
  currency: string;

  @Column({ type: 'text', default: '' })
  unit: Unit;

  @Column({ type: 'text' })
  area: string;

  @Column({ type: 'text', default: 'İstanbul' })
  city: string;

  @Column({ type: 'text' })
  kind: Kind;

  @Column({ type: 'text', default: '' })
  hours: string;

  @Column({ type: 'text', default: '' })
  notes: string;

  @Column({ type: 'text', default: '' })
  phone: string;

  @Column({ type: 'text', default: '' })
  whatsapp: string;

  @Column({ type: 'text', default: '' })
  website: string;

  @Column({ name: 'rating_sum', type: 'int', default: 0 })
  ratingSum: number;

  @Column({ name: 'rating_count', type: 'int', default: 0 })
  ratingCount: number;

  @Column({ type: 'double precision', nullable: true })
  lat: number | null;

  @Column({ type: 'double precision', nullable: true })
  lon: number | null;

  @Column({ type: 'text', default: 'pending' })
  state: OfferState;

  @Column({ name: 'is_demo', type: 'boolean', default: false })
  isDemo: boolean;

  @Column({ name: 'has_photo', type: 'boolean', default: false })
  hasPhoto: boolean;

  @Column({ name: 'hidden_at', type: 'timestamptz', nullable: true })
  hiddenAt: Date | null;

  @Column({ name: 'hidden_by', type: 'uuid', nullable: true })
  hiddenBy: string | null;

  @Column({ name: 'search_text', type: 'text', select: false })
  searchText: string;

  @Column({ name: 'service_key', type: 'text' })
  serviceKey: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
