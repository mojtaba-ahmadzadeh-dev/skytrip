import {
  Entity,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToOne,
} from 'typeorm';

import type { Relation } from 'typeorm';

import { EntityNames } from '../../../common/enums/entity.enum.js';
import { TicketPriority, TicketStatus } from '../enums/ticket.enums.js';
import { User } from '../../user/entities/user.entity.js';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { ChatRoom } from '../../chat/entities/chat-room.entity.js';

@Entity(EntityNames.tickets)
export class Ticket extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({
    type: 'enum',
    enum: TicketStatus,
    default: TicketStatus.OPEN,
  })
  status: TicketStatus;

  @Column({
    type: 'enum',
    enum: TicketPriority,
    default: TicketPriority.MEDIUM,
  })
  priority: TicketPriority;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  closedAt: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  dueDate: Date | null;

  @Column({ type: 'int' })
  userId: number;

  @ManyToOne(() => User, (user) => user.tickets)
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @OneToOne(() => ChatRoom, (chatRoom) => chatRoom.ticket)
  chatRoom: Relation<ChatRoom>;
}