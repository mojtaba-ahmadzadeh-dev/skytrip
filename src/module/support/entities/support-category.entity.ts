import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { SupportTicket } from './support-ticket.entity.js';
import type { Relation } from 'typeorm';

@Entity(EntityNames.SupportCategory)
@Index('IDX_support_category_slug', ['slug'], { unique: true })
export class SupportCategory {
  @PrimaryGeneratedColumn()
  id: number;
  @Column({ type: 'varchar', length: 100 })
  title: string;
  @Column({ type: 'varchar', length: 120 })
  slug: string;
  @Column({ type: 'text', nullable: true })
  description: string | null;
  @Column({ type: 'boolean', default: true })
  isActive: boolean;
  @OneToMany(() => SupportTicket, (ticket) => ticket.category)
  tickets: Relation<SupportTicket>;
  @CreateDateColumn()
  createdAt: Date;
  @UpdateDateColumn()
  updatedAt: Date;
}
