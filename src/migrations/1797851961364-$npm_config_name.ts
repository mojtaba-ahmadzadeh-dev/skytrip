import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDeletedAtToTickets1797880000000
  implements MigrationInterface
{
  name = 'AddDeletedAtToTickets1797880000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "tickets"
      ADD COLUMN "deletedAt" TIMESTAMP NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "tickets"
      DROP COLUMN "deletedAt";
    `);
  }
}