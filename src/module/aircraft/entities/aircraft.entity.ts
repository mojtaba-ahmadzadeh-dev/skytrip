import { Column, DeleteDateColumn, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';

@Entity(EntityNames.Aircraft)
@Index('UQ_aircraft_iata_code', ['iataCode'], { unique: true })
@Index('UQ_aircraft_icao_code', ['icaoCode'], { unique: true })
@Index('UQ_aircraft_manufacturer_model', ['manufacturer', 'model'], {
  unique: true,
})
export class Aircraft extends BaseEntity {
  @Column({ type: 'varchar', length: 150 })
  name: string;
  @Column({ type: 'varchar', length: 100 })
  manufacturer: string;
  @Column({ type: 'varchar', length: 100 })
  model: string;
  @Column({ type: 'varchar', length: 3 })
  iataCode: string;
  @Column({ type: 'varchar', length: 4 })
  icaoCode: string;
  @Column({ type: 'varchar', length: 30 })
  aircraftType: string;
  @Column({ type: 'smallint', nullable: true })
  capacity: number | null;
  @Column({ type: 'text', nullable: true })
  description: string | null;
  @Column({ type: 'boolean', default: true })
  isActive: boolean;
  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamp', nullable: true })
  deletedAt: Date | null;
}
