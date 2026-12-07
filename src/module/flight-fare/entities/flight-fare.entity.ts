
import {
  Check,
  Column,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { Flight } from '../../flight/entities/flight.entity.js';
import type { Relation } from 'typeorm';
import { FlightFareClass } from '../enums/flight-fare.enum.js';

export interface CancellationRule {
  hoursBeforeDeparture: number;
  feePercentage: number;
}

@Entity(EntityNames.FlightFare)
@Index('IDX_flight_fare_flight', ['flightId'])
@Index('IDX_flight_fare_class', ['fareClass'])
@Index('IDX_flight_fare_active', ['isActive'])
@Check('CHK_flight_fare_price_positive', '"price" > 0')
@Check('CHK_flight_fare_baggage_non_negative', '"baggage_allowance_kg" >= 0')
@Check(
  'CHK_flight_fare_cabin_baggage_non_negative',
  '"cabin_baggage_allowance_kg" >= 0',
)
export class FlightFare extends BaseEntity {
  @Column({ name: 'flight_id', type: 'int' })
  flightId: number;
  @Column({ name: 'fare_name', type: 'varchar', length: 100, nullable: true })
  fareName: string | null;
  @Column({
    name: 'fare_class',
    type: 'enum',
    enum: FlightFareClass,
    enumName: 'flight_fare_class_enum',
  })
  fareClass: FlightFareClass;
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  price: string;
  @Column({ type: 'varchar', length: 3, default: 'IRR' })
  currency: string;
  @Column({ name: 'baggage_allowance_kg', type: 'int', default: 20 })
  baggageAllowanceKg: number;
  @Column({ name: 'cabin_baggage_allowance_kg', type: 'int', default: 5 })
  cabinBaggageAllowanceKg: number;
  @Column({ name: 'is_refundable', type: 'boolean', default: false })
  isRefundable: boolean;
  @Column({ name: 'refund_policy', type: 'text', nullable: true })
  refundPolicy: string | null;
  @Column({ name: 'is_changeable', type: 'boolean', default: false })
  isChangeable: boolean;
  @Column({ name: 'change_policy', type: 'text', nullable: true })
  changePolicy: string | null;
  @Column({
    name: 'cancellation_rules',
    type: 'jsonb',
    nullable: true,
  })
  cancellationRules: CancellationRule[] | null;
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date | null;
  @ManyToOne(() => Flight, (flight) => flight.fares, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'flight_id' })
  flight: Relation<Flight>;
}
