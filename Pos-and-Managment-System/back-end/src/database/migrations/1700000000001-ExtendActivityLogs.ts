import { MigrationInterface, QueryRunner } from 'typeorm';

export class ExtendActivityLogs1700000000001 implements MigrationInterface {
  name = 'ExtendActivityLogs1700000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "activity_logs"
        ADD COLUMN IF NOT EXISTS "event_id" uuid UNIQUE,
        ADD COLUMN IF NOT EXISTS "actor_role" varchar(32),
        ADD COLUMN IF NOT EXISTS "entity_type" varchar(64),
        ADD COLUMN IF NOT EXISTS "entity_id" varchar(128),
        ADD COLUMN IF NOT EXISTS "outcome" varchar(32) NOT NULL DEFAULT 'success',
        ADD COLUMN IF NOT EXISTS "reason_code" varchar(64),
        ADD COLUMN IF NOT EXISTS "request_id" varchar(64);
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_activity_logs_created_at" ON "activity_logs" ("created_at");
      CREATE INDEX IF NOT EXISTS "idx_activity_logs_action" ON "activity_logs" ("action");
      CREATE INDEX IF NOT EXISTS "idx_activity_logs_outcome" ON "activity_logs" ("outcome");
      CREATE INDEX IF NOT EXISTS "idx_activity_logs_entity" ON "activity_logs" ("entity_type", "entity_id");
      CREATE INDEX IF NOT EXISTS "idx_activity_logs_actor_id" ON "activity_logs" ("actor_id");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_activity_logs_actor_id";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_activity_logs_entity";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_activity_logs_outcome";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_activity_logs_action";`);
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_activity_logs_created_at";`);
    await queryRunner.query(`
      ALTER TABLE "activity_logs"
        DROP COLUMN IF EXISTS "request_id",
        DROP COLUMN IF EXISTS "reason_code",
        DROP COLUMN IF EXISTS "outcome",
        DROP COLUMN IF EXISTS "entity_id",
        DROP COLUMN IF EXISTS "entity_type",
        DROP COLUMN IF EXISTS "actor_role",
        DROP COLUMN IF EXISTS "event_id";
    `);
  }
}
