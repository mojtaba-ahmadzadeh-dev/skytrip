import {
  MigrationInterface,
  QueryRunner,
  TableForeignKey,
  TableIndex,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class AddTicketRelationToChatRoom1798000000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const chatRoomsTable = EntityNames.ChatRooms;
    const ticketsTable = EntityNames.tickets;

    await queryRunner.query(`
      ALTER TABLE "${chatRoomsTable}"
      ADD COLUMN "ticketId" integer;
    `);

    await queryRunner.createForeignKey(
      chatRoomsTable,
      new TableForeignKey({
        name: 'FK_chat_rooms_ticket_id',
        columnNames: ['ticketId'],
        referencedTableName: ticketsTable,
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createIndex(
      chatRoomsTable,
      new TableIndex({
        name: 'UQ_chat_rooms_ticket_id',
        columnNames: ['ticketId'],
        isUnique: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const chatRoomsTable = EntityNames.ChatRooms;

    await queryRunner.dropIndex(chatRoomsTable, 'UQ_chat_rooms_ticket_id');

    await queryRunner.dropForeignKey(chatRoomsTable, 'FK_chat_rooms_ticket_id');

    await queryRunner.query(`
      ALTER TABLE "${chatRoomsTable}"
      DROP COLUMN "ticketId";
    `);
  }
}
