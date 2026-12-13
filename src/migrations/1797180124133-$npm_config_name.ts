import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class AddDeletedAtToNotifications1797180000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.Notifications;

    const tableExists = await queryRunner.hasTable(tableName);

    if (!tableExists) {
      throw new Error(`Table ${tableName} does not exist.`);
    }

    const columnExists = await queryRunner.hasColumn(
      tableName,
      'deletedAt',
    );

    if (!columnExists) {
      await queryRunner.addColumn(
        tableName,
        new TableColumn({
          name: 'deletedAt',
          type: 'timestamp',
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.Notifications;

    const tableExists = await queryRunner.hasTable(tableName);

    if (!tableExists) return;

    const columnExists = await queryRunner.hasColumn(
      tableName,
      'deletedAt',
    );

    if (columnExists) {
      await queryRunner.dropColumn(tableName, 'deletedAt');
    }
  }
}