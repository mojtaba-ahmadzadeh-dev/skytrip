import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { User } from '../../user/entities/user.entity.js';
import { SupportTicket } from './support-ticket.entity.js';
import { SupportSenderType } from '../enums/support-sender-type.enum.js';

@Entity(EntityNames.SupportMessage)
@Index('IDX_support_message_ticket_created', ['ticketId', 'createdAt'])
export class SupportMessage {
  @PrimaryGeneratedColumn()
  id: number;
  @Column({ type: 'int' })
  ticketId: number;
  @ManyToOne(() => SupportTicket, (ticket) => ticket.messages, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'ticketId' })
  ticket: Relation<SupportTicket>;
  @Column({ type: 'int' })
  senderId: number;
  @ManyToOne(() => User, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'senderId' })
  sender: User;
  @Column({
    type: 'enum',
    enum: SupportSenderType,
  })
  senderType: SupportSenderType;
  @Column({ type: 'text' })
  message: string;
  @Column({ type: 'boolean', default: false })
  isInternal: boolean;
  @Column({ type: 'timestamp', nullable: true })
  readAt: Date | null;
  @CreateDateColumn()
  createdAt: Date;
}
