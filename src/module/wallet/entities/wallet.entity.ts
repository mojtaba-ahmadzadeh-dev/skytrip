import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  UpdateDateColumn,
} from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { User } from '../../user/entities/user.entity.js';
import type { Relation } from 'typeorm';

@Entity(EntityNames.Wallet)
@Check('CHK_wallet_balance_non_negative', '"balance" >= 0')
@Index('UQ_wallet_user_id', ['userId'], { unique: true })
export class Wallet extends BaseEntity {
  @Column({ name: 'user_id', type: 'int', unique: true })
  userId: number;
  @Column({ type: 'numeric', precision: 20, scale: 0, default: 0 })
  balance: string;
  @Column({ type: 'varchar', length: 3, default: 'IRR' })
  currency: string;
  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdAt: Date;
  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;
  @OneToOne(() => User)
  @JoinColumn({
    name: 'user_id',
    referencedColumnName: 'id',
  })
  user: Relation<User>;
}
