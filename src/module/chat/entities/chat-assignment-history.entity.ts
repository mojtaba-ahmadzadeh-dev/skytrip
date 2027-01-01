import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import type { Relation } from 'typeorm';

import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';

import { User } from '../../user/entities/user.entity.js';
import { ChatRoom } from './chat-room.entity.js';

import { ChatAssignmentType } from '../enums/chat.enums.js';

@Entity(EntityNames.ChatAssignmentHistories)
@Index('IDX_chat_assignment_history_room_id', ['roomId'])
@Index('IDX_chat_assignment_history_new_support_id', ['newSupportId'])
@Index('IDX_chat_assignment_history_previous_support_id', ['previousSupportId'])
export class ChatAssignmentHistory extends BaseEntity {
  @Column({
    type: 'int',
  })
  roomId: number;

  @ManyToOne(() => ChatRoom, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'roomId',
  })
  room: Relation<ChatRoom>;

  @Column({
    type: 'int',
    nullable: true,
  })
  previousSupportId: number | null;

  @ManyToOne(() => User, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({
    name: 'previousSupportId',
  })
  previousSupport: Relation<User> | null;

  @Column({
    type: 'int',
    nullable: true,
  })
  newSupportId: number | null;

  @ManyToOne(() => User, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({
    name: 'newSupportId',
  })
  newSupport: Relation<User> | null;

  @Column({
    type: 'int',
    nullable: true,
  })
  assignedBy: number | null;

  @ManyToOne(() => User, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({
    name: 'assignedBy',
  })
  assignedByUser: Relation<User> | null;

  @Column({
    type: 'enum',
    enum: ChatAssignmentType,
  })
  assignmentType: ChatAssignmentType;
}
