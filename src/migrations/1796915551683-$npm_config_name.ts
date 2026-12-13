import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class UpdateNotificationColumns1796915000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.Notifications;

    const columns = [
      ['user_id', 'userId'],
      ['reference_type', 'referenceType'],
      ['reference_id', 'referenceId'],
      ['read_at', 'readAt'],
      ['created_at', 'createdAt'],
      ['updated_at', 'updatedAt'],
    ];

    for (const [oldName, newName] of columns) {
      const column = await queryRunner.getTable(tableName);

      if (
        column?.findColumnByName(oldName) &&
        !column.findColumnByName(newName)
      ) {
        await queryRunner.renameColumn(
          tableName,
          oldName,
          newName,
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.Notifications;

    const columns = [
      ['updatedAt', 'updated_at'],
      ['createdAt', 'created_at'],
      ['readAt', 'read_at'],
      ['referenceId', 'reference_id'],
      ['referenceType', 'reference_type'],
      ['userId', 'user_id'],
    ];

    for (const [oldName, newName] of columns) {
      const column = await queryRunner.getTable(tableName);

      if (
        column?.findColumnByName(oldName) &&
        !column.findColumnByName(newName)
      ) {
        await queryRunner.renameColumn(
          tableName,
          oldName,
          newName,
        );
      }
    }
  }
}