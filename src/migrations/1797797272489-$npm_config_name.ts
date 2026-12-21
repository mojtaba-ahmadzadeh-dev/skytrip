
import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class UpdateTicketId1797797272489 implements MigrationInterface {

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropPrimaryKey(EntityNames.tickets);

    await queryRunner.changeColumn(
      EntityNames.tickets,
      'id',
      new TableColumn({
        name: 'id',
        type: 'int',
        isPrimary: true,
        isGenerated: true,
        generationStrategy: 'increment',
        isNullable: false,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropPrimaryKey(EntityNames.tickets);

    await queryRunner.changeColumn(
      EntityNames.tickets,
      'id',
      new TableColumn({
        name: 'id',
        type: 'uuid',
        isPrimary: true,
        isNullable: false,
        default: 'gen_random_uuid()',
      }),
    );
  }
}
