import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  UpdateDateColumn,
} from 'typeorm';
import { BaseEntity } from '../../../common/abestract/base.entity.js';
import { EntityNames } from '../../../common/enums/entity.enum.js';
import { User } from '../../user/entities/user.entity.js';
import { Wallet } from '../../wallet/entities/wallet.entity.js';
import { WithdrawalStatus } from '../enums/withdrawal-status.enum.js';
import type { Relation } from 'typeorm';

@Entity(EntityNames.WithDraw)
@Check('CHK_withdrawal_amount_positive', '"amount" > 0')
@Index('UQ_withdrawal_code', ['withdrawalCode'], { unique: true })
@Index('IDX_withdrawal_user_id', ['userId'])
@Index('IDX_withdrawal_wallet_id', ['walletId'])
@Index('IDX_withdrawal_status', ['status'])
@Index('IDX_withdrawal_created_at', ['requestedAt'])
export class Withdrawal extends BaseEntity {
  @Column({
    name: 'withdrawal_code',
    type: 'varchar',
    length: 30,
    unique: true,
  })
  withdrawalCode: string;
  @Column({
    name: 'user_id',
    type: 'int',
  })
  userId: number;
  @Column({
    name: 'wallet_id',
    type: 'int',
  })
  walletId: number;
  @Column({
    type: 'numeric',
    precision: 20,
    scale: 0,
  })
  amount: string;
  @Column({
    type: 'varchar',
    length: 3,
    default: 'IRR',
  })
  currency: string;
  @Column({
    name: 'sheba_number',
    type: 'varchar',
    length: 26,
  })
  shebaNumber: string;
  @Column({
    name: 'account_holder_name',
    type: 'varchar',
    length: 150,
  })
  accountHolderName: string;
  @Column({
    type: 'enum',
    enum: WithdrawalStatus,
    enumName: 'withdrawal_status_enum',
    default: WithdrawalStatus.PENDING,
  })
  status: WithdrawalStatus;
  @Column({
    name: 'admin_id',
    type: 'int',
    nullable: true,
  })
  adminId: number | null;
  @Column({
    name: 'admin_note',
    type: 'text',
    nullable: true,
  })
  adminNote: string | null;
  @Column({
    name: 'rejection_reason',
    type: 'text',
    nullable: true,
  })
  rejectionReason: string | null;
  @CreateDateColumn({
    name: 'requested_at',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  requestedAt: Date;
  @Column({
    name: 'reviewed_at',
    type: 'timestamp',
    nullable: true,
  })
  reviewedAt: Date | null;
  @Column({
    name: 'processed_at',
    type: 'timestamp',
    nullable: true,
  })
  processedAt: Date | null;
  @Column({
    name: 'completed_at',
    type: 'timestamp',
    nullable: true,
  })
  completedAt: Date | null;
  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;
  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'user_id',
    referencedColumnName: 'id',
  })
  user: Relation<User>;
  @ManyToOne(() => Wallet, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'wallet_id',
    referencedColumnName: 'id',
  })
  wallet: Relation<Wallet>;
  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'admin_id',
    referencedColumnName: 'id',
  })
  admin: Relation<User> | null;
}
