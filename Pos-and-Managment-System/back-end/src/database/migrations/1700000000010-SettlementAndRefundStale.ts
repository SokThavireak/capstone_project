import { MigrationInterface, QueryRunner } from 'typeorm';

export class SettlementAndRefundStale1700000000010 implements MigrationInterface {
  name = 'SettlementAndRefundStale1700000000010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "sales"
        ADD COLUMN IF NOT EXISTS "settlement_currency" varchar(8) NOT NULL DEFAULT 'USD',
        ADD COLUMN IF NOT EXISTS "payable_amount" decimal(14,2),
        ADD COLUMN IF NOT EXISTS "settlement_rounding_adjustment" decimal(10,4) NOT NULL DEFAULT 0.0000;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "sales"
        DROP COLUMN IF EXISTS "settlement_rounding_adjustment",
        DROP COLUMN IF EXISTS "payable_amount",
        DROP COLUMN IF EXISTS "settlement_currency";
    `);
  }
}
