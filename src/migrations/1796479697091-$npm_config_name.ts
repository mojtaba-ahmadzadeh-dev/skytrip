import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class CreateFlightTicket1796479697091 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const flightTicketTableName = EntityNames.FlightTicket;

    const bookingTableName = EntityNames.Booking;
    const bookingPassengerTableName = EntityNames.BookingPassenger;

    // ==================== FLIGHT TICKET TABLE ====================

    await queryRunner.createTable(
      new Table({
        name: flightTicketTableName,
        columns: [
          {
            name: 'id',
            type: 'int',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'increment',
          },
          {
            name: 'ticket_number',
            type: 'varchar',
            length: '20',
            isNullable: true,
          },
          {
            name: 'booking_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'booking_passenger_id',
            type: 'int',
            isNullable: false,
          },
          {
            name: 'status',
            type: 'enum',
            enum: [
              'pending_issuance',
              'issued',
              'issuance_failed',
              'cancelled',
              'refunded',
            ],
            default: "'pending_issuance'",
            isNullable: false,
          },
          {
            name: 'issued_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'cancelled_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'refunded_at',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'issue_failure_reason',
            type: 'text',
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
        ],
      }),
    );

    // ==================== FLIGHT TICKET FOREIGN KEYS ====================

    await queryRunner.createForeignKeys(flightTicketTableName, [
      new TableForeignKey({
        name: 'FK_flight_ticket_booking',
        columnNames: ['booking_id'],
        referencedTableName: bookingTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_flight_ticket_booking_passenger',
        columnNames: ['booking_passenger_id'],
        referencedTableName: bookingPassengerTableName,
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    ]);

    // ==================== FLIGHT TICKET INDEXES ====================

    await queryRunner.createIndices(flightTicketTableName, [
      new TableIndex({
        name: 'UQ_flight_ticket_number',
        columnNames: ['ticket_number'],
        isUnique: true,
      }),
      new TableIndex({
        name: 'IDX_flight_ticket_booking_id',
        columnNames: ['booking_id'],
      }),
      new TableIndex({
        name: 'IDX_flight_ticket_booking_passenger_id',
        columnNames: ['booking_passenger_id'],
      }),
    ]);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable(EntityNames.FlightTicket, true);
  }
}
