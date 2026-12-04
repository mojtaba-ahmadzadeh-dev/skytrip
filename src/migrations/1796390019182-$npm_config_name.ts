import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDeletedAtToFlightFare1796390019182
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "flight_fare"
      ADD COLUMN "deleted_at" TIMESTAMP NULL DEFAULT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "flight_fare"
      DROP COLUMN "deleted_at"
    `);
  }
}