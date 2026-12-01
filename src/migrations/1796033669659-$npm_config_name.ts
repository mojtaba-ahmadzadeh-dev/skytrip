
import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateAirline1796033669659 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.Airline;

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
            name: 'persianName',
            type: 'varchar',
            length: '150',
            isNullable: true,
          },
          {
            name: 'iataCode',
            type: 'varchar',
            length: '2',
            isNullable: false,
          },
          {
            name: 'icaoCode',
            type: 'varchar',
            length: '3',
            isNullable: true,
          },
          {
            name: 'country',
            type: 'varchar',
            length: '100',
            isNullable: false,
          },
          {
            name: 'countryCode',
            type: 'varchar',
            length: '2',
            isNullable: false,
          },
          {
            name: 'logo',
            type: 'varchar',
            length: '500',
            isNullable: true,
          },
          {
            name: 'website',
            type: 'varchar',
            length: '255',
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
        ],
      }),
      true,
    );

    await queryRunner.createIndex(
      tableName,
      new TableIndex({
        name: 'UQ_airline_iata_code',
        columnNames: ['iataCode'],
        isUnique: true,
      }),
    );

    await queryRunner.createIndex(
      tableName,
      new TableIndex({
        name: 'UQ_airline_icao_code',
        columnNames: ['icaoCode'],
        isUnique: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const tableName = EntityNames.Airline;

    const tableExists = await queryRunner.hasTable(tableName);

    if (!tableExists) return;

    await queryRunner.dropTable(tableName);
  }
}
