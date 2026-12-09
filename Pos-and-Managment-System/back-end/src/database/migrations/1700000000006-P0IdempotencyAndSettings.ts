import { MigrationInterface, QueryRunner } from 'typeorm';

export class P0IdempotencyAndSettings1700000000006 implements MigrationInterface {
  name = 'P0IdempotencyAndSettings1700000000006';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "sales"
        ADD COLUMN IF NOT EXISTS "payload_hash" varchar(64);
    `);

    await queryRunner.query(`
      ALTER TABLE "sale_returns"
        ADD COLUMN IF NOT EXISTS "idempotency_key" varchar(128),
        ADD COLUMN IF NOT EXISTS "payload_hash" varchar(64);
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "idx_sale_returns_sale_idempotency"
        ON "sale_returns" ("sale_id", "idempotency_key")
        WHERE "idempotency_key" IS NOT NULL;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "store_settings" (
        "key" varchar(64) PRIMARY KEY,
        "value" varchar(255) NOT NULL,
        "updated_by" integer REFERENCES "users"("id"),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      INSERT INTO "store_settings" ("key", "value")
      VALUES ('exchange_rate', '4050')
      ON CONFLICT ("key") DO NOTHING;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "store_settings";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_sale_returns_sale_idempotency";`);
    await queryRunner.query(`
      ALTER TABLE "sale_returns"
        DROP COLUMN IF EXISTS "payload_hash",
        DROP COLUMN IF EXISTS "idempotency_key";
    `);
    await queryRunner.query(`
      ALTER TABLE "sales"
        DROP COLUMN IF EXISTS "payload_hash";
    `);
  }
}
