import { Column, Entity, PrimaryColumn } from 'typeorm';

/** Kateqoriyalar bazada saxlanılır: yeni kateqoriya kod dəyişmədən əlavə oluna bilər. */
@Entity({ name: 'categories' })
export class Category {
  @PrimaryColumn({ type: 'text' })
  slug: string;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text' })
  icon: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ type: 'boolean', default: true })
  active: boolean;
}
