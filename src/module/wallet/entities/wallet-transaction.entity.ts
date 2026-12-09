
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
import { Wallet } from './wallet.entity.js';
import { WalletTransactionType } from '../enums/wallet-transaction-type.enum.js';
import { WalletTransactionStatus } from '../enums/wallet-transaction-status.enum.js';
import type { Relation } from 'typeorm';

@Entity(EntityNames.WalletTransaction)
@Check('CHK_wallet_transaction_amount_positive', '"amount" > 0')
@Index('IDX_wallet_transaction_wallet', ['walletId'])
@Index(
  'UQ_wallet_transaction_refund_reference',
  ['referenceId'],
  {
    unique: true,
    where: `"type" = 'refund' AND "reference_id" IS NOT NULL`,
  },
)
export class WalletTransaction extends BaseEntity {
  @Column({ name: 'wallet_id', type: 'int' })
  walletId: number;

  @ManyToOne(() => Wallet, { onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'wallet_id',
    referencedColumnName: 'id',
  })
  wallet: Relation<Wallet>;

  @Column({ type: 'enum', enum: WalletTransactionType })
  type: WalletTransactionType;

  @Column({ type: 'numeric', precision: 20, scale: 0 })
  amount: string;

  @Column({
    name: 'balance_before',
    type: 'numeric',
    precision: 20,
    scale: 0,
  })
  balanceBefore: string;

  @Column({
    name: 'balance_after',
    type: 'numeric',
    precision: 20,
    scale: 0,
  })
  balanceAfter: string;

  @Column({
    type: 'enum',
    enum: WalletTransactionStatus,
    default: WalletTransactionStatus.PENDING,
  })
  status: WalletTransactionStatus;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({
    name: 'reference_id',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  referenceId: string | null;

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
}
