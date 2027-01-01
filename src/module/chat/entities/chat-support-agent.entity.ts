import { Column, Entity, Index, JoinColumn, OneToOne } from 'typeorm';

import type { Relation } from 'typeorm';

import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';

import { User } from '../../user/entities/user.entity.js';

@Entity(EntityNames.ChatSupportAgents)
@Index('IDX_chat_support_agents_availability', ['isAvailable'])
@Index('IDX_chat_support_agents_last_assigned_at', ['lastAssignedAt'])
export class ChatSupportAgent extends BaseEntity {
  @Column({
    type: 'int',
    unique: true,
  })
  userId: number;

  @OneToOne(() => User, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'userId',
  })
  user: Relation<User>;

  @Column({
    type: 'boolean',
    default: true,
  })
  isAvailable: boolean;

  @Column({
    type: 'int',
    default: 5,
  })
  maxActiveChats: number;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  lastAssignedAt: Date | null;
}
