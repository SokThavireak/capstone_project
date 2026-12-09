import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAdjustmentReferenceSequence1700000000005 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('LOCK TABLE stock_movements IN SHARE ROW EXCLUSIVE MODE');
    await queryRunner.query('CREATE SEQUENCE adjustment_reference_seq AS bigint');
    await queryRunner.query(`
      SELECT setval(
        'adjustment_reference_seq',
        COALESCE(MAX(substring(reference_no FROM 5)::bigint), 0) + 1,
        false
      )
      FROM stock_movements
      WHERE reference_no ~ '^ADJ-[0-9]+$'
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP SEQUENCE adjustment_reference_seq');
  }
}
