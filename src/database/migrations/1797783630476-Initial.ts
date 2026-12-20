import { MigrationInterface, QueryRunner } from 'typeorm';

export class Initial1797783630476 implements MigrationInterface {
  name = 'Initial1797783630476';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // uuid_generate_v4() below comes from this extension.
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "username" character varying(40) NOT NULL, "email" character varying(254), "email_verified" boolean NOT NULL DEFAULT false, "password_hash" character varying NOT NULL, "token_version" integer NOT NULL DEFAULT '0', "current_mission_id" character varying(20) NOT NULL DEFAULT 'm1', "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "type" character varying(20) NOT NULL, "token_hash" character varying(64) NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_63764db9d9aaa4af33e07b2f4bf" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ebdd918653813b59cdd5d379b5" ON "user_tokens"  ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE TABLE "missions" ("id" character varying(20) NOT NULL, "name" character varying NOT NULL, "budget" integer NOT NULL, "brief" text NOT NULL, "is_example" boolean NOT NULL DEFAULT false, "sort_order" integer NOT NULL, CONSTRAINT "PK_787aebb1ac5923c9904043c6309" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "parts" ("type" character varying(20) NOT NULL, "name" character varying NOT NULL, "group_index" integer NOT NULL, "group_name" character varying NOT NULL, "price" integer NOT NULL, "what" text NOT NULL, "how" text NOT NULL, "sort_order" integer NOT NULL, CONSTRAINT "PK_a3d18890666f976398e3f52b7da" PRIMARY KEY ("type"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "progress" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "mission_id" character varying(20) NOT NULL, "stars" integer NOT NULL, "cost" integer NOT NULL, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_79abdfd87a688f9de756a162b6f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_6c3a30b05072da49326e627e8b" ON "progress"  ("user_id", "mission_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "saves" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "mission_id" character varying(20) NOT NULL, "data" jsonb NOT NULL, "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_d2ca4e689a49cafa0702b4ef91f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_9a55211b7fbf8dcace9464aa55" ON "saves"  ("user_id", "mission_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "workspaces" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "name" character varying(60) NOT NULL, "data" jsonb, "passes_checks" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_098656ae401f3e1a4586f47fd8e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5721afaec35a1e02b971e2049f" ON "workspaces"  ("user_id", "created_at") `,
    );
    await queryRunner.query(
      `ALTER TABLE "user_tokens" ADD CONSTRAINT "FK_9e144a67be49e5bba91195ef5de" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "progress" ADD CONSTRAINT "FK_ddcaca3a9db9d77105d51c02c24" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "saves" ADD CONSTRAINT "FK_7b8bc823fd09b6b5751919d4a60" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "workspaces" ADD CONSTRAINT "FK_78512d762073bf8cb3fc88714c1" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "workspaces" DROP CONSTRAINT "FK_78512d762073bf8cb3fc88714c1"`,
    );
    await queryRunner.query(
      `ALTER TABLE "saves" DROP CONSTRAINT "FK_7b8bc823fd09b6b5751919d4a60"`,
    );
    await queryRunner.query(
      `ALTER TABLE "progress" DROP CONSTRAINT "FK_ddcaca3a9db9d77105d51c02c24"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_tokens" DROP CONSTRAINT "FK_9e144a67be49e5bba91195ef5de"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5721afaec35a1e02b971e2049f"`,
    );
    await queryRunner.query(`DROP TABLE "workspaces"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_9a55211b7fbf8dcace9464aa55"`,
    );
    await queryRunner.query(`DROP TABLE "saves"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6c3a30b05072da49326e627e8b"`,
    );
    await queryRunner.query(`DROP TABLE "progress"`);
    await queryRunner.query(`DROP TABLE "parts"`);
    await queryRunner.query(`DROP TABLE "missions"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ebdd918653813b59cdd5d379b5"`,
    );
    await queryRunner.query(`DROP TABLE "user_tokens"`);
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
