import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class UpdateChatTables1797933509524 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const chatRoomTableName = EntityNames.ChatRooms;
    const chatMessageTableName = EntityNames.ChatMessage;
    const userTableName = EntityNames.UserEntity;

    // =====================================================
    // CHAT ROOMS
    // =====================================================

    let roomTable = await queryRunner.getTable(chatRoomTableName);

    if (!roomTable) {
      throw new Error(`Table ${chatRoomTableName} does not exist.`);
    }

    // 1. Add userId as nullable temporarily
    if (!roomTable.findColumnByName('userId')) {
      await queryRunner.addColumn(
        chatRoomTableName,
        new TableColumn({
          name: 'userId',
          type: 'int',
          isNullable: true,
        }),
      );
    }

    // 2. Migrate old room ownership to userId
    await queryRunner.query(`
      UPDATE "${chatRoomTableName}"
      SET "userId" = "userOneId"
      WHERE "userId" IS NULL;
    `);

    // 3. Make userId required
    roomTable = await queryRunner.getTable(chatRoomTableName);

    const userIdColumn = roomTable?.findColumnByName('userId');

    if (userIdColumn?.isNullable) {
      await queryRunner.changeColumn(
        chatRoomTableName,
        userIdColumn,
        new TableColumn({
          name: 'userId',
          type: 'int',
          isNullable: false,
        }),
      );
    }

    // 4. Add title if it does not already exist
    roomTable = await queryRunner.getTable(chatRoomTableName);

    if (!roomTable?.findColumnByName('title')) {
      await queryRunner.addColumn(
        chatRoomTableName,
        new TableColumn({
          name: 'title',
          type: 'varchar',
          length: '255',
          default: "'گفتگوی جدید'",
          isNullable: false,
        }),
      );
    }

    // 5. Add status
    roomTable = await queryRunner.getTable(chatRoomTableName);

    if (!roomTable?.findColumnByName('status')) {
      await queryRunner.addColumn(
        chatRoomTableName,
        new TableColumn({
          name: 'status',
          type: 'enum',
          enumName: 'chat_rooms_status_enum',
          enum: ['open', 'closed'],
          default: "'open'",
          isNullable: false,
        }),
      );
    }

    // 6. Remove old unique constraint
    roomTable = await queryRunner.getTable(chatRoomTableName);

    const oldUnique = roomTable?.uniques.find(
      (unique) => unique.name === 'UQ_chat_rooms_user_pair',
    );

    if (oldUnique) {
      await queryRunner.dropUniqueConstraint(chatRoomTableName, oldUnique);
    }

    // 7. Remove old check constraint
    roomTable = await queryRunner.getTable(chatRoomTableName);

    const oldCheck = roomTable?.checks.find(
      (check) => check.name === 'CHK_chat_rooms_user_pair',
    );

    if (oldCheck) {
      await queryRunner.dropCheckConstraint(chatRoomTableName, oldCheck);
    }

    // 8. Make old columns nullable.
    // Keep their values so existing data is not lost.
    roomTable = await queryRunner.getTable(chatRoomTableName);

    for (const columnName of ['userOneId', 'userTwoId']) {
      const oldColumn = roomTable?.findColumnByName(columnName);

      if (oldColumn && !oldColumn.isNullable) {
        await queryRunner.changeColumn(
          chatRoomTableName,
          oldColumn,
          new TableColumn({
            name: columnName,
            type: 'int',
            isNullable: true,
          }),
        );
      }
    }

    // 9. Add new user foreign key
    roomTable = await queryRunner.getTable(chatRoomTableName);

    const userForeignKeyExists = roomTable?.foreignKeys.some(
      (foreignKey) => foreignKey.name === 'FK_chat_rooms_user',
    );

    if (!userForeignKeyExists) {
      await queryRunner.createForeignKey(
        chatRoomTableName,
        new TableForeignKey({
          name: 'FK_chat_rooms_user',
          columnNames: ['userId'],
          referencedTableName: userTableName,
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
          onUpdate: 'CASCADE',
        }),
      );
    }

    // 10. Add room indexes
    roomTable = await queryRunner.getTable(chatRoomTableName);

    const roomIndexes = [
      new TableIndex({
        name: 'IDX_chat_rooms_user_id',
        columnNames: ['userId'],
      }),
      new TableIndex({
        name: 'IDX_chat_rooms_status',
        columnNames: ['status'],
      }),
      new TableIndex({
        name: 'IDX_chat_rooms_last_message_at',
        columnNames: ['lastMessageAt'],
      }),
    ];

    for (const index of roomIndexes) {
      const exists = roomTable?.indices.some(
        (item) => item.name === index.name,
      );

      if (!exists) {
        await queryRunner.createIndex(chatRoomTableName, index);
      }
    }

    // =====================================================
    // CHAT MESSAGES
    // =====================================================

    let messageTable = await queryRunner.getTable(chatMessageTableName);

    if (!messageTable) {
      throw new Error(`Table ${chatMessageTableName} does not exist.`);
    }

    // 1. Add senderType
    if (!messageTable.findColumnByName('senderType')) {
      await queryRunner.addColumn(
        chatMessageTableName,
        new TableColumn({
          name: 'senderType',
          type: 'enum',
          enumName: 'chat_messages_sender_type_enum',
          enum: ['user', 'admin', 'system'],
          default: "'user'",
          isNullable: false,
        }),
      );
    }

    // 2. Add message status index
    messageTable = await queryRunner.getTable(chatMessageTableName);

    const statusIndexExists = messageTable?.indices.some(
      (index) => index.name === 'IDX_chat_messages_status',
    );

    if (!statusIndexExists) {
      await queryRunner.createIndex(
        chatMessageTableName,
        new TableIndex({
          name: 'IDX_chat_messages_status',
          columnNames: ['status'],
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const chatRoomTableName = EntityNames.ChatRooms;
    const chatMessageTableName = EntityNames.ChatMessage;

    // =====================================================
    // CHAT MESSAGES
    // =====================================================

    let messageTable = await queryRunner.getTable(chatMessageTableName);

    if (messageTable) {
      const statusIndex = messageTable.indices.find(
        (index) => index.name === 'IDX_chat_messages_status',
      );

      if (statusIndex) {
        await queryRunner.dropIndex(chatMessageTableName, statusIndex);
      }

      messageTable = await queryRunner.getTable(chatMessageTableName);

      const senderTypeColumn = messageTable?.findColumnByName('senderType');

      if (senderTypeColumn) {
        await queryRunner.dropColumn(chatMessageTableName, senderTypeColumn);
      }
    }

    // =====================================================
    // CHAT ROOMS
    // =====================================================

    let roomTable = await queryRunner.getTable(chatRoomTableName);

    if (roomTable) {
      const roomIndexNames = [
        'IDX_chat_rooms_user_id',
        'IDX_chat_rooms_status',
        'IDX_chat_rooms_last_message_at',
      ];

      for (const indexName of roomIndexNames) {
        roomTable = await queryRunner.getTable(chatRoomTableName);

        const index = roomTable?.indices.find(
          (item) => item.name === indexName,
        );

        if (index) {
          await queryRunner.dropIndex(chatRoomTableName, index);
        }
      }

      // Remove new user foreign key
      roomTable = await queryRunner.getTable(chatRoomTableName);

      const userForeignKey = roomTable?.foreignKeys.find(
        (foreignKey) => foreignKey.name === 'FK_chat_rooms_user',
      );

      if (userForeignKey) {
        await queryRunner.dropForeignKey(chatRoomTableName, userForeignKey);
      }

      // Remove new columns
      roomTable = await queryRunner.getTable(chatRoomTableName);

      const statusColumn = roomTable?.findColumnByName('status');

      if (statusColumn) {
        await queryRunner.dropColumn(chatRoomTableName, statusColumn);
      }

      roomTable = await queryRunner.getTable(chatRoomTableName);

      const userIdColumn = roomTable?.findColumnByName('userId');

      if (userIdColumn) {
        await queryRunner.dropColumn(chatRoomTableName, userIdColumn);
      }

      // title is intentionally preserved because it may
      // have been added by an earlier migration.
    }
  }
}
