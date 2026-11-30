import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { City } from '../../city/entities/city.entity.js';

@Entity(EntityNames.Airport)
export class Airport {
  @PrimaryGeneratedColumn()
  id: number;
  @Column({ type: 'varchar', length: 150 })
  name: string;
  @Column({ type: 'varchar', length: 3, unique: true })
  iataCode: string;
  @Column({ type: 'varchar', length: 4, unique: true, nullable: true })
  icaoCode: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true })
  address: string | null;
  @Column({ type: 'boolean', default: true })
  isActive: boolean;
  @Column()
  cityId: number;
  @CreateDateColumn()
  createdAt: Date;
  @UpdateDateColumn()
  updatedAt: Date;
  @DeleteDateColumn({ nullable: true })
  deletedAt: Date | null;
  @ManyToOne(() => City, (city) => city.airports, {
    onDelete: 'RESTRICT',
    nullable: false,
  })
  @JoinColumn({ name: 'cityId' })
  city: Relation<City>;
}
