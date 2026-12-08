import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { FlightTicket } from '../../flight-ticket/entities/flight-ticket.entity.js';
import { TicketCancellationStatus } from '../enums/ticket-cancellation-status.enum.js';
import type { Relation } from 'typeorm';

@Entity(EntityNames.TicketCancellation)
@Index('UQ_ticket_cancellation_code', ['cancellationCode'], {
  unique: true,
})
@Index('IDX_ticket_cancellation_ticket', ['flightTicketId'])
@Index('IDX_ticket_cancellation_user', ['userId'])
@Index('IDX_ticket_cancellation_status', ['status'])
export class TicketCancellation extends BaseEntity {
  @Column({
    name: 'cancellation_code',
    type: 'varchar',
    length: 30,
    unique: true,
  })
  cancellationCode: string;

  @Column({
    name: 'flight_ticket_id',
    type: 'int',
  })
  flightTicketId: number;

  @Column({
    name: 'user_id',
    type: 'int',
  })
  userId: number;

  @Column({
    type: 'text',
  })
  reason: string;

  @Column({
    type: 'enum',
    enum: TicketCancellationStatus,
    enumName: 'ticket_cancellation_status_enum',
    default: TicketCancellationStatus.PENDING,
  })
  status: TicketCancellationStatus;
  @Column({
    name: 'ticket_price',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  ticketPrice: string | null;
  @Column({
    name: 'cancellation_fee',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  cancellationFee: string | null;
  @Column({
    name: 'refund_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  refundAmount: string | null;

  @Column({
    type: 'varchar',
    length: 3,
    nullable: true,
  })
  currency: string | null;
  @Column({
    name: 'fee_percentage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  feePercentage: string | null;
  @Column({
    name: 'hours_before_departure',
    type: 'int',
    nullable: true,
  })
  hoursBeforeDeparture: number | null;
  @Column({
    name: 'reviewed_by',
    type: 'int',
    nullable: true,
  })
  reviewedBy: number | null;
  @Column({
    name: 'reviewed_at',
    type: 'timestamptz',
    nullable: true,
  })
  reviewedAt: Date | null;
  @Column({
    name: 'rejection_reason',
    type: 'text',
    nullable: true,
  })
  rejectionReason: string | null;
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamp',
  })
  createdAt: Date;
  @Column({
    name: 'cancelled_at',
    type: 'timestamptz',
    nullable: true,
  })
  cancelledAt: Date | null;
  @ManyToOne(() => FlightTicket, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'flight_ticket_id' })
  flightTicket: Relation<FlightTicket>;
}
