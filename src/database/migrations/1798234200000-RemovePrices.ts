import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Prices and budgets are gone; stars now grade workmanship. Stars earned by
 * staying within a budget say nothing about that, so a passed mission keeps
 * its pass with one star. Opening the mission again grades the saved build.
 */
export class RemovePrices1798234200000 implements MigrationInterface {
  name = 'RemovePrices1798234200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "progress" SET "stars" = 1`);
    await queryRunner.query(`ALTER TABLE "progress" DROP COLUMN "cost"`);
    await queryRunner.query(`ALTER TABLE "parts" DROP COLUMN "price"`);
    await queryRunner.query(`ALTER TABLE "missions" DROP COLUMN "budget"`);
  }

  /** Brings the columns back as 0; the old amounts and stars are not kept. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const [table, column] of [
      ['missions', 'budget'],
      ['parts', 'price'],
      ['progress', 'cost'],
    ]) {
      await queryRunner.query(
        `ALTER TABLE "${table}" ADD "${column}" integer NOT NULL DEFAULT 0`,
      );
      await queryRunner.query(
        `ALTER TABLE "${table}" ALTER COLUMN "${column}" DROP DEFAULT`,
      );
    }
  }
}
