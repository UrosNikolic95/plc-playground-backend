import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * A passing workspace now needs a PLC (CPU and digital outputs) and a wired
 * machine. The browser reports the result only when a workspace is opened, so
 * this withdraws passes recorded under the old rules that plainly lack these.
 */
export class StricterWorkspaceChecks1798149000000 implements MigrationInterface {
  name = 'StricterWorkspaceChecks1798149000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "workspaces" w SET "passes_checks" = false
      WHERE w."passes_checks" AND NOT COALESCE(
        w."data" -> 'items' @> '[{"t":"cpu"}]'
        AND w."data" -> 'items' @> '[{"t":"dq"}]'
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements(w."data" -> 'items') i,
               jsonb_array_elements(w."data" -> 'wires') c
          WHERE i ->> 't' IN ('motor', 'conv', 'pump', 'valve')
            AND i ->> 'id' IN (split_part(c ->> 'a', '.', 1), split_part(c ->> 'b', '.', 1))
        ), false)`);
  }

  /** The old results are not kept; opening a workspace reports it again. */
  public async down(): Promise<void> {}
}
