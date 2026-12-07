
import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { EntityNames } from '../common/enums/entity.enum.js';

export class AddCancellationRulesToFlightFare1796654236722
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.FlightFare;

    const hasColumn = await queryRunner.hasColumn(
      tableName,
      'cancellation_rules',
    );

    if (!hasColumn) {
      await queryRunner.addColumn(
        tableName,
        new TableColumn({
          name: 'cancellation_rules',
          type: 'jsonb',
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.FlightFare;

    const hasColumn = await queryRunner.hasColumn(
      tableName,
      'cancellation_rules',
    );

    if (hasColumn) {
      await queryRunner.dropColumn(tableName, 'cancellation_rules');
    }
  }
}
