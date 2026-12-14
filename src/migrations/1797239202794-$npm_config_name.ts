import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateSupport1797239202794 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const supportCategoryTable = EntityNames.SupportCategory;
    const supportTicketTable = EntityNames.SupportTicket;
    const supportMessageTable = EntityNames.SupportMessage;
    const userTable = EntityNames.UserEntity;

    // ==========================================
    // 1. Support Categories
    // ==========================================

    await queryRunner.createTable(
      new Table({
        name: supportCategoryTable,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'title',
            type: 'varchar',
            length: '100',
            isNullable: false,
          },
          {
            name: 'slug',
            type: 'varchar',
            length: '120',
            isNullable: false,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'isActive',
            type: 'boolean',
            default: true,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      supportCategoryTable,
      new TableIndex({
        name: 'IDX_support_category_slug',
        columnNames: ['slug'],
        isUnique: true,
      }),
    );

    // ==========================================
    // 2. Support Tickets
    // ==========================================

    await queryRunner.createTable(
      new Table({
        name: supportTicketTable,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'ticketCode',
            type: 'varchar',
            length: '30',
            isUnique: true,
            isNullable: false,
          },
          {
            name: 'userId',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'categoryId',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'assignedAdminId',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'subject',
            type: 'varchar',
            length: '200',
            isNullable: false,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'priority',
            type: 'enum',
            enum: ['low', 'normal', 'high', 'urgent'],
            default: "'normal'",
          },
          {
            name: 'status',
            type: 'enum',
            enum: [
              'open',
              'in_progress',
              'waiting_for_user',
              'waiting_for_support',
              'resolved',
              'closed',
            ],
            default: "'open'",
          },
          {
            name: 'lastMessageAt',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'resolvedAt',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'closedAt',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Ticket -> User

    await queryRunner.createForeignKey(
      supportTicketTable,
      new TableForeignKey({
        name: 'FK_support_ticket_user',
        columnNames: ['userId'],
        referencedTableName: userTable,
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
    );

    // Ticket -> Category

    await queryRunner.createForeignKey(
      supportTicketTable,
      new TableForeignKey({
        name: 'FK_support_ticket_category',
        columnNames: ['categoryId'],
        referencedTableName: supportCategoryTable,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    // Ticket -> Assigned Admin

    await queryRunner.createForeignKey(
      supportTicketTable,
      new TableForeignKey({
        name: 'FK_support_ticket_assigned_admin',
        columnNames: ['assignedAdminId'],
        referencedTableName: userTable,
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      }),
    );

    // Ticket Indexes

    await queryRunner.createIndex(
      supportTicketTable,
      new TableIndex({
        name: 'IDX_support_ticket_user_created',
        columnNames: ['userId', 'createdAt'],
      }),
    );

    await queryRunner.createIndex(
      supportTicketTable,
      new TableIndex({
        name: 'IDX_support_ticket_status',
        columnNames: ['status'],
      }),
    );

    await queryRunner.createIndex(
      supportTicketTable,
      new TableIndex({
        name: 'IDX_support_ticket_assigned_admin',
        columnNames: ['assignedAdminId'],
      }),
    );

    // ==========================================
    // 3. Support Messages
    // ==========================================

    await queryRunner.createTable(
      new Table({
        name: supportMessageTable,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'ticketId',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'senderId',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'senderType',
            type: 'enum',
            enum: ['user', 'admin', 'system'],
            isNullable: false,
          },
          {
            name: 'message',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'isInternal',
            type: 'boolean',
            default: false,
          },
          {
            name: 'readAt',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Message -> Ticket

    await queryRunner.createForeignKey(
      supportMessageTable,
      new TableForeignKey({
        name: 'FK_support_message_ticket',
        columnNames: ['ticketId'],
        referencedTableName: supportTicketTable,
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
    );

    // Message -> User

    await queryRunner.createForeignKey(
      supportMessageTable,
      new TableForeignKey({
        name: 'FK_support_message_sender',
        columnNames: ['senderId'],
        referencedTableName: userTable,
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
    );

    // Message Index

    await queryRunner.createIndex(
      supportMessageTable,
      new TableIndex({
        name: 'IDX_support_message_ticket_created',
        columnNames: ['ticketId', 'createdAt'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const supportCategoryTable = EntityNames.SupportCategory;
    const supportTicketTable = EntityNames.SupportTicket;
    const supportMessageTable = EntityNames.SupportMessage;

    // Drop tables in reverse dependency order

    await queryRunner.dropTable(supportMessageTable, true);
    await queryRunner.dropTable(supportTicketTable, true);
    await queryRunner.dropTable(supportCategoryTable, true);
  }
}
