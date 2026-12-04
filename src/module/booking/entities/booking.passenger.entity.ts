import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { Booking } from './booking.entity.js';
import { Passenger } from '../../passenger/entities/passenger.entity.js';
import type { Relation } from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { PassengerGender } from '../../passenger/enum/passenger.enum.js';

@Entity(EntityNames.BookingPassenger)
export class BookingPassenger extends BaseEntity {
  @Column({ name: 'booking_id', type: 'int' })
  bookingId: number;
  @Column({ name: 'first_name', type: 'varchar', length: 100 })
  firstName: string;
  @Column({ name: 'last_name', type: 'varchar', length: 100 })
  lastName: string;
  @Column({ name: 'birth_date', type: 'date' })
  birthDate: string;
  @Column({ type: 'enum', enum: PassengerGender })
  gender: PassengerGender;
  @Column({ name: 'national_code', type: 'varchar', length: 20 })
  nationalCode: string;
  @Column({
    name: 'passport_number',
    type: 'varchar',
    length: 30,
    nullable: true,
  })
  passportNumber: string | null;
  @Column({ type: 'varchar', length: 100, nullable: true })
  nationality: string | null;
  @Column({ name: 'passenger_id', type: 'int', nullable: true })
  passengerId: number | null;
  @ManyToOne(() => Booking, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'booking_id' })
  booking: Relation<Booking>;
  @ManyToOne(() => Passenger, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'passenger_id' })
  passenger: Relation<Passenger> | null;
}
