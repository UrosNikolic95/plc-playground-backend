import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export const RANKINGS = ['passed', 'workspaces', 'clean'] as const;
export type RankingKind = (typeof RANKINGS)[number];

export interface RankingRow {
  rank: number;
  username: string;
  value: number;
}

/** How many players a ranking lists. */
export const RANKING_LIMIT = 100;

/**
 * Per-user counts, one query per ranking. Players with none are left out.
 * - passed: missions passed (examples and the free build are not scored);
 * - workspaces: free-build workspaces kept;
 * - clean: non-empty workspaces whose build passes every free-build check.
 */
const COUNTS: Record<RankingKind, string> = {
  passed: `
    SELECT p.user_id, COUNT(*) AS value
    FROM progress p
    JOIN missions m ON m.id = p.mission_id
    WHERE NOT m.is_example AND m.id <> 'free'
    GROUP BY p.user_id`,
  workspaces: `
    SELECT w.user_id, COUNT(*) AS value
    FROM workspaces w
    GROUP BY w.user_id`,
  clean: `
    SELECT w.user_id, COUNT(*) AS value
    FROM workspaces w
    WHERE w.passes_checks
      AND w.data IS NOT NULL
      AND jsonb_array_length(w.data -> 'items') > 0
    GROUP BY w.user_id`,
};

@Injectable()
export class RankingsService {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  /** Equal counts share a rank (1, 1, 3); ties are listed by username. */
  async list(kind: RankingKind): Promise<RankingRow[]> {
    const rows = await this.db.query<
      { username: string; value: string; rank: string }[]
    >(
      `SELECT u.username, c.value, RANK() OVER (ORDER BY c.value DESC) AS rank
       FROM (${COUNTS[kind]}) c
       JOIN users u ON u.id = c.user_id
       ORDER BY c.value DESC, u.username ASC
       LIMIT $1`,
      [RANKING_LIMIT],
    );
    return rows.map((r) => ({
      rank: Number(r.rank),
      username: r.username,
      value: Number(r.value),
    }));
  }
}
