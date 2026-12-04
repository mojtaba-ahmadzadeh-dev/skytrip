import {
  Check,
  Column,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import type { Airline } from '../../airline/entities/airline.entity.js';
import type { Aircraft } from '../../aircraft/entities/aircraft.entity.js';
import type { Airport } from '../../airport/entities/airport.entity.js';
import type { Relation } from 'typeorm';
import { FlightStatus } from '../enums/flight-status.enum.js';
import { Booking } from '../../booking/entities/booking.entity.js';
import { FlightFare } from '../../flight-fare/entities/flight-fare.entity.js';

@Entity(EntityNames.Flight)
@Index(
  'UQ_flight_airline_number_departure',
  ['airlineId', 'flightNumber', 'departureAt'],
  { unique: true },
)
@Index('IDX_flight_origin_departure', ['originAirportId', 'departureAt'])
@Index('IDX_flight_destination_arrival', ['destinationAirportId', 'arrivalAt'])
@Index('IDX_flight_status', ['status'])
@Check('CHK_flight_arrival_after_departure', '"arrival_at" > "departure_at"')
export class Flight extends BaseEntity {
  @Column({ name: 'flight_number', type: 'varchar', length: 20 })
  flightNumber: string;
  @Column({ name: 'airline_id', type: 'int' })
  airlineId: number;
  @Column({ name: 'aircraft_id', type: 'int' })
  aircraftId: number;
  @Column({ name: 'origin_airport_id', type: 'int' })
  originAirportId: number;
  @Column({ name: 'departure_at', type: 'timestamptz' })
  departureAt: Date;
  @Column({ name: 'arrival_at', type: 'timestamptz' })
  arrivalAt: Date;
  @Column({
    type: 'enum',
    enum: FlightStatus,
    enumName: 'flight_status_enum',
    default: FlightStatus.SCHEDULED,
  })
  status: FlightStatus;
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;
  @Column({ type: 'text', nullable: true })
  description: string | null;
  @Column({ name: 'destination_airport_id', type: 'int' })
  destinationAirportId: number;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date | null;
  @ManyToOne('Airport', 'departureFlights', {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'origin_airport_id' })
  originAirport: Relation<Airport>;
  @ManyToOne('Airport', 'arrivalFlights', {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'destination_airport_id' })
  destinationAirport: Relation<Airport>;
  @ManyToOne('Aircraft', 'flights', { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'aircraft_id' })
  aircraft: Relation<Aircraft>;
  @ManyToOne('Airline', 'flights', { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'airline_id' })
  airline: Relation<Airline>;
  @OneToMany(() => Booking, (booking) => booking.flight)
  bookings: Relation<Booking[]>;
  @OneToMany(() => FlightFare, (fare) => fare.flight)
  fares: Relation<FlightFare[]>;
}
