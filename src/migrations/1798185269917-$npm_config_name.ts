import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateChatQueueTables1798135000000 implements MigrationInterface {
  private readonly supportAgentTable = EntityNames.ChatSupportAgents;

  private readonly queueJobTable = EntityNames.ChatQueueJobs;

  private readonly assignmentHistoryTable = EntityNames.ChatAssignmentHistories;

  private readonly userTable = EntityNames.UserEntity;
  private readonly chatRoomTable = EntityNames.ChatRooms;

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Chat Support Agents
    const supportAgentExists = await queryRunner.hasTable(
      this.supportAgentTable,
    );

    if (!supportAgentExists) {
      await queryRunner.createTable(
        new Table({
          name: this.supportAgentTable,
          columns: [
            {
              name: 'id',
              type: 'int',
              isPrimary: true,
              isGenerated: true,
              generationStrategy: 'increment',
            },
            {
              name: 'userId',
              type: 'int',
              isUnique: true,
            },
            {
              name: 'isAvailable',
              type: 'boolean',
              default: true,
            },
            {
              name: 'maxActiveChats',
              type: 'int',
              default: 5,
            },
            {
              name: 'lastAssignedAt',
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
      );

      await queryRunner.createForeignKey(
        this.supportAgentTable,
        new TableForeignKey({
          name: 'FK_chat_support_agents_user_id',
          columnNames: ['userId'],
          referencedTableName: this.userTable,
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
          onUpdate: 'CASCADE',
        }),
      );

      await queryRunner.createIndex(
        this.supportAgentTable,
        new TableIndex({
          name: 'IDX_chat_support_agents_availability',
          columnNames: ['isAvailable'],
        }),
      );

      await queryRunner.createIndex(
        this.supportAgentTable,
        new TableIndex({
          name: 'IDX_chat_support_agents_last_assigned_at',
          columnNames: ['lastAssignedAt'],
        }),
      );
    }

    // 2. Chat Queue Jobs
    const queueJobExists = await queryRunner.hasTable(this.queueJobTable);

    if (!queueJobExists) {
      await queryRunner.createTable(
        new Table({
          name: this.queueJobTable,
          columns: [
            {
              name: 'id',
              type: 'int',
              isPrimary: true,
              isGenerated: true,
              generationStrategy: 'increment',
            },
            {
              name: 'roomId',
              type: 'int',
              isUnique: true,
            },
            {
              name: 'status',
              type: 'enum',
              enum: [
                'waiting',
                'processing',
                'completed',
                'failed',
                'cancelled',
              ],
              default: "'waiting'",
            },
            {
              name: 'attempts',
              type: 'int',
              default: 0,
            },
            {
              name: 'lastError',
              type: 'text',
              isNullable: true,
            },
            {
              name: 'availableAt',
              type: 'timestamp',
              isNullable: true,
            },
            {
              name: 'processedAt',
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
      );

      await queryRunner.createForeignKey(
        this.queueJobTable,
        new TableForeignKey({
          name: 'FK_chat_queue_jobs_room_id',
          columnNames: ['roomId'],
          referencedTableName: this.chatRoomTable,
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
          onUpdate: 'CASCADE',
        }),
      );

      await queryRunner.createIndex(
        this.queueJobTable,
        new TableIndex({
          name: 'IDX_chat_queue_jobs_status_created_at',
          columnNames: ['status', 'createdAt'],
        }),
      );

      await queryRunner.createIndex(
        this.queueJobTable,
        new TableIndex({
          name: 'IDX_chat_queue_jobs_available_at',
          columnNames: ['availableAt'],
        }),
      );
    }

    // 3. Chat Assignment Histories
    const assignmentHistoryExists = await queryRunner.hasTable(
      this.assignmentHistoryTable,
    );

    if (!assignmentHistoryExists) {
      await queryRunner.createTable(
        new Table({
          name: this.assignmentHistoryTable,
          columns: [
            {
              name: 'id',
              type: 'int',
              isPrimary: true,
              isGenerated: true,
              generationStrategy: 'increment',
            },
            {
              name: 'roomId',
              type: 'int',
            },
            {
              name: 'previousSupportId',
              type: 'int',
              isNullable: true,
            },
            {
              name: 'newSupportId',
              type: 'int',
              isNullable: true,
            },
            {
              name: 'assignedBy',
              type: 'int',
              isNullable: true,
            },
            {
              name: 'assignmentType',
              type: 'enum',
              enum: ['auto', 'manual', 'reassign', 'unassign'],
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
      );

      await queryRunner.createForeignKey(
        this.assignmentHistoryTable,
        new TableForeignKey({
          name: 'FK_chat_assignment_history_room_id',
          columnNames: ['roomId'],
          referencedTableName: this.chatRoomTable,
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
          onUpdate: 'CASCADE',
        }),
      );

      await queryRunner.createForeignKey(
        this.assignmentHistoryTable,
        new TableForeignKey({
          name: 'FK_chat_assignment_history_previous_support_id',
          columnNames: ['previousSupportId'],
          referencedTableName: this.userTable,
          referencedColumnNames: ['id'],
          onDelete: 'SET NULL',
          onUpdate: 'CASCADE',
        }),
      );

      await queryRunner.createForeignKey(
        this.assignmentHistoryTable,
        new TableForeignKey({
          name: 'FK_chat_assignment_history_new_support_id',
          columnNames: ['newSupportId'],
          referencedTableName: this.userTable,
          referencedColumnNames: ['id'],
          onDelete: 'SET NULL',
          onUpdate: 'CASCADE',
        }),
      );

      await queryRunner.createForeignKey(
        this.assignmentHistoryTable,
        new TableForeignKey({
          name: 'FK_chat_assignment_history_assigned_by',
          columnNames: ['assignedBy'],
          referencedTableName: this.userTable,
          referencedColumnNames: ['id'],
          onDelete: 'SET NULL',
          onUpdate: 'CASCADE',
        }),
      );

      await queryRunner.createIndex(
        this.assignmentHistoryTable,
        new TableIndex({
          name: 'IDX_chat_assignment_history_room_created_at',
          columnNames: ['roomId', 'createdAt'],
        }),
      );

      await queryRunner.createIndex(
        this.assignmentHistoryTable,
        new TableIndex({
          name: 'IDX_chat_assignment_history_new_support_id',
          columnNames: ['newSupportId'],
        }),
      );

      await queryRunner.createIndex(
        this.assignmentHistoryTable,
        new TableIndex({
          name: 'IDX_chat_assignment_history_previous_support_id',
          columnNames: ['previousSupportId'],
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop only tables created by this migration.
    if (await queryRunner.hasTable(this.assignmentHistoryTable)) {
      await queryRunner.dropTable(this.assignmentHistoryTable, true);
    }

    if (await queryRunner.hasTable(this.queueJobTable)) {
      await queryRunner.dropTable(this.queueJobTable, true);
    }

    if (await queryRunner.hasTable(this.supportAgentTable)) {
      await queryRunner.dropTable(this.supportAgentTable, true);
    }
  }
}
