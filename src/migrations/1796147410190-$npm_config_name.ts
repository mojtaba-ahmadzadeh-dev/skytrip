import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class CreateFlight1796147410190 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create PostgreSQL Enum
    await queryRunner.query(`
      CREATE TYPE "flight_status_enum" AS ENUM (
        'scheduled',
        'boarding',
        'departed',
        'arrived',
        'delayed',
        'cancelled',
        'diverted'
      )
    `);

    // Create Flight Table
    await queryRunner.createTable(
      new Table({
        name: 'flight',
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'flight_number',
            type: 'varchar',
            length: '20',
            isNullable: false,
          },
          {
            name: 'airline_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'aircraft_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'origin_airport_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'destination_airport_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'departure_at',
            type: 'timestamptz',
            isNullable: false,
          },
          {
            name: 'arrival_at',
            type: 'timestamptz',
            isNullable: false,
          },
          {
            name: 'status',
            type: 'flight_status_enum',
            default: "'scheduled'",
            isNullable: false,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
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
        checks: [
          {
            name: 'CHK_flight_arrival_after_departure',
            expression: '"arrival_at" > "departure_at"',
          },
        ],
      }),
      true,
    );

    // Foreign Key: Airline
    await queryRunner.createForeignKey(
      'flight',
      new TableForeignKey({
        name: 'FK_flight_airline',
        columnNames: ['airline_id'],
        referencedTableName: 'airline',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    // Foreign Key: Aircraft
    await queryRunner.createForeignKey(
      'flight',
      new TableForeignKey({
        name: 'FK_flight_aircraft',
        columnNames: ['aircraft_id'],
        referencedTableName: 'aircraft',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    // Foreign Key: Origin Airport
    await queryRunner.createForeignKey(
      'flight',
      new TableForeignKey({
        name: 'FK_flight_origin_airport',
        columnNames: ['origin_airport_id'],
        referencedTableName: 'airport',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    // Foreign Key: Destination Airport
    await queryRunner.createForeignKey(
      'flight',
      new TableForeignKey({
        name: 'FK_flight_destination_airport',
        columnNames: ['destination_airport_id'],
        referencedTableName: 'airport',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    // Unique Index
    await queryRunner.createIndex(
      'flight',
      new TableIndex({
        name: 'UQ_flight_airline_number_departure',
        columnNames: ['airline_id', 'flight_number', 'departure_at'],
        isUnique: true,
      }),
    );

    // Origin Airport Index
    await queryRunner.createIndex(
      'flight',
      new TableIndex({
        name: 'IDX_flight_origin_departure',
        columnNames: ['origin_airport_id', 'departure_at'],
      }),
    );

    // Destination Airport Index
    await queryRunner.createIndex(
      'flight',
      new TableIndex({
        name: 'IDX_flight_destination_arrival',
        columnNames: ['destination_airport_id', 'arrival_at'],
      }),
    );

    // Status Index
    await queryRunner.createIndex(
      'flight',
      new TableIndex({
        name: 'IDX_flight_status',
        columnNames: ['status'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop Flight Table and its constraints/indexes
    await queryRunner.dropTable('flight', true);

    // Drop PostgreSQL Enum
    await queryRunner.query(`
      DROP TYPE IF EXISTS "flight_status_enum"
    `);
  }
}
