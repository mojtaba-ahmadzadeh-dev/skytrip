import {
  MigrationInterface,
  QueryRunner,
  TableColumn,
  TableForeignKey,
  TableIndex,
} from 'typeorm';
import { EntityNames } from '../common/enums/entity.enum.js';

export class AddFlightFareIdToBooking1796400000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const bookingTable = EntityNames.Booking;
    const flightFareTable = EntityNames.FlightFare;

    await queryRunner.addColumn(
      bookingTable,
      new TableColumn({
        name: 'flight_fare_id',
        type: 'int',
        isNullable: true,
      }),
    );

    await queryRunner.createIndex(
      bookingTable,
      new TableIndex({
        name: 'IDX_booking_flight_fare_id',
        columnNames: ['flight_fare_id'],
      }),
    );

    await queryRunner.createForeignKey(
      bookingTable,
      new TableForeignKey({
        name: 'FK_booking_flight_fare',
        columnNames: ['flight_fare_id'],
        referencedTableName: flightFareTable,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const bookingTable = EntityNames.Booking;

    await queryRunner.dropForeignKey(bookingTable, 'FK_booking_flight_fare');

    await queryRunner.dropIndex(bookingTable, 'IDX_booking_flight_fare_id');

    await queryRunner.dropColumn(bookingTable, 'flight_fare_id');
  }
}
