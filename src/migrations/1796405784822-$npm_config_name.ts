import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreatePayment1796405784822 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const paymentTableName = EntityNames.Payment;
    const paymentAttemptTableName = EntityNames.PaymentAttempt;
    const paymentRefundTableName = EntityNames.PaymentRefund;

    const userTableName = EntityNames.UserEntity;
    const bookingTableName = EntityNames.Booking;

    // ==================== PAYMENT TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: paymentTableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'payment_code',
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
            name: 'booking_id',
            type: 'int',
            isNullable: false,
            isUnique: true,
          },
          {
            name: 'amount',
            type: 'decimal',
            precision: 12,
            scale: 2,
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
            name: 'status',
            type: 'enum',
            enum: [
              'pending',
              'processing',
              'success',
              'failed',
              'cancelled',
              'expired',
              'partially_refunded',
              'refunded',
            ],
            default: "'pending'",
            isNullable: false,
          },
          {
            name: 'expires_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'paid_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
    );

    // Payment Foreign Keys

    await queryRunner.createForeignKeys(paymentTableName, [
      new TableForeignKey({
        name: 'FK_payment_user',
        columnNames: ['user_id'],
        referencedTableName: userTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_payment_booking',
        columnNames: ['booking_id'],
        referencedTableName: bookingTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    ]);

    // Payment Indexes

    await queryRunner.createIndices(paymentTableName, [
      new TableIndex({
        name: 'UQ_payment_payment_code',
        columnNames: ['payment_code'],
        isUnique: true,
      }),
      new TableIndex({
        name: 'IDX_payment_user_status',
        columnNames: ['user_id', 'status'],
      }),
    ]);

    // ==================== PAYMENT ATTEMPT TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: paymentAttemptTableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'payment_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'gateway',
            type: 'enum',
            enum: ['zarinpal', 'idpay', 'mellat'],
            isNullable: false,
          },
          {
            name: 'authority',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'gateway_transaction_id',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'tracking_code',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'amount',
            type: 'decimal',
            precision: 12,
            scale: 2,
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
            name: 'status',
            type: 'enum',
            enum: [
              'pending',
              'redirected',
              'success',
              'failed',
              'cancelled',
              'expired',
            ],
            default: "'pending'",
            isNullable: false,
          },
          {
            name: 'response_code',
            type: 'varchar',
            length: '50',
            isNullable: true,
          },
          {
            name: 'response_message',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'card_pan',
            type: 'varchar',
            length: '30',
            isNullable: true,
          },
          {
            name: 'started_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
          {
            name: 'completed_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
    );

    // Payment Attempt Foreign Keys

    await queryRunner.createForeignKey(
      paymentAttemptTableName,
      new TableForeignKey({
        name: 'FK_payment_attempt_payment',
        columnNames: ['payment_id'],
        referencedTableName: paymentTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    // Payment Attempt Indexes

    await queryRunner.createIndices(paymentAttemptTableName, [
      new TableIndex({
        name: 'IDX_payment_attempt_payment_id',
        columnNames: ['payment_id'],
      }),
      new TableIndex({
        name: 'UQ_payment_attempt_gateway_authority',
        columnNames: ['gateway', 'authority'],
        isUnique: true,
      }),
    ]);

    // ==================== PAYMENT REFUND TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: paymentRefundTableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'payment_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'amount',
            type: 'decimal',
            precision: 12,
            scale: 2,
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
            name: 'status',
            type: 'enum',
            enum: ['pending', 'processing', 'success', 'failed', 'rejected'],
            default: "'pending'",
            isNullable: false,
          },
          {
            name: 'reason',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'gateway_refund_id',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'requested_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
          {
            name: 'refunded_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
    );

    // Payment Refund Foreign Keys

    await queryRunner.createForeignKey(
      paymentRefundTableName,
      new TableForeignKey({
        name: 'FK_payment_refund_payment',
        columnNames: ['payment_id'],
        referencedTableName: paymentTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    // Payment Refund Indexes

    await queryRunner.createIndex(
      paymentRefundTableName,
      new TableIndex({
        name: 'IDX_payment_refund_payment_id',
        columnNames: ['payment_id'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop tables in reverse dependency order

    await queryRunner.dropTable(EntityNames.PaymentRefund, true);
    await queryRunner.dropTable(EntityNames.PaymentAttempt, true);
    await queryRunner.dropTable(EntityNames.Payment, true);
  }
}
