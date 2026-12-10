
import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateWithdrawal1796819684710
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const withdrawalTableName = EntityNames.WithDraw;
    const userTableName = EntityNames.UserEntity;
    const walletTableName = EntityNames.Wallet;

    // ==================== WITHDRAWAL ENUM ====================

    await queryRunner.query(`
      CREATE TYPE "withdrawal_status_enum" AS ENUM (
        'pending',
        'approved',
        'rejected',
        'processing',
        'success',
        'failed'
      )
    `);

    // ==================== WITHDRAWAL TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: withdrawalTableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'withdrawal_code',
            type: 'varchar',
            length: '30',
            isNullable: false,
          },
          {
            name: 'user_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'wallet_id',
            type: 'int',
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
            name: 'currency',
            type: 'varchar',
            length: '3',
            default: "'IRR'",
            isNullable: false,
          },
          {
            name: 'sheba_number',
            type: 'varchar',
            length: '26',
            isNullable: false,
          },
          {
            name: 'account_holder_name',
            type: 'varchar',
            length: '150',
            isNullable: false,
          },
          {
            name: 'status',
            type: 'enum',
            enumName: 'withdrawal_status_enum',
            enum: [
              'pending',
              'approved',
              'rejected',
              'processing',
              'success',
              'failed',
            ],
            default: "'pending'",
            isNullable: false,
          },
          {
            name: 'admin_id',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'admin_note',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'rejection_reason',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'requested_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
          {
            name: 'reviewed_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'processed_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'completed_at',
            type: 'timestamp',
            isNullable: true,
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
            name: 'CHK_withdrawal_amount_positive',
            expression: '"amount" > 0',
          },
        ],
      }),
    );

    // ==================== WITHDRAWAL FOREIGN KEYS ====================

    await queryRunner.createForeignKey(
      withdrawalTableName,
      new TableForeignKey({
        name: 'FK_withdrawal_user',
        columnNames: ['user_id'],
        referencedTableName: userTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      withdrawalTableName,
      new TableForeignKey({
        name: 'FK_withdrawal_wallet',
        columnNames: ['wallet_id'],
        referencedTableName: walletTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      withdrawalTableName,
      new TableForeignKey({
        name: 'FK_withdrawal_admin',
        columnNames: ['admin_id'],
        referencedTableName: userTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    // ==================== WITHDRAWAL INDEXES ====================

    await queryRunner.createIndex(
      withdrawalTableName,
      new TableIndex({
        name: 'UQ_withdrawal_code',
        columnNames: ['withdrawal_code'],
        isUnique: true,
      }),
    );

    await queryRunner.createIndex(
      withdrawalTableName,
      new TableIndex({
        name: 'IDX_withdrawal_user_id',
        columnNames: ['user_id'],
      }),
    );

    await queryRunner.createIndex(
      withdrawalTableName,
      new TableIndex({
        name: 'IDX_withdrawal_wallet_id',
        columnNames: ['wallet_id'],
      }),
    );

    await queryRunner.createIndex(
      withdrawalTableName,
      new TableIndex({
        name: 'IDX_withdrawal_status',
        columnNames: ['status'],
      }),
    );

    await queryRunner.createIndex(
      withdrawalTableName,
      new TableIndex({
        name: 'IDX_withdrawal_created_at',
        columnNames: ['requested_at'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // ==================== DROP WITHDRAWAL TABLE ====================

    await queryRunner.dropTable(EntityNames.WithDraw, true);

    // ==================== DROP WITHDRAWAL ENUM ====================

    await queryRunner.query(`
      DROP TYPE IF EXISTS "withdrawal_status_enum"
    `);
  }
}
