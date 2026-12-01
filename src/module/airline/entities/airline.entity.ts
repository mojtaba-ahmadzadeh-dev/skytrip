import { Column, DeleteDateColumn, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';

@Entity(EntityNames.Airline)
@Index('UQ_airline_iata_code', ['iataCode'], { unique: true })
@Index('UQ_airline_icao_code', ['icaoCode'], { unique: true })
export class Airline extends BaseEntity {
  @Column({ type: 'varchar', length: 150 })
  name: string;
  @Column({ type: 'varchar', length: 150, nullable: true })
  persianName: string | null;
  @Column({ type: 'varchar', length: 2 })
  iataCode: string;
  @Column({ type: 'varchar', length: 3, nullable: true })
  icaoCode: string | null;
  @Column({ type: 'varchar', length: 100 })
  country: string;
  @Column({ type: 'varchar', length: 2 })
  countryCode: string;
  @Column({ type: 'varchar', length: 500, nullable: true })
  logo: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true })
  website: string | null;
  @Column({ type: 'boolean', default: true })
  isActive: boolean;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date | null;
}
