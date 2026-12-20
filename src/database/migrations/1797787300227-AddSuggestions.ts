import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSuggestions1797787300227 implements MigrationInterface {
  name = 'AddSuggestions1797787300227';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "suggestions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "text" text NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'new', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_745bbcb037ac379969b5fc7b352" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_753e0002f46909624fc18fc879" ON "suggestions"  ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_8e83a8efc02f44da4c8c923982" ON "suggestions"  ("created_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "suggestions" ADD CONSTRAINT "FK_d5f8b29a35d481f2c4200dae9e8" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "suggestions" DROP CONSTRAINT "FK_d5f8b29a35d481f2c4200dae9e8"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8e83a8efc02f44da4c8c923982"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_753e0002f46909624fc18fc879"`,
    );
    await queryRunner.query(`DROP TABLE "suggestions"`);
  }
}
