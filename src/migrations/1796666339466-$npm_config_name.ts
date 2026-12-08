import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class AddTicketCancellationIdToPaymentRefund1796666339466 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.PaymentRefund;

    const hasColumn = await queryRunner.hasColumn(
      tableName,
      'ticket_cancellation_id',
    );

    if (!hasColumn) {
      await queryRunner.addColumn(
        tableName,
        new TableColumn({
          name: 'ticket_cancellation_id',
          type: 'integer',
          isNullable: true,
        }),
      );
    }

    const table = await queryRunner.getTable(tableName);

    const hasForeignKey = table?.foreignKeys.some(
      (foreignKey) =>
        foreignKey.name === 'FK_payment_refund_ticket_cancellation',
    );

    if (!hasForeignKey) {
      await queryRunner.createForeignKey(
        tableName,
        new TableForeignKey({
          name: 'FK_payment_refund_ticket_cancellation',
          columnNames: ['ticket_cancellation_id'],
          referencedTableName: EntityNames.TicketCancellation,
          referencedColumnNames: ['id'],
          onDelete: 'RESTRICT',
          onUpdate: 'NO ACTION',
        }),
      );
    }

    const hasIndex = table?.indices.some(
      (index) => index.name === 'UQ_payment_refund_ticket_cancellation_id',
    );

    if (!hasIndex) {
      await queryRunner.createIndex(
        tableName,
        new TableIndex({
          name: 'UQ_payment_refund_ticket_cancellation_id',
          columnNames: ['ticket_cancellation_id'],
          isUnique: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.PaymentRefund;

    const table = await queryRunner.getTable(tableName);

    const foreignKey = table?.foreignKeys.find(
      (item) => item.name === 'FK_payment_refund_ticket_cancellation',
    );

    if (foreignKey) {
      await queryRunner.dropForeignKey(tableName, foreignKey);
    }

    const index = table?.indices.find(
      (item) => item.name === 'UQ_payment_refund_ticket_cancellation_id',
    );

    if (index) {
      await queryRunner.dropIndex(tableName, index);
    }

    const hasColumn = await queryRunner.hasColumn(
      tableName,
      'ticket_cancellation_id',
    );

    if (hasColumn) {
      await queryRunner.dropColumn(tableName, 'ticket_cancellation_id');
    }
  }
}
