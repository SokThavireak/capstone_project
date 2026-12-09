import { MigrationInterface, QueryRunner } from 'typeorm';

export class HashSessionTokens1700000000004 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE user_sessions ALTER COLUMN id TYPE varchar(64)
      USING encode(sha256(convert_to(id::text, 'UTF8')), 'hex')
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    // A digest cannot recover its original bearer token. Legacy servers require reauthentication.
    await queryRunner.query('ALTER TABLE user_sessions ALTER COLUMN id TYPE uuid USING left(id, 32)::uuid');
  }
}
