import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateWallet1796738023263 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const walletTableName = EntityNames.Wallet;
    const walletTransactionTableName = EntityNames.WalletTransaction;
    const userTableName = EntityNames.UserEntity;

    // ==================== WALLET TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: walletTableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'user_id',
            type: 'int',
            isNullable: false,
            isUnique: true,
          },
          {
            name: 'balance',
            type: 'numeric',
            precision: 20,
            scale: 0,
            default: 0,
            isNullable: false,
          },
          {
            name: 'currency',
            type: 'varchar',
            length: '3',
            default: "'IRR'",
            isNullable: false,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
        ],
        checks: [
          {
            name: 'CHK_wallet_balance_non_negative',
            expression: '"balance" >= 0',
          },
        ],
      }),
    );

    // ==================== WALLET FOREIGN KEYS ====================

    await queryRunner.createForeignKey(
      walletTableName,
      new TableForeignKey({
        name: 'FK_wallet_user',
        columnNames: ['user_id'],
        referencedTableName: userTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    // ==================== WALLET INDEXES ====================

    await queryRunner.createIndex(
      walletTableName,
      new TableIndex({
        name: 'UQ_wallet_user_id',
        columnNames: ['user_id'],
        isUnique: true,
      }),
    );

    // ==================== WALLET TRANSACTION TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: walletTransactionTableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'wallet_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'type',
            type: 'enum',
            enumName: 'wallet_transaction_type_enum',
            enum: ['deposit', 'withdrawal', 'payment', 'refund'],
            isNullable: false,
          },
          {
            name: 'amount',
            type: 'numeric',
            precision: 20,
            scale: 0,
            isNullable: false,
          },
          {
            name: 'balance_before',
            type: 'numeric',
            precision: 20,
            scale: 0,
            isNullable: false,
          },
          {
            name: 'balance_after',
            type: 'numeric',
            precision: 20,
            scale: 0,
            isNullable: false,
          },
          {
            name: 'status',
            type: 'enum',
            enumName: 'wallet_transaction_status_enum',
            enum: ['pending', 'success', 'failed'],
            default: "'pending'",
            isNullable: false,
          },
          {
            name: 'description',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'reference_id',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
        ],
        checks: [
          {
            name: 'CHK_wallet_transaction_amount_positive',
            expression: '"amount" > 0',
          },
        ],
      }),
    );

    // ==================== WALLET TRANSACTION FOREIGN KEYS ====================

    await queryRunner.createIndex(
      walletTransactionTableName,
      new TableIndex({
        name: 'IDX_wallet_transaction_wallet',
        columnNames: ['wallet_id'],
      }),
    );

    // ==================== WALLET TRANSACTION INDEXES ====================

    await queryRunner.createIndex(
      walletTransactionTableName,
      new TableIndex({
        name: 'IDX_wallet_transaction_wallet_created',
        columnNames: ['wallet_id', 'created_at'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // ==================== DROP WALLET TRANSACTION ====================

    await queryRunner.dropTable(EntityNames.WalletTransaction, true);

    // ==================== DROP WALLET ====================

    await queryRunner.dropTable(EntityNames.Wallet, true);
  }
}
