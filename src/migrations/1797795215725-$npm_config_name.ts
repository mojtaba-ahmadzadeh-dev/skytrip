import { MigrationInterface, QueryRunner } from "typeorm";

export class DeleteSupportTables1797795215725
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // حذف جداول وابسته
    await queryRunner.query(`
      DROP TABLE IF EXISTS support_message CASCADE;
    `);

    await queryRunner.query(`
      DROP TABLE IF EXISTS support_rooms CASCADE;
    `);

    await queryRunner.query(`
      DROP TABLE IF EXISTS support_ticket CASCADE;
    `);

    await queryRunner.query(`
      DROP TABLE IF EXISTS support_category CASCADE;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE support_category (
        id SERIAL PRIMARY KEY
      );
    `);

    await queryRunner.query(`
      CREATE TABLE support_ticket (
        id SERIAL PRIMARY KEY
      );
    `);

    await queryRunner.query(`
      CREATE TABLE support_rooms (
        id SERIAL PRIMARY KEY
      );
    `);

    await queryRunner.query(`
      CREATE TABLE support_message (
        id SERIAL PRIMARY KEY
      );
    `);
  }
}