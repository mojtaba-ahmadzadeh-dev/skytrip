import { Column, Entity, Index, JoinColumn, OneToOne } from 'typeorm';

import type { Relation } from 'typeorm';

import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';

import { ChatRoom } from './chat-room.entity.js';

import { ChatQueueJobStatus } from '../enums/chat.enums.js';

@Entity(EntityNames.ChatQueueJobs)
@Index('IDX_chat_queue_jobs_status', ['status'])
@Index('IDX_chat_queue_jobs_available_at', ['availableAt'])
export class ChatQueueJob extends BaseEntity {
  @Column({
    type: 'int',
    unique: true,
  })
  roomId: number;

  @OneToOne(() => ChatRoom, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'roomId',
  })
  room: Relation<ChatRoom>;

  @Column({
    type: 'enum',
    enum: ChatQueueJobStatus,
    default: ChatQueueJobStatus.WAITING,
  })
  status: ChatQueueJobStatus;

  @Column({
    type: 'int',
    default: 0,
  })
  attempts: number;

  @Column({
    type: 'text',
    nullable: true,
  })
  lastError: string | null;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  availableAt: Date | null;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  processedAt: Date | null;
}
