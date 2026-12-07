import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { EntityNames } from '../common/enums/entity.enum.js';

export class AddCancellationRulesToFlightFare1796652011422
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const flightFareTable = EntityNames.FlightFare;

    await queryRunner.addColumn(
      flightFareTable,
      new TableColumn({
        name: 'cancellation_rules',
        type: 'jsonb',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const flightFareTable = EntityNames.FlightFare;

    await queryRunner.dropColumn(
      flightFareTable,
      'cancellation_rules',
    );
  }
}