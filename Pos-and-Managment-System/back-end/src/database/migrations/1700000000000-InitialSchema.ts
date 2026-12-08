import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "user_groups" (
        "id" SERIAL PRIMARY KEY,
        "name" varchar NOT NULL UNIQUE,
        "code" varchar NOT NULL UNIQUE,
        "description" varchar NOT NULL DEFAULT '',
        "status" integer NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS "users" (
        "id" SERIAL PRIMARY KEY,
        "group_id" integer NOT NULL REFERENCES "user_groups"("id"),
        "name" varchar NOT NULL,
        "username" varchar NOT NULL UNIQUE,
        "email" varchar NOT NULL UNIQUE,
        "phone" varchar NOT NULL DEFAULT '',
        "password_hash" varchar NOT NULL,
        "status_id" integer NOT NULL DEFAULT 2,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS "user_sessions" (
        "id" uuid PRIMARY KEY,
        "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "expires_at" timestamptz NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS "units" (
        "id" SERIAL PRIMARY KEY,
        "name" varchar NOT NULL,
        "code" varchar NOT NULL UNIQUE,
        "base_unit_id" integer REFERENCES "units"("id"),
        "conversion_factor" decimal(12,4) NOT NULL DEFAULT 1.0000,
        "is_active" boolean NOT NULL DEFAULT true
      );

      CREATE TABLE IF NOT EXISTS "categories" (
        "id" SERIAL PRIMARY KEY,
        "code" varchar NOT NULL UNIQUE,
        "name" varchar NOT NULL,
        "status" varchar NOT NULL DEFAULT 'Active',
        "parent_id" integer REFERENCES "categories"("id"),
        "is_active" boolean NOT NULL DEFAULT true
      );

      CREATE TABLE IF NOT EXISTS "colors" (
        "id" SERIAL PRIMARY KEY,
        "name" varchar NOT NULL,
        "code" varchar NOT NULL UNIQUE,
        "is_active" boolean NOT NULL DEFAULT true
      );

      CREATE TABLE IF NOT EXISTS "products" (
        "id" SERIAL PRIMARY KEY,
        "code" varchar NOT NULL UNIQUE,
        "name" varchar NOT NULL,
        "price" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "cost" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "unit" varchar NOT NULL DEFAULT 'm',
        "purchase_unit_id" integer REFERENCES "units"("id"),
        "sale_unit_id" integer REFERENCES "units"("id"),
        "category_id" integer REFERENCES "categories"("id"),
        "color_id" integer REFERENCES "colors"("id"),
        "image" text NOT NULL DEFAULT '',
        "is_pinned" boolean NOT NULL DEFAULT false,
        "is_service" boolean NOT NULL DEFAULT false,
        "stock" decimal(14,4) NOT NULL DEFAULT 0.0000,
        "alert_quantity" decimal(14,4) NOT NULL DEFAULT 0.0000,
        "barcode_type_id" integer,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS "sales" (
        "id" SERIAL PRIMARY KEY,
        "reference_no" varchar NOT NULL UNIQUE,
        "idempotency_key" varchar UNIQUE,
        "order_type" varchar NOT NULL DEFAULT 'direct',
        "pickup_date" varchar,
        "tailoring_note" text,
        "subtotal" decimal(12,4) NOT NULL,
        "item_discounts" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "global_discount" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "global_discount_type" varchar NOT NULL DEFAULT 'percent',
        "total" decimal(12,4) NOT NULL,
        "exchange_rate" decimal(12,4) NOT NULL DEFAULT 4050.0000,
        "total_khr" bigint NOT NULL DEFAULT 0,
        "cash_tendered_usd" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "cash_tendered_khr" decimal(14,2) NOT NULL DEFAULT 0.00,
        "change_usd" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "change_khr" decimal(14,2) NOT NULL DEFAULT 0.00,
        "amount_paid" decimal(12,4) NOT NULL,
        "returned_total" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "sale_status" varchar NOT NULL DEFAULT 'completed',
        "fulfillment_status" varchar NOT NULL DEFAULT 'completed',
        "payment_status" varchar NOT NULL DEFAULT 'paid',
        "payment_method" varchar NOT NULL DEFAULT 'cash',
        "khqr_confirmed" boolean NOT NULL DEFAULT false,
        "customer_name" varchar NOT NULL DEFAULT 'Walk-in Customer',
        "customer_phone" varchar NOT NULL DEFAULT '',
        "cashier_id" integer REFERENCES "users"("id"),
        "cashier_name" varchar NOT NULL DEFAULT 'Staff',
        "created_at" timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS "sale_lines" (
        "id" SERIAL PRIMARY KEY,
        "sale_id" integer NOT NULL REFERENCES "sales"("id") ON DELETE CASCADE,
        "product_id" integer NOT NULL REFERENCES "products"("id"),
        "product_code" varchar NOT NULL,
        "name" varchar NOT NULL,
        "unit" varchar NOT NULL DEFAULT 'm',
        "cost" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "price" decimal(12,4) NOT NULL,
        "quantity" decimal(14,4) NOT NULL,
        "discount" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "discount_type" varchar NOT NULL DEFAULT 'percent',
        "line_discount_amount" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "order_discount_allocated" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "net_line_total" decimal(12,4) NOT NULL,
        "returned_quantity" decimal(14,4) NOT NULL DEFAULT 0.0000,
        "refunded_amount" decimal(12,4) NOT NULL DEFAULT 0.0000,
        "color_name" varchar NOT NULL DEFAULT '',
        "color_code" varchar NOT NULL DEFAULT '',
        "is_service" boolean NOT NULL DEFAULT false
      );

      CREATE TABLE IF NOT EXISTS "sale_returns" (
        "id" SERIAL PRIMARY KEY,
        "sale_id" integer NOT NULL REFERENCES "sales"("id"),
        "reference_no" varchar NOT NULL,
        "total_refund" decimal(12,4) NOT NULL,
        "reason" text NOT NULL DEFAULT '',
        "actor_id" integer REFERENCES "users"("id"),
        "actor_name" varchar NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS "sale_return_lines" (
        "id" SERIAL PRIMARY KEY,
        "sale_return_id" integer NOT NULL REFERENCES "sale_returns"("id") ON DELETE CASCADE,
        "sale_line_id" integer NOT NULL REFERENCES "sale_lines"("id"),
        "product_id" integer NOT NULL REFERENCES "products"("id"),
        "quantity" decimal(14,4) NOT NULL,
        "refund_amount" decimal(12,4) NOT NULL
      );

      CREATE TABLE IF NOT EXISTS "stock_movements" (
        "id" SERIAL PRIMARY KEY,
        "reference_no" varchar NOT NULL,
        "product_id" integer NOT NULL REFERENCES "products"("id"),
        "unit" varchar NOT NULL DEFAULT 'm',
        "quantity" decimal(14,4) NOT NULL,
        "movement_type" varchar NOT NULL,
        "reason" text NOT NULL DEFAULT '',
        "actor_id" integer REFERENCES "users"("id"),
        "actor_name" varchar NOT NULL,
        "reversed_movement_id" integer UNIQUE REFERENCES "stock_movements"("id"),
        "is_reversed" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS "report_exports" (
        "id" SERIAL PRIMARY KEY,
        "report_type" varchar NOT NULL,
        "filters_json" text NOT NULL DEFAULT '{}',
        "filename" varchar NOT NULL,
        "csv_content" text NOT NULL,
        "actor_id" integer REFERENCES "users"("id"),
        "actor_name" varchar NOT NULL,
        "created_at" timestamptz NOT NULL DEFAULT now()
      );

      CREATE TABLE IF NOT EXISTS "activity_logs" (
        "id" SERIAL PRIMARY KEY,
        "actor_id" integer,
        "user_name" varchar NOT NULL,
        "action" varchar NOT NULL,
        "description" text NOT NULL,
        "metadata" jsonb,
        "created_at" timestamptz NOT NULL DEFAULT now()
      );

      CREATE INDEX IF NOT EXISTS "idx_products_code" ON "products" ("code");
      CREATE INDEX IF NOT EXISTS "idx_sales_reference_no" ON "sales" ("reference_no");
      CREATE INDEX IF NOT EXISTS "idx_sales_created_at" ON "sales" ("created_at");
      CREATE INDEX IF NOT EXISTS "idx_sale_lines_sale_id" ON "sale_lines" ("sale_id");
      CREATE INDEX IF NOT EXISTS "idx_sale_return_lines_sale_line_id" ON "sale_return_lines" ("sale_line_id");
      CREATE INDEX IF NOT EXISTS "idx_stock_movements_product_id" ON "stock_movements" ("product_id");
      CREATE INDEX IF NOT EXISTS "idx_stock_movements_created_at" ON "stock_movements" ("created_at");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE IF EXISTS "activity_logs";
      DROP TABLE IF EXISTS "report_exports";
      DROP TABLE IF EXISTS "stock_movements";
      DROP TABLE IF EXISTS "sale_return_lines";
      DROP TABLE IF EXISTS "sale_returns";
      DROP TABLE IF EXISTS "sale_lines";
      DROP TABLE IF EXISTS "sales";
      DROP TABLE IF EXISTS "products";
      DROP TABLE IF EXISTS "colors";
      DROP TABLE IF EXISTS "categories";
      DROP TABLE IF EXISTS "units";
      DROP TABLE IF EXISTS "user_sessions";
      DROP TABLE IF EXISTS "users";
      DROP TABLE IF EXISTS "user_groups";
    `);
  }
}
