import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateTicket1797796694229 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const ticketTableName = EntityNames.tickets;
    const userTableName = EntityNames.UserEntity;

    // ==================== TICKET TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: ticketTableName,
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'gen_random_uuid()',
          },
          {
            name: 'title',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'status',
            type: 'enum',
            enumName: 'tickets_status_enum',
            enum: ['OPEN', 'IN_PROGRESS', 'PENDING', 'RESOLVED', 'CLOSED'],
            default: "'OPEN'",
            isNullable: false,
          },
          {
            name: 'priority',
            type: 'enum',
            enumName: 'tickets_priority_enum',
            enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'],
            default: "'MEDIUM'",
            isNullable: false,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
          {
            name: 'closedAt',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'dueDate',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'userId',
            type: 'int',
            isNullable: false,
          },
        ],
      }),
    );

    // ==================== TICKET FOREIGN KEYS ====================

    await queryRunner.createForeignKey(
      ticketTableName,
      new TableForeignKey({
        name: 'FK_ticket_user',
        columnNames: ['userId'],
        referencedTableName: userTableName,
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
    );

    // ==================== TICKET INDEXES ====================

    await queryRunner.createIndex(
      ticketTableName,
      new TableIndex({
        name: 'IDX_ticket_user',
        columnNames: ['userId'],
      }),
    );

    await queryRunner.createIndex(
      ticketTableName,
      new TableIndex({
        name: 'IDX_ticket_status',
        columnNames: ['status'],
      }),
    );

    await queryRunner.createIndex(
      ticketTableName,
      new TableIndex({
        name: 'IDX_ticket_priority',
        columnNames: ['priority'],
      }),
    );

    await queryRunner.createIndex(
      ticketTableName,
      new TableIndex({
        name: 'IDX_ticket_createdAt',
        columnNames: ['createdAt'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // ==================== DROP TICKET TABLE ====================

    await queryRunner.dropTable(EntityNames.tickets, true);
  }
}
