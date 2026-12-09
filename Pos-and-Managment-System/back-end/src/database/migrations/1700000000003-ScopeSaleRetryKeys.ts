import { MigrationInterface, QueryRunner } from 'typeorm';

export class ScopeSaleRetryKeys1700000000003 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE sales DROP CONSTRAINT IF EXISTS sales_idempotency_key_key');
    await queryRunner.query('CREATE UNIQUE INDEX idx_sales_cashier_idempotency ON sales (cashier_id, idempotency_key)');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE sales ADD CONSTRAINT sales_idempotency_key_key UNIQUE (idempotency_key)');
    await queryRunner.query('DROP INDEX idx_sales_cashier_idempotency');
  }
}
