import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDebugMissions1798235264070 implements MigrationInterface {
  name = 'AddDebugMissions1798235264070';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "debug_missions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "author_id" uuid NOT NULL, "title" character varying(80) NOT NULL, "brief" text NOT NULL, "source" jsonb NOT NULL, "data" jsonb NOT NULL, "faults" integer NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_79aeba08d4a1e055531cb8d56cd" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_f01e7266fe1d093d25101cac37" ON "debug_missions"  ("created_at") `,
    );
    await queryRunner.query(
      `CREATE TABLE "debug_attempts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "mission_id" uuid NOT NULL, "data" jsonb, "solved_at" TIMESTAMP WITH TIME ZONE, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_51807fd56b1410dbe97051245f5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d963cd28bab1b25b890134a41b" ON "debug_attempts"  ("mission_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_b079246f474fbde2e73159e496" ON "debug_attempts"  ("user_id", "mission_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "debug_missions" ADD CONSTRAINT "FK_6f658527a62b0b9f84f4ebf0d68" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "debug_attempts" ADD CONSTRAINT "FK_c34dd8718a82d7d20fea4f3eaad" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "debug_attempts" ADD CONSTRAINT "FK_d963cd28bab1b25b890134a41bc" FOREIGN KEY ("mission_id") REFERENCES "debug_missions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "debug_attempts" DROP CONSTRAINT "FK_d963cd28bab1b25b890134a41bc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "debug_attempts" DROP CONSTRAINT "FK_c34dd8718a82d7d20fea4f3eaad"`,
    );
    await queryRunner.query(
      `ALTER TABLE "debug_missions" DROP CONSTRAINT "FK_6f658527a62b0b9f84f4ebf0d68"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_b079246f474fbde2e73159e496"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d963cd28bab1b25b890134a41b"`,
    );
    await queryRunner.query(`DROP TABLE "debug_attempts"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_f01e7266fe1d093d25101cac37"`,
    );
    await queryRunner.query(`DROP TABLE "debug_missions"`);
  }
}
