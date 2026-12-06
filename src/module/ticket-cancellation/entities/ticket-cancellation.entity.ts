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
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamp',
  })
  createdAt: Date;
  rejectionReason: string | null;
  @Column({
    name: 'cancelled_at',
    type: 'timestamptz',
    nullable: true,
  })
  cancelledAt: Date | null;
  @ManyToOne(() => FlightTicket, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'flight_ticket_id' })
  flightTicket: Relation<FlightTicket>;
}
