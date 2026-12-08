
import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class AddRefundSnapshotToTicketCancellation1796667339466
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.TicketCancellation;

    const columns = [
      new TableColumn({
        name: 'ticket_price',
        type: 'decimal',
        precision: 12,
        scale: 2,
        isNullable: true,
      }),
      new TableColumn({
        name: 'cancellation_fee',
        type: 'decimal',
        precision: 12,
        scale: 2,
        isNullable: true,
      }),
      new TableColumn({
        name: 'refund_amount',
        type: 'decimal',
        precision: 12,
        scale: 2,
        isNullable: true,
      }),
      new TableColumn({
        name: 'currency',
        type: 'varchar',
        length: '3',
        isNullable: true,
      }),
      new TableColumn({
        name: 'fee_percentage',
        type: 'decimal',
        precision: 5,
        scale: 2,
        isNullable: true,
      }),
      new TableColumn({
        name: 'hours_before_departure',
        type: 'integer',
        isNullable: true,
      }),
    ];

    for (const column of columns) {
      const hasColumn = await queryRunner.hasColumn(
        tableName,
        column.name,
      );

      if (!hasColumn) {
        await queryRunner.addColumn(tableName, column);
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Intentionally empty to prevent deleting existing data.
  }
}
