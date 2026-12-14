import { MigrationInterface, QueryRunner } from 'typeorm';

export class ItemExchangeAndInvoiceStatus1700000000012 implements MigrationInterface {
  name = 'ItemExchangeAndInvoiceStatus1700000000012';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "sales"
        ADD COLUMN IF NOT EXISTS "invoice_status" varchar(16) NOT NULL DEFAULT 'NEW',
        ADD COLUMN IF NOT EXISTS "replaces_sale_id" int,
        ADD COLUMN IF NOT EXISTS "replaced_by_sale_id" int,
        ADD COLUMN IF NOT EXISTS "transferred_payment_usd" decimal(12,4) NOT NULL DEFAULT 0.0000,
        ADD COLUMN IF NOT EXISTS "additional_payment_usd" decimal(12,4) NOT NULL DEFAULT 0.0000,
        ADD COLUMN IF NOT EXISTS "return_reason" text,
        ADD COLUMN IF NOT EXISTS "returned_by_id" int,
        ADD COLUMN IF NOT EXISTS "returned_by_name" varchar,
        ADD COLUMN IF NOT EXISTS "returned_at" timestamptz;
    `);
    await queryRunner.query(`
      UPDATE "sales"
      SET "additional_payment_usd" = "amount_paid"
      WHERE "replaces_sale_id" IS NULL AND "additional_payment_usd" = 0 AND "amount_paid" > 0;
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_sales_invoice_status" ON "sales" ("invoice_status");
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "idx_sales_replaces_sale_unique"
        ON "sales" ("replaces_sale_id")
        WHERE "replaces_sale_id" IS NOT NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_sales_replaces_sale_unique";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_sales_invoice_status";`);
    await queryRunner.query(`
      ALTER TABLE "sales"
        DROP COLUMN IF EXISTS "returned_at",
        DROP COLUMN IF EXISTS "returned_by_name",
        DROP COLUMN IF EXISTS "returned_by_id",
        DROP COLUMN IF EXISTS "return_reason",
        DROP COLUMN IF EXISTS "additional_payment_usd",
        DROP COLUMN IF EXISTS "transferred_payment_usd",
        DROP COLUMN IF EXISTS "replaced_by_sale_id",
        DROP COLUMN IF EXISTS "replaces_sale_id",
        DROP COLUMN IF EXISTS "invoice_status";
    `);
  }
}
