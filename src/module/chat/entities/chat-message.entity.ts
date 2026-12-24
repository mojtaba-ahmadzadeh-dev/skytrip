
import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  UpdateDateColumn,
} from 'typeorm';

import type { Relation } from 'typeorm';

import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';

import { User } from '../../user/entities/user.entity.js';
import { ChatRoom } from './chat-room.entity.js';

import {
  ChatMessageStatus,
  ChatMessageType,
  ChatSenderType,
} from '../enums/chat.enums.js';

@Entity(EntityNames.ChatMessage)
@Index('IDX_chat_messages_room_created_at', ['roomId', 'createdAt'])
@Index('IDX_chat_messages_sender_id', ['senderId'])
@Index('IDX_chat_messages_status', ['status'])
export class ChatMessage extends BaseEntity {
  @Column({
    type: 'int',
  })
  roomId: number;

  @ManyToOne(() => ChatRoom, (room) => room.messages, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'roomId',
  })
  room: Relation<ChatRoom>;

  @Column({
    type: 'int',
  })
  senderId: number;

  @ManyToOne(() => User, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'senderId',
  })
  sender: Relation<User>;

  @Column({
    type: 'enum',
    enum: ChatSenderType,
    default: ChatSenderType.USER,
  })
  senderType: ChatSenderType;

  @Column({
    type: 'text',
  })
  content: string;

  @Column({
    type: 'enum',
    enum: ChatMessageType,
    default: ChatMessageType.TEXT,
  })
  type: ChatMessageType;

  @Column({
    type: 'enum',
    enum: ChatMessageStatus,
    default: ChatMessageStatus.SENT,
  })
  status: ChatMessageStatus;

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdAt: Date;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;

  @DeleteDateColumn({
    type: 'timestamp',
    nullable: true,
  })
  deletedAt: Date | null;
}
