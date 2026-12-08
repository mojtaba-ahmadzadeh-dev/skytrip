import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateTicketCancellation1796572170739 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const ticketCancellationTableName = EntityNames.TicketCancellation;
    const flightTicketTableName = EntityNames.FlightTicket;

    // ==================== TICKET CANCELLATION TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: ticketCancellationTableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'cancellation_code',
            type: 'varchar',
            length: '30',
            isNullable: false,
          },
          {
            name: 'flight_ticket_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'user_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'reason',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'status',
            type: 'enum',
            enumName: 'ticket_cancellation_status_enum',
            enum: [
              'pending',
              'approved',
              'rejected',
              'processing',
              'completed',
              'failed',
            ],
            default: "'pending'",
            isNullable: false,
          },
          {
            name: 'reviewed_by',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'reviewed_at',
            type: 'timestamptz',
            isNullable: true,
          },
          {
            name: 'rejection_reason',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'cancelled_at',
            type: 'timestamptz',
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
      }),
    );

    // ==================== TICKET CANCELLATION FOREIGN KEYS ====================

    await queryRunner.createForeignKey(
      ticketCancellationTableName,
      new TableForeignKey({
        name: 'FK_ticket_cancellation_flight_ticket',
        columnNames: ['flight_ticket_id'],
        referencedTableName: flightTicketTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    // ==================== TICKET CANCELLATION INDEXES ====================

    await queryRunner.createIndices(ticketCancellationTableName, [
      new TableIndex({
        name: 'UQ_ticket_cancellation_code',
        columnNames: ['cancellation_code'],
        isUnique: true,
      }),
      new TableIndex({
        name: 'IDX_ticket_cancellation_ticket',
        columnNames: ['flight_ticket_id'],
      }),
      new TableIndex({
        name: 'IDX_ticket_cancellation_user',
        columnNames: ['user_id'],
      }),
      new TableIndex({
        name: 'IDX_ticket_cancellation_status',
        columnNames: ['status'],
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable(EntityNames.TicketCancellation, true);
  }
}
