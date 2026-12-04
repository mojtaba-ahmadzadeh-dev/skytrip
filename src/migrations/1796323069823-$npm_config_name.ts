import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

export class AddFlightFare1796323069823 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'flight_fare',
        columns: [
          {
            name: 'id',
            type: 'integer',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'flight_id',
            type: 'integer',
            isNullable: false,
          },
          {
            name: 'fare_name',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'fare_class',
            type: 'enum',
            enum: ['economy', 'premium_economy', 'business', 'first'],
            enumName: 'flight_fare_class_enum',
            isNullable: false,
          },
          {
            name: 'price',
            type: 'decimal',
            precision: 15,
            scale: 2,
            isNullable: false,
          },
          {
            name: 'currency',
            type: 'varchar',
            length: '3',
            default: "'IRR'",
            isNullable: false,
          },
          {
            name: 'baggage_allowance_kg',
            type: 'integer',
            default: 20,
            isNullable: false,
          },
          {
            name: 'cabin_baggage_allowance_kg',
            type: 'integer',
            default: 5,
            isNullable: false,
          },
          {
            name: 'is_refundable',
            type: 'boolean',
            default: false,
            isNullable: false,
          },
          {
            name: 'refund_policy',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'is_changeable',
            type: 'boolean',
            default: false,
            isNullable: false,
          },
          {
            name: 'change_policy',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
        ],
        indices: [
          new TableIndex({
            name: 'IDX_flight_fare_flight',
            columnNames: ['flight_id'],
          }),
          new TableIndex({
            name: 'IDX_flight_fare_class',
            columnNames: ['fare_class'],
          }),
          new TableIndex({
            name: 'IDX_flight_fare_active',
            columnNames: ['is_active'],
          }),
        ],
        foreignKeys: [
          new TableForeignKey({
            name: 'FK_flight_fare_flight',
            columnNames: ['flight_id'],
            referencedTableName: 'flight',
            referencedColumnNames: ['id'],
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE',
          }),
        ],
        checks: [
          {
            name: 'CHK_flight_fare_price_positive',
            expression: '"price" > 0',
          },
          {
            name: 'CHK_flight_fare_baggage_non_negative',
            expression: '"baggage_allowance_kg" >= 0',
          },
          {
            name: 'CHK_flight_fare_cabin_baggage_non_negative',
            expression: '"cabin_baggage_allowance_kg" >= 0',
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('flight_fare', true);

    await queryRunner.query(`
      DROP TYPE IF EXISTS "flight_fare_class_enum";
    `);
  }
}
