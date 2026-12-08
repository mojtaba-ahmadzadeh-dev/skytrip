
import {
  MigrationInterface,
  QueryRunner,
} from 'typeorm';

import { EntityNames } from '../common/enums/entity.enum.js';

export class BackfillWalletForExistingUsers1796739000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const walletTableName = EntityNames.Wallet;
    const userTableName = EntityNames.UserEntity;

    await queryRunner.query(`
      INSERT INTO "${walletTableName}" (
        "user_id",
        "balance",
        "currency",
        "is_active",
        "created_at",
        "updated_at"
      )
      SELECT
        "users"."id",
        0,
        'IRR',
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      FROM "${userTableName}" AS "users"
      WHERE NOT EXISTS (
        SELECT 1
        FROM "${walletTableName}" AS "wallets"
        WHERE "wallets"."user_id" = "users"."id"
      )
      ON CONFLICT ("user_id") DO NOTHING;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // This migration inserts wallet records for existing users.
    // We intentionally keep them during rollback because
    // they may have been used for financial transactions.
  }
}
