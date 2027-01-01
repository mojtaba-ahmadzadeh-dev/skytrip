import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class AddChatRoomAssignmentColumns1798134000000
  implements MigrationInterface
{
  private readonly chatRoomTable = EntityNames.ChatRooms;
  private readonly userTable = EntityNames.UserEntity;

  private readonly foreignKeyName =
    'FK_chat_rooms_assigned_support';

  private readonly indexName =
    'IDX_chat_rooms_assigned_support_id';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable(this.chatRoomTable);

    if (!table) {
      throw new Error(
        `Table "${this.chatRoomTable}" does not exist.`,
      );
    }

    // Add assignedSupportId
    if (!table.findColumnByName('assignedSupportId')) {
      await queryRunner.addColumn(
        this.chatRoomTable,
        new TableColumn({
          name: 'assignedSupportId',
          type: 'integer',
          isNullable: true,
        }),
      );
    }

    // Add assignedAt
    const updatedTable = await queryRunner.getTable(
      this.chatRoomTable,
    );

    if (!updatedTable?.findColumnByName('assignedAt')) {
      await queryRunner.addColumn(
        this.chatRoomTable,
        new TableColumn({
          name: 'assignedAt',
          type: 'timestamp',
          isNullable: true,
        }),
      );
    }

    // Add Foreign Key
    const currentTable = await queryRunner.getTable(
      this.chatRoomTable,
    );

    if (
      currentTable &&
      !currentTable.foreignKeys.some(
        (foreignKey) =>
          foreignKey.name === this.foreignKeyName,
      )
    ) {
      await queryRunner.createForeignKey(
        this.chatRoomTable,
        new TableForeignKey({
          name: this.foreignKeyName,
          columnNames: ['assignedSupportId'],
          referencedTableName: this.userTable,
          referencedColumnNames: ['id'],
          onDelete: 'SET NULL',
          onUpdate: 'CASCADE',
        }),
      );
    }

    // Add Index
    const finalTable = await queryRunner.getTable(
      this.chatRoomTable,
    );

    if (
      finalTable &&
      !finalTable.indices.some(
        (index) => index.name === this.indexName,
      )
    ) {
      await queryRunner.createIndex(
        this.chatRoomTable,
        new TableIndex({
          name: this.indexName,
          columnNames: ['assignedSupportId'],
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable(this.chatRoomTable);

    if (!table) {
      return;
    }

    // Drop Index
    const index = table.indices.find(
      (item) => item.name === this.indexName,
    );

    if (index) {
      await queryRunner.dropIndex(this.chatRoomTable, index);
    }

    // Drop Foreign Key
    const foreignKey = table.foreignKeys.find(
      (item) => item.name === this.foreignKeyName,
    );

    if (foreignKey) {
      await queryRunner.dropForeignKey(
        this.chatRoomTable,
        foreignKey,
      );
    }

    // Drop assignedAt
    const assignedAtColumn = table.findColumnByName('assignedAt');

    if (assignedAtColumn) {
      await queryRunner.dropColumn(
        this.chatRoomTable,
        'assignedAt',
      );
    }

    // Drop assignedSupportId
    const assignedSupportColumn =
      table.findColumnByName('assignedSupportId');

    if (assignedSupportColumn) {
      await queryRunner.dropColumn(
        this.chatRoomTable,
        'assignedSupportId',
      );
    }
  }
}