import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BookingStatus } from '../enums/booking-status.enum.js';
import { User } from '../../user/entities/user.entity.js';
import { Flight } from '../../flight/entities/flight.entity.js';
import type { Relation } from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';

@Entity(EntityNames.Booking)
@Index('UQ_booking_booking_code', ['bookingCode'], { unique: true })
export class Booking extends BaseEntity {
  @Column({ name: 'booking_code', type: 'varchar', length: 20 })
  bookingCode: string;
  @Column({ name: 'user_id', type: 'int' })
  userId: number;
  @Column({ type: 'enum', enum: BookingStatus, default: BookingStatus.PENDING })
  status: BookingStatus;
  @Column({ name: 'total_price', type: 'decimal', precision: 12, scale: 2 })
  totalPrice: string;
  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'IRR' })
  currency: string;
  @Column({ name: 'flight_fare_id', type: 'int', nullable: true })
  flightFareId: number | null;
  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;
  @Column({ name: 'confirmed_at', type: 'timestamp', nullable: true })
  confirmedAt: Date | null;
  @Column({ name: 'cancelled_at', type: 'timestamp', nullable: true })
  cancelledAt: Date | null;
  @ManyToOne(() => User, (user) => user.bookings, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'user_id' })
  user: Relation<User>;
  @Column({ name: 'flight_id', type: 'int' })
  flightId: number;
  @ManyToOne(() => Flight, (flight) => flight.bookings, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'flight_id' })
  flight: Relation<Flight>;
}
