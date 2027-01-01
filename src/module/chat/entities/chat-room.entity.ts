
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
} from 'typeorm';

import type { Relation } from 'typeorm';

import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';

import { User } from '../../user/entities/user.entity.js';
import { Ticket } from '../../tickets/entities/ticket.entity.js';
import { ChatMessage } from './chat-message.entity.js';

import { ChatRoomStatus } from '../enums/chat.enums.js';

@Entity(EntityNames.ChatRooms)
@Index('IDX_chat_rooms_user_id', ['userId'])
@Index('IDX_chat_rooms_status', ['status'])
@Index('IDX_chat_rooms_last_message_at', ['lastMessageAt'])
@Index('IDX_chat_rooms_assigned_support_id', ['assignedSupportId'])
@Index(
  'IDX_chat_rooms_support_status',
  ['assignedSupportId', 'status'],
)
export class ChatRoom extends BaseEntity {
  @Column({
    type: 'int',
    unique: true,
  })
  ticketId: number;

  @OneToOne(() => Ticket, (ticket) => ticket.chatRoom, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'ticketId' })
  ticket: Relation<Ticket>;

  @Column({
    type: 'int',
  })
  userId: number;

  @ManyToOne(() => User, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'userId' })
  user: Relation<User>;

  @Column({
    type: 'varchar',
    length: 255,
    default: 'گفتگوی جدید',
  })
  title: string;

  @Column({
    type: 'enum',
    enum: ChatRoomStatus,
    default: ChatRoomStatus.OPEN,
  })
  status: ChatRoomStatus;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  lastMessageAt: Date | null;

  // Assigned support agent

  @Column({
    type: 'int',
    nullable: true,
  })
  assignedSupportId: number | null;

  @ManyToOne(() => User, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'assignedSupportId' })
  assignedSupport: Relation<User> | null;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  assignedAt: Date | null;

  @OneToMany(() => ChatMessage, (message) => message.room)
  messages: Relation<ChatMessage[]>;
}
