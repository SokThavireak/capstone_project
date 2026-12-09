import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixedExchangeRate41001700000000007 implements MigrationInterface {
  name = 'FixedExchangeRate41001700000000007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO "store_settings" ("key", "value")
      VALUES ('exchange_rate', '4100')
      ON CONFLICT ("key") DO UPDATE SET "value" = '4100', "updated_at" = now();
    `);

    await queryRunner.query(`
      ALTER TABLE "sales"
        ALTER COLUMN "exchange_rate" SET DEFAULT 4100.0000;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "sales"
        ALTER COLUMN "exchange_rate" SET DEFAULT 4050.0000;
    `);
  }
}
