import { MigrationInterface, QueryRunner } from 'typeorm';

export class KhrRoundingToHundred1700000000009 implements MigrationInterface {
  name = 'KhrRoundingToHundred1700000000009';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "sales"
        ADD COLUMN IF NOT EXISTS "raw_total_khr" decimal(14,2),
        ADD COLUMN IF NOT EXISTS "khr_rounding_adjustment" decimal(10,2) NOT NULL DEFAULT 0.00;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "sales"
        DROP COLUMN IF EXISTS "khr_rounding_adjustment",
        DROP COLUMN IF EXISTS "raw_total_khr";
    `);
  }
}
