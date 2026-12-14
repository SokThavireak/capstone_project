import { MigrationInterface, QueryRunner } from 'typeorm';

export class RefundPayoutCurrencyAndRounding1700000000011 implements MigrationInterface {
  name = 'RefundPayoutCurrencyAndRounding1700000000011';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "refund_requests"
        ADD COLUMN IF NOT EXISTS "payout_currency" varchar(8) NOT NULL DEFAULT 'USD',
        ADD COLUMN IF NOT EXISTS "authorized_payout_amount" decimal(14,4),
        ADD COLUMN IF NOT EXISTS "refund_rounding_adjustment" decimal(14,4) NOT NULL DEFAULT 0.0000;
    `);
    await queryRunner.query(`
      ALTER TABLE "sale_returns"
        ADD COLUMN IF NOT EXISTS "payout_currency" varchar(8) NOT NULL DEFAULT 'USD',
        ADD COLUMN IF NOT EXISTS "payout_amount" decimal(14,4),
        ADD COLUMN IF NOT EXISTS "refund_rounding_adjustment" decimal(14,4) NOT NULL DEFAULT 0.0000;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "sale_returns"
        DROP COLUMN IF EXISTS "refund_rounding_adjustment",
        DROP COLUMN IF EXISTS "payout_amount",
        DROP COLUMN IF EXISTS "payout_currency";
    `);
    await queryRunner.query(`
      ALTER TABLE "refund_requests"
        DROP COLUMN IF EXISTS "refund_rounding_adjustment",
        DROP COLUMN IF EXISTS "authorized_payout_amount",
        DROP COLUMN IF EXISTS "payout_currency";
    `);
  }
}
