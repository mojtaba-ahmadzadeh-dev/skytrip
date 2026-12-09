
import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddWalletRefundReferenceIndex1796810000000
  implements MigrationInterface
{
  name = 'AddWalletRefundReferenceIndex1796810000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check for existing duplicate refund references before creating the index.
    const duplicates = await queryRunner.query(`
      SELECT reference_id, COUNT(*) AS count
      FROM wallet_transaction
      WHERE type = 'refund'
        AND reference_id IS NOT NULL
      GROUP BY reference_id
      HAVING COUNT(*) > 1
    `);

    if (duplicates.length > 0) {
      throw new Error(
        'Cannot create refund reference unique index: duplicate refund references already exist.',
      );
    }

    // Prevent multiple successful or pending refund transactions
    // from being registered for the same reference.
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_wallet_transaction_refund_reference"
      ON "wallet_transaction" ("reference_id")
      WHERE "type" = 'refund'
        AND "reference_id" IS NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX IF EXISTS "UQ_wallet_transaction_refund_reference"
    `);
  }
}
