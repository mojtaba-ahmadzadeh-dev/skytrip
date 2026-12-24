import {
  MigrationInterface,
  QueryRunner,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class DeleteOldChatRoomUserColumns1797933776031 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.ChatRooms;

    const table = await queryRunner.getTable(tableName);

    if (!table) {
      throw new Error(`Table ${tableName} does not exist.`);
    }

    const oldColumns = ['userOneId', 'userTwoId'];

    // Remove foreign keys
    const foreignKeys = table.foreignKeys.filter((foreignKey) =>
      foreignKey.columnNames.some((columnName) =>
        oldColumns.includes(columnName),
      ),
    );

    for (const foreignKey of foreignKeys) {
      await queryRunner.dropForeignKey(tableName, foreignKey);
    }

    // Remove indexes
    const updatedTable = await queryRunner.getTable(tableName);

    const indexes = updatedTable?.indices.filter((index) =>
      index.columnNames.some((columnName) => oldColumns.includes(columnName)),
    );

    for (const index of indexes ?? []) {
      await queryRunner.dropIndex(tableName, index);
    }

    // Remove old columns
    const finalTable = await queryRunner.getTable(tableName);

    for (const columnName of oldColumns) {
      const column = finalTable?.findColumnByName(columnName);

      if (column) {
        await queryRunner.dropColumn(tableName, column);
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Intentionally empty.
    // Restoring these columns would require reconstructing
    // their original values, which cannot be recovered after removal.
  }
}
