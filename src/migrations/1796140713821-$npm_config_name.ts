import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateAircraft1796140713821 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.Aircraft;

    const tableExists = await queryRunner.hasTable(tableName);

    if (tableExists) return;

    await queryRunner.createTable(
      new Table({
        name: tableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'name',
            type: 'varchar',
            length: '150',
            isNullable: false,
          },
          {
            name: 'manufacturer',
            type: 'varchar',
            length: '100',
            isNullable: false,
          },
          {
            name: 'model',
            type: 'varchar',
            length: '100',
            isNullable: false,
          },
          {
            name: 'iataCode',
            type: 'varchar',
            length: '3',
            isNullable: false,
          },
          {
            name: 'icaoCode',
            type: 'varchar',
            length: '4',
            isNullable: false,
          },
          {
            name: 'aircraftType',
            type: 'varchar',
            length: '30',
            isNullable: false,
          },
          {
            name: 'capacity',
            type: 'smallint',
            isNullable: true,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'isActive',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
          {
            name: 'deleted_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      tableName,
      new TableIndex({
        name: 'UQ_aircraft_iata_code',
        columnNames: ['iataCode'],
        isUnique: true,
      }),
    );

    await queryRunner.createIndex(
      tableName,
      new TableIndex({
        name: 'UQ_aircraft_icao_code',
        columnNames: ['icaoCode'],
        isUnique: true,
      }),
    );

    await queryRunner.createIndex(
      tableName,
      new TableIndex({
        name: 'UQ_aircraft_manufacturer_model',
        columnNames: ['manufacturer', 'model'],
        isUnique: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.Aircraft;

    const tableExists = await queryRunner.hasTable(tableName);

    if (!tableExists) return;

    await queryRunner.dropTable(tableName);
  }
}
