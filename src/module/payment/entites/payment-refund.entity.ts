import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { Payment } from './payment.entity.js';
import { PaymentRefundStatus } from '../enums/payment-refund-status.enum.js';
import type { Relation } from 'typeorm';
import { TicketCancellation } from '../../ticket-cancellation/entities/ticket-cancellation.entity.js';

@Entity(EntityNames.PaymentRefund)
@Index('IDX_payment_refund_payment_id', ['paymentId'])
export class PaymentRefund extends BaseEntity {
  @Column({ name: 'payment_id', type: 'int' })
  paymentId: number;
  @Column({ type: 'decimal', precision: 12, scale: 2 })
  amount: string;
  @Column({ type: 'varchar', length: 3, default: 'IRR' })
  currency: string;
  @Column({
    type: 'enum',
    enum: PaymentRefundStatus,
    enumName: 'payment_refund_status_enum',
    default: PaymentRefundStatus.PENDING,
  })
  status: PaymentRefundStatus;
  @Column({ type: 'text', nullable: true })
  reason: string | null;
  @Column({
    name: 'gateway_refund_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  gatewayRefundId: string | null;
  @Column({
    name: 'requested_at',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  requestedAt: Date;
  @Column({
    name: 'refunded_at',
    type: 'timestamp',
    nullable: true,
  })
  refundedAt: Date | null;
  @ManyToOne(() => Payment, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'payment_id' })
  payment: Relation<Payment>;
  @Column({
    name: 'ticket_cancellation_id',
    type: 'int',
    nullable: true,
    unique: true,
  })
  ticketCancellationId: number | null;

  @ManyToOne(() => TicketCancellation, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'ticket_cancellation_id' })
  ticketCancellation: Relation<TicketCancellation> | null;
}
