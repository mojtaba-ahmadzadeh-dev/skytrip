import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateNotification1796914478258 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const notificationTableName = EntityNames.Notifications;
    const userTableName = EntityNames.UserEntity;

    // ==================== NOTIFICATION TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: notificationTableName,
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
          },
          {
            name: 'title',
            type: 'varchar',
            length: '150',
            isNullable: false,
          },
          {
            name: 'message',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'type',
            type: 'enum',
            enumName: 'notification_type_enum',
            enum: [
              'system',
              'booking',
              'payment',
              'flight',
              'flight_ticket',
              'ticket_cancellation',
              'refund',
              'wallet',
              'withdrawal',
            ],
            isNullable: false,
          },
          {
            name: 'status',
            type: 'enum',
            enumName: 'notification_status_enum',
            enum: ['unread', 'read'],
            default: "'unread'",
            isNullable: false,
          },
          {
            name: 'reference_type',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'reference_id',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'metadata',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'read_at',
            type: 'timestamp with time zone',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp with time zone',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
          {
            name: 'updated_at',
            type: 'timestamp with time zone',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
        ],
      }),
    );

    // ==================== NOTIFICATION FOREIGN KEYS ====================

    await queryRunner.createForeignKey(
      notificationTableName,
      new TableForeignKey({
        name: 'FK_notification_user',
        columnNames: ['user_id'],
        referencedTableName: userTableName,
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
    );

    // ==================== NOTIFICATION INDEXES ====================

    await queryRunner.createIndex(
      notificationTableName,
      new TableIndex({
        name: 'IDX_notification_user_created',
        columnNames: ['user_id', 'created_at'],
      }),
    );

    await queryRunner.createIndex(
      notificationTableName,
      new TableIndex({
        name: 'IDX_notification_user_status',
        columnNames: ['user_id', 'status'],
      }),
    );

    await queryRunner.createIndex(
      notificationTableName,
      new TableIndex({
        name: 'IDX_notification_reference',
        columnNames: ['reference_type', 'reference_id'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // ==================== DROP NOTIFICATION TABLE ====================

    await queryRunner.dropTable(EntityNames.Notifications, true);
  }
}
