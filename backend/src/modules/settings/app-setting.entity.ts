import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Açar-dəyər parametrləri (məs. avtomatik yaradılan JWT açarı). */
@Entity({ name: 'app_settings' })
export class AppSetting {
  @PrimaryColumn({ type: 'text' })
  key: string;

  @Column({ type: 'text' })
  value: string;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
