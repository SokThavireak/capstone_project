import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSalesReferenceSequence1700000000002 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('LOCK TABLE sales IN SHARE ROW EXCLUSIVE MODE');
    await queryRunner.query('CREATE SEQUENCE IF NOT EXISTS sales_reference_seq AS bigint');
    await queryRunner.query(`
      SELECT setval(
        'sales_reference_seq',
        GREATEST(
          COALESCE((
            SELECT MAX(substring(reference_no FROM 4)::bigint)
            FROM sales WHERE reference_no ~ '^PK-[0-9]+$'
          ), 0),
          CASE WHEN is_called THEN last_value ELSE 0 END
        ) + 1,
        false
      )
      FROM sales_reference_seq
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP SEQUENCE IF EXISTS sales_reference_seq');
  }
}
