import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { Booking } from '../../booking/entities/booking.entity.js';
import type { Relation } from 'typeorm';
import { BookingPassenger } from '../../booking/entities/booking.passenger.entity.js';
import { FlightTicketStatus } from '../enums/flight-ticket-status.enum.js';

@Entity(EntityNames.FlightTicket)
@Index('UQ_flight_ticket_number', ['ticketNumber'], {
  unique: true,
})
@Index('IDX_flight_ticket_booking_id', ['bookingId'])
@Index('IDX_flight_ticket_booking_passenger_id', ['bookingPassengerId'])
export class FlightTicket extends BaseEntity {
  @Column({
    name: 'ticket_number',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  ticketNumber: string | null;
  @Column({ name: 'booking_id', type: 'int' })
  bookingId: number;
  @Column({ name: 'booking_passenger_id', type: 'int' })
  bookingPassengerId: number;
  @Column({
    type: 'enum',
    enum: FlightTicketStatus,
    default: FlightTicketStatus.PENDING_ISSUANCE,
  })
  status: FlightTicketStatus;
  @Column({ name: 'issued_at', type: 'timestamp', nullable: true })
  issuedAt: Date | null;
  @Column({ name: 'cancelled_at', type: 'timestamp', nullable: true })
  cancelledAt: Date | null;
  @Column({ name: 'refunded_at', type: 'timestamp', nullable: true })
  refundedAt: Date | null;
  @Column({ name: 'issue_failure_reason', type: 'text', nullable: true })
  issueFailureReason: string | null;
  @ManyToOne(() => Booking, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'booking_id' })
  booking: Relation<Booking>;
  @ManyToOne(() => BookingPassenger, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'booking_passenger_id' })
  bookingPassenger: Relation<BookingPassenger>;
}
