import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { User } from '../../user/entities/user.entity.js';
import { SupportCategory } from './support-category.entity.js';
import { SupportStatus } from '../enums/support-status.enum.js';
import { SupportPriority } from '../enums/support-priority.enum.js';
import { SupportMessage } from './support-message.entity.js';

@Entity(EntityNames.SupportTicket)
@Index('IDX_support_ticket_user_created', ['userId', 'createdAt'])
@Index('IDX_support_ticket_status', ['status'])
@Index('IDX_support_ticket_assigned_admin', ['assignedAdminId'])
export class SupportTicket {
  @PrimaryGeneratedColumn()
  id: number;
  @Column({ type: 'varchar', length: 30, unique: true })
  ticketCode: string;
  @Column({ type: 'int' })
  userId: number;
  @ManyToOne(() => User, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user: User;
  @Column({ type: 'int' })
  categoryId: number;
  @ManyToOne(() => SupportCategory, (category) => category.tickets, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'categoryId' })
  category: Relation<SupportCategory>;
  @Column({ type: 'int', nullable: true })
  assignedAdminId: number | null;
  @ManyToOne(() => User, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'assignedAdminId' })
  assignedAdmin: User | null;
  @Column({ type: 'varchar', length: 200 })
  subject: string;
  @Column({ type: 'text' })
  description: string;
  @Column({
    type: 'enum',
    enum: SupportPriority,
    default: SupportPriority.NORMAL,
  })
  priority: SupportPriority;
  @Column({
    type: 'enum',
    enum: SupportStatus,
    default: SupportStatus.OPEN,
  })
  status: SupportStatus;
  @Column({ type: 'timestamp', nullable: true })
  lastMessageAt: Date | null;
  @Column({ type: 'timestamp', nullable: true })
  resolvedAt: Date | null;
  @Column({ type: 'timestamp', nullable: true })
  closedAt: Date | null;
  @OneToMany(() => SupportMessage, (message) => message.ticket)
  messages: Relation<SupportMessage[]>;
  @CreateDateColumn()
  createdAt: Date;
  @UpdateDateColumn()
  updatedAt: Date;
}
