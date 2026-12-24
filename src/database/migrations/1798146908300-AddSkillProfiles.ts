import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSkillProfiles1798146908300 implements MigrationInterface {
  name = 'AddSkillProfiles1798146908300';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "skill_profiles" ("user_id" uuid NOT NULL, "first_name" character varying(60) NOT NULL, "last_name" character varying(60) NOT NULL, "is_public" boolean NOT NULL DEFAULT false, "workspace_ids" uuid array NOT NULL DEFAULT '{}', "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_f07c0c4308d89271abe063bdb37" PRIMARY KEY ("user_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "skill_profiles" ADD CONSTRAINT "FK_f07c0c4308d89271abe063bdb37" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "skill_profiles" DROP CONSTRAINT "FK_f07c0c4308d89271abe063bdb37"`,
    );
    await queryRunner.query(`DROP TABLE "skill_profiles"`);
  }
}
