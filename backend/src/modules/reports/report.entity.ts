import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { ReportCategory } from '../../common/constants';

export type ReportStatus = 'open' | 'dismissed' | 'hidden' | 'withdrawn';

@Entity({ name: 'reports' })
export class Report {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'offer_id', type: 'uuid' })
  offerId: string;

  @Column({ name: 'reporter_id', type: 'uuid' })
  reporterId: string;

  @Column({ type: 'text' })
  category: ReportCategory;

  @Column({ type: 'text', default: '' })
  detail: string;

  @Column({ type: 'text', default: 'open' })
  status: ReportStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'resolved_at', type: 'timestamptz', nullable: true })
  resolvedAt: Date | null;

  @Column({ name: 'resolver_id', type: 'uuid', nullable: true })
  resolverId: string | null;
}
