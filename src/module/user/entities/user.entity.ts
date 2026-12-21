import {
  Entity,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToOne,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { OtpEntity } from '../entities/otp.entity.js';
import { RoleEntity } from '../../RBAC/entities/role.entity.js';
import { Booking } from '../../booking/entities/booking.entity.js';
import { Ticket } from '../../tickets/entities/ticket.entity.js';
@Entity(EntityNames.UserEntity)
export class User extends BaseEntity {
  @Column({ type: 'varchar', length: 100 })
  firstName: string;
  @Column({ type: 'varchar', length: 100 })
  lastName: string;
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 20 })
  phoneNumber: string;
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 255 })
  email: string;
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 50 })
  username: string;
  @Column({ type: 'varchar', length: 255, select: false })
  password: string;
  @Column({ name: 'role_id' })
  roleId: number;
  @Column({ type: 'boolean', default: false })
  isBanned: boolean;
  @ManyToOne(() => RoleEntity, { eager: false, nullable: false })
  @JoinColumn({ name: 'role_id' })
  role: RoleEntity;
  @OneToOne(() => OtpEntity, (otp) => otp.user)
  otp: Relation<OtpEntity>;
  @OneToMany(() => Booking, (booking) => booking.user)
  bookings: Relation<Booking[]>;
  @OneToMany(() => Ticket, (ticket) => ticket.user)
  tickets: Relation<Ticket[]>;
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
