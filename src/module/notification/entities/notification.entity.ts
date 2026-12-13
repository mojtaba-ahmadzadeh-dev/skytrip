import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { User } from '../../user/entities/user.entity.js';
import { NotificationType } from '../enums/notification-type.enum.js';
import { NotificationStatus } from '../enums/notification-status.enum.js';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';

@Entity(EntityNames.Notifications)
@Index('IDX_notification_user_created', ['userId', 'createdAt'])
@Index('IDX_notification_user_status', ['userId', 'status'])
@Index('IDX_notification_reference', ['referenceType', 'referenceId'])
export class Notification extends BaseEntity {
  @Column({ type: 'int' })
  userId: number;
  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;
  @Column({ type: 'varchar', length: 150 })
  title: string;
  @Column({ type: 'text' })
  message: string;
  @Column({
    type: 'enum',
    enum: NotificationType,
    enumName: 'notification_type_enum',
  })
  type: NotificationType;
  @Column({
    type: 'enum',
    enum: NotificationStatus,
    enumName: 'notification_status_enum',
    default: NotificationStatus.UNREAD,
  })
  status: NotificationStatus;
  @Column({ type: 'varchar', length: 100, nullable: true })
  referenceType: string | null;
  @Column({ type: 'varchar', length: 100, nullable: true })
  referenceId: string | null;
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;
  @Column({ type: 'timestamp with time zone', nullable: true })
  readAt: Date | null;
  @DeleteDateColumn({ type: 'timestamp', nullable: true })
  deletedAt: Date | null;
  @CreateDateColumn({ type: 'timestamp with time zone' })
  createdAt: Date;
  @UpdateDateColumn({ type: 'timestamp with time zone' })
  updatedAt: Date;
}
