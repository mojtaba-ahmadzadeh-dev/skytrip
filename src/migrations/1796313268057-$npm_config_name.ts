import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateBooking1796313268057 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const bookingTableName = EntityNames.Booking;
    const bookingPassengerTableName = EntityNames.BookingPassenger;

    const userTableName = EntityNames.UserEntity;
    const flightTableName = EntityNames.Flight;
    const passengerTableName = EntityNames.Passenger;

    // ==================== BOOKING TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: bookingTableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'booking_code',
            type: 'varchar',
            length: '20',
            isNullable: false,
          },
          {
            name: 'user_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'flight_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'status',
            type: 'enum',
            enum: ['pending', 'confirmed', 'cancelled', 'expired'],
            default: "'pending'",
            isNullable: false,
          },
          {
            name: 'total_price',
            type: 'decimal',
            precision: 12,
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
            name: 'expires_at',
            type: 'timestamp',
            isNullable: false,
          },
          {
            name: 'confirmed_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'cancelled_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'deleted_at',
            type: 'timestamp',
            isNullable: true,
          },
        ],
      }),
    );

    // Booking Foreign Keys

    await queryRunner.createForeignKeys(bookingTableName, [
      new TableForeignKey({
        name: 'FK_booking_user',
        columnNames: ['user_id'],
        referencedTableName: userTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_booking_flight',
        columnNames: ['flight_id'],
        referencedTableName: flightTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    ]);

    // Booking Indexes

    await queryRunner.createIndices(bookingTableName, [
      new TableIndex({
        name: 'UQ_booking_booking_code',
        columnNames: ['booking_code'],
        isUnique: true,
      }),
      new TableIndex({
        name: 'IDX_booking_user_id',
        columnNames: ['user_id'],
      }),
      new TableIndex({
        name: 'IDX_booking_flight_id',
        columnNames: ['flight_id'],
      }),
    ]);

    // ==================== BOOKING PASSENGER TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: bookingPassengerTableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'booking_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'passenger_id',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'first_name',
            type: 'varchar',
            length: '100',
            isNullable: false,
          },
          {
            name: 'last_name',
            type: 'varchar',
            length: '100',
            isNullable: false,
          },
          {
            name: 'birth_date',
            type: 'date',
            isNullable: false,
          },
          {
            name: 'gender',
            type: 'enum',
            enum: ['male', 'female'],
            isNullable: false,
          },
          {
            name: 'national_code',
            type: 'varchar',
            length: '20',
            isNullable: false,
          },
          {
            name: 'passport_number',
            type: 'varchar',
            length: '30',
            isNullable: true,
          },
          {
            name: 'nationality',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'deleted_at',
            type: 'timestamp',
            isNullable: true,
          },
        ],
      }),
    );

    // Booking Passenger Foreign Keys

    await queryRunner.createForeignKeys(bookingPassengerTableName, [
      new TableForeignKey({
        name: 'FK_booking_passenger_booking',
        columnNames: ['booking_id'],
        referencedTableName: bookingTableName,
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_booking_passenger_passenger',
        columnNames: ['passenger_id'],
        referencedTableName: passengerTableName,
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      }),
    ]);

    // Booking Passenger Indexes

    await queryRunner.createIndices(bookingPassengerTableName, [
      new TableIndex({
        name: 'IDX_booking_passenger_booking_id',
        columnNames: ['booking_id'],
      }),
      new TableIndex({
        name: 'IDX_booking_passenger_passenger_id',
        columnNames: ['passenger_id'],
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable(EntityNames.BookingPassenger, true);
    await queryRunner.dropTable(EntityNames.Booking, true);
  }
}
