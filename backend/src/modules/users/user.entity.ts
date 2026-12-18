import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { Role } from '../../common/constants';

@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'text', unique: true })
  username: string;

  @Column({ name: 'display_name', type: 'text', nullable: true })
  displayName: string | null;

  @Column({ name: 'password_hash', type: 'text', select: false, nullable: true })
  passwordHash: string | null;

  @Column({ type: 'text', nullable: true, select: false })
  email: string | null;

  @Column({ name: 'google_sub', type: 'text', nullable: true, unique: true, select: false })
  googleSub: string | null;

  @Column({ name: 'apple_sub', type: 'text', nullable: true, unique: true, select: false })
  appleSub: string | null;

  @Column({ type: 'text', default: 'user' })
  role: Role;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
