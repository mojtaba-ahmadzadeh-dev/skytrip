import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { Payment } from './payment.entity.js';
import {
  PaymentAttemptStatus,
  PaymentGateway,
} from '../enums/payment-attempt-status.enum.js';
import type { Relation } from 'typeorm';

@Entity(EntityNames.PaymentAttempt)
@Index('IDX_payment_attempt_payment_id', ['paymentId'])
@Index('UQ_payment_attempt_gateway_authority', ['gateway', 'authority'], {
  unique: true,
})
export class PaymentAttempt extends BaseEntity {
  @Column({ name: 'payment_id', type: 'int' })
  paymentId: number;
  @Column({
    type: 'enum',
    enum: PaymentGateway,
    enumName: 'payment_gateway_enum',
  })
  gateway: PaymentGateway;
  @Column({ type: 'varchar', length: 100, nullable: true })
  authority: string | null;
  @Column({
    name: 'gateway_transaction_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  gatewayTransactionId: string | null;
  @Column({
    name: 'tracking_code',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  trackingCode: string | null;
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: string;
  @Column({
    type: 'varchar',
    length: 3,
    default: 'IRR',
  })
  currency: string;
  @Column({
    type: 'enum',
    enum: PaymentAttemptStatus,
    enumName: 'payment_attempt_status_enum',
    default: PaymentAttemptStatus.PENDING,
  })
  status: PaymentAttemptStatus;
  @Column({
    name: 'response_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  responseCode: string | null;
  @Column({
    name: 'response_message',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  responseMessage: string | null;
  @Column({
    name: 'card_pan',
    type: 'varchar',
    length: 30,
    nullable: true,
  })
  cardPan: string | null;
  @Column({
    name: 'started_at',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  startedAt: Date;
  @Column({
    name: 'completed_at',
    type: 'timestamp',
    nullable: true,
  })
  completedAt: Date | null;
  @ManyToOne(() => Payment, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'payment_id' })
  payment: Relation<Payment>;
}
