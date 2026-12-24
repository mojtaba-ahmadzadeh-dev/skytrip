
import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateChatTables1797887416727
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const chatRoomTableName = EntityNames.ChatRooms;
    const chatMessageTableName = EntityNames.ChatMessage;
    const userTableName = EntityNames.UserEntity;

    // ==================== CHAT ROOM TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: chatRoomTableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'userOneId',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'userTwoId',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'lastMessageAt',
            type: 'timestamp',
            isNullable: true,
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
        ],
        uniques: [
          {
            name: 'UQ_chat_rooms_user_pair',
            columnNames: ['userOneId', 'userTwoId'],
          },
        ],
        checks: [
          {
            name: 'CHK_chat_rooms_user_pair',
            expression: '"userOneId" < "userTwoId"',
          },
        ],
      }),
    );

    // ==================== CHAT ROOM FOREIGN KEYS ====================

    await queryRunner.createForeignKeys(chatRoomTableName, [
      new TableForeignKey({
        name: 'FK_chat_rooms_user_one',
        columnNames: ['userOneId'],
        referencedTableName: userTableName,
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_chat_rooms_user_two',
        columnNames: ['userTwoId'],
        referencedTableName: userTableName,
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
    ]);

    // ==================== CHAT ROOM INDEXES ====================

    await queryRunner.createIndex(
      chatRoomTableName,
      new TableIndex({
        name: 'IDX_chat_rooms_user_one',
        columnNames: ['userOneId'],
      }),
    );

    await queryRunner.createIndex(
      chatRoomTableName,
      new TableIndex({
        name: 'IDX_chat_rooms_user_two',
        columnNames: ['userTwoId'],
      }),
    );

    // ==================== CHAT MESSAGE TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: chatMessageTableName,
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
            isNullable: false,
          },
          {
            name: 'senderId',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'content',
            type: 'text',
            isNullable: false,
          },
          {
            name: 'type',
            type: 'enum',
            enumName: 'chat_messages_type_enum',
            enum: ['text', 'image', 'file'],
            default: "'text'",
            isNullable: false,
          },
          {
            name: 'status',
            type: 'enum',
            enumName: 'chat_messages_status_enum',
            enum: ['sent', 'delivered', 'read'],
            default: "'sent'",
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
            name: 'deletedAt',
            type: 'timestamp',
            isNullable: true,
          },
        ],
      }),
    );

    // ==================== CHAT MESSAGE FOREIGN KEYS ====================

    await queryRunner.createForeignKeys(chatMessageTableName, [
      new TableForeignKey({
        name: 'FK_chat_messages_room',
        columnNames: ['roomId'],
        referencedTableName: chatRoomTableName,
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_chat_messages_sender',
        columnNames: ['senderId'],
        referencedTableName: userTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    ]);

    // ==================== CHAT MESSAGE INDEXES ====================

    await queryRunner.createIndex(
      chatMessageTableName,
      new TableIndex({
        name: 'IDX_chat_messages_room_created_at',
        columnNames: ['roomId', 'createdAt'],
      }),
    );

    await queryRunner.createIndex(
      chatMessageTableName,
      new TableIndex({
        name: 'IDX_chat_messages_sender_id',
        columnNames: ['senderId'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable(EntityNames.ChatMessage, true);
    await queryRunner.dropTable(EntityNames.ChatRooms, true);
  }
}
