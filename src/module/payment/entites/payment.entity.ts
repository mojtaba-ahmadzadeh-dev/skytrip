import {
  Column,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  ManyToOne,
} from 'typeorm';

import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';

import { Booking } from '../../booking/entities/booking.entity.js';
import { User } from '../../user/entities/user.entity.js';

import { PaymentStatus } from '../enums/payment-status.enum.js';

import type { Relation } from 'typeorm';

@Entity(EntityNames.Payment)
@Index('UQ_payment_payment_code', ['paymentCode'], { unique: true })
@Index('IDX_payment_user_status', ['userId', 'status'])
export class Payment extends BaseEntity {
  @Column({
    name: 'payment_code',
    type: 'varchar',
    length: 30,
    unique: true,
  })
  paymentCode: string;

  @Column({ name: 'user_id', type: 'int' })
  userId: number;
  @Column({ name: 'booking_id', type: 'int', unique: true })
  bookingId: number;
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: string;
  @Column({ type: 'varchar', length: 3, default: 'IRR' })
  currency: string;
  @Column({
    type: 'enum',
    enum: PaymentStatus,
    enumName: 'payment_status_enum',
    default: PaymentStatus.PENDING,
  })
  status: PaymentStatus;
  @Column({
    name: 'expires_at',
    type: 'timestamp',
    nullable: true,
  })
  expiresAt: Date | null;
  @Column({
    name: 'paid_at',
    type: 'timestamp',
    nullable: true,
  })
  paidAt: Date | null;
  @ManyToOne(() => User, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;
  @OneToOne(() => Booking, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'booking_id' })
  booking: Relation<Booking>;
}
