
import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class AddTitleToChatRooms1797932071724
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.ChatRooms;

    const table = await queryRunner.getTable(tableName);

    if (!table) {
      throw new Error(`Table ${tableName} does not exist.`);
    }

    const titleColumnExists = table.findColumnByName('title');

    if (!titleColumnExists) {
      await queryRunner.addColumn(
        tableName,
        new TableColumn({
          name: 'title',
          type: 'varchar',
          length: '255',
          isNullable: false,
          default: "'گفتگوی جدید'",
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.ChatRooms;

    const table = await queryRunner.getTable(tableName);

    if (table?.findColumnByName('title')) {
      await queryRunner.dropColumn(tableName, 'title');
    }
  }
}
