import { MigrationInterface, QueryRunner } from 'typeorm';

export class CashierPolicyAndRefundApprovals1700000000008 implements MigrationInterface {
  name = 'CashierPolicyAndRefundApprovals1700000000008';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "sales"
        ADD COLUMN IF NOT EXISTS "change_currency" varchar(8) NOT NULL DEFAULT 'USD';
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "refund_requests" (
        "id" SERIAL PRIMARY KEY,
        "sale_id" integer NOT NULL REFERENCES "sales"("id") ON DELETE CASCADE,
        "reference_no" varchar NOT NULL,
        "requested_by_id" integer NOT NULL REFERENCES "users"("id"),
        "requested_by_name" varchar NOT NULL,
        "approved_by_id" integer REFERENCES "users"("id"),
        "approved_by_name" varchar,
        "approved_at" timestamptz,
        "rejected_by_id" integer REFERENCES "users"("id"),
        "rejected_by_name" varchar,
        "rejected_at" timestamptz,
        "rejection_reason" text,
        "status" varchar(32) NOT NULL DEFAULT 'PENDING_APPROVAL',
        "items_json" jsonb NOT NULL,
        "authorized_amount" decimal(12,4) NOT NULL,
        "reason" text NOT NULL DEFAULT '',
        "idempotency_key" varchar(128) NOT NULL,
        "payload_hash" varchar(64) NOT NULL,
        "sale_return_id" integer REFERENCES "sale_returns"("id"),
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "idx_refund_requests_sale_idempotency"
        ON "refund_requests" ("sale_id", "idempotency_key");
      CREATE INDEX IF NOT EXISTS "idx_refund_requests_status"
        ON "refund_requests" ("status");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_refund_requests_status";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_refund_requests_sale_idempotency";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "refund_requests";`);
    await queryRunner.query(`
      ALTER TABLE "sales"
        DROP COLUMN IF EXISTS "change_currency";
    `);
  }
}
