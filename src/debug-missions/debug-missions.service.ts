import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import type { AuthUser } from '../auth/current-user.decorator';
import { SaveDto } from '../saves/dto/save.dto';
import type { SaveData } from '../saves/save.entity';
import { SavesService } from '../saves/saves.service';
import { Workspace } from '../workspaces/workspace.entity';
import { DebugAttempt } from './debug-attempt.entity';
import { DebugMission } from './debug-mission.entity';
import { CreateDebugMissionDto } from './dto/debug-mission.dto';
import { applyFaults, countFaults, versionOf, wiresFit } from './faults';

/** How many missions one player may have published. */
export const MAX_MISSIONS = 50;
const LIST_LIMIT = 200;

export interface MissionSummary {
  id: string;
  title: string;
  brief: string;
  author: string;
  faults: number;
  solvedBy: number;
  createdAt: Date;
}

export interface SourceSummary {
  id: string;
  name: string;
  username: string;
  mine: boolean;
  parts: number;
  wires: number;
}

const SUMMARY = `
  SELECT m.id, m.title, m.brief, u.username AS author, m.faults,
         m.created_at AS "createdAt",
         (SELECT COUNT(*)::int FROM debug_attempts a
          WHERE a.mission_id = m.id AND a.solved_at IS NOT NULL) AS "solvedBy"
  FROM debug_missions m JOIN users u ON u.id = m.author_id`;

@Injectable()
export class DebugMissionsService {
  constructor(
    @InjectRepository(DebugMission)
    private readonly missions: Repository<DebugMission>,
    @InjectRepository(DebugAttempt)
    private readonly attempts: Repository<DebugAttempt>,
    @InjectRepository(Workspace)
    private readonly workspaces: Repository<Workspace>,
    private readonly saves: SavesService,
  ) {}

  /* ---------- making ---------- */

  /** Every player's working workspaces, the player's own first. */
  sources(userId: string): Promise<SourceSummary[]> {
    return this.workspaces.query(
      `SELECT w.id, w.name, u.username, w.user_id = $1 AS mine,
              jsonb_array_length(w.data -> 'items') AS parts,
              jsonb_array_length(w.data -> 'wires') AS wires
       FROM workspaces w JOIN users u ON u.id = w.user_id
       WHERE w.passes_checks AND jsonb_array_length(w.data -> 'items') > 0
       ORDER BY mine DESC, w.updated_at DESC
       LIMIT ${LIST_LIMIT}`,
      [userId],
    );
  }

  async source(id: string) {
    const { ws, data } = await this.working(id);
    return {
      id,
      name: ws.name,
      username: ws.user?.username ?? '',
      version: versionOf(data),
      data,
    };
  }

  async create(userId: string, dto: CreateDebugMissionDto) {
    const { data: source } = await this.working(dto.workspaceId);
    if (versionOf(source) !== dto.version)
      throw new ConflictException(
        'The workspace changed while you were working. Start again from its new version.',
      );
    if (
      (await this.missions.count({ where: { authorId: userId } })) >=
      MAX_MISSIONS
    )
      throw new BadRequestException(
        `You can publish up to ${MAX_MISSIONS} missions. Delete one first.`,
      );
    const made = await this.saves.clean(dto.data, { faults: true });
    if (!wiresFit(source, made.wires))
      throw new BadRequestException('The wiring does not fit this machine.');
    const data = applyFaults(source, made);
    const faults = countFaults(source, data);
    if (!faults)
      throw new BadRequestException('Put at least one fault in the machine.');
    const m = await this.missions.save(
      this.missions.create({
        authorId: userId,
        title: dto.title,
        brief: dto.brief,
        source: { ...source, run: true },
        data,
        faults,
      }),
    );
    return { id: m.id };
  }

  async remove(user: AuthUser, id: string) {
    const m = await this.missions.findOne({
      where: { id },
      select: { id: true, authorId: true },
    });
    if (!m) throw new NotFoundException('No such mission');
    if (m.authorId !== user.id && !user.isDeveloper)
      throw new ForbiddenException('Only its author can delete a mission.');
    await this.missions.delete({ id });
  }

  /* ---------- solving ---------- */

  list(): Promise<MissionSummary[]> {
    return this.missions.query(
      `${SUMMARY} ORDER BY m.created_at DESC LIMIT ${LIST_LIMIT}`,
    );
  }

  /** The mission with both machines: the game compares a repair with the original. */
  async one(id: string) {
    const [summary] = await this.missions.query<MissionSummary[]>(
      `${SUMMARY} WHERE m.id = $1`,
      [id],
    );
    const m = await this.missions.findOne({ where: { id } });
    if (!summary || !m) throw new NotFoundException('No such mission');
    return { ...summary, source: m.source, data: m.data };
  }

  /** Ids of the missions the player has solved. */
  async solved(userId: string) {
    const rows = await this.attempts
      .createQueryBuilder('a')
      .select('a.missionId', 'id')
      .where('a.userId = :userId AND a.solvedAt IS NOT NULL', { userId })
      .getRawMany<{ id: string }>();
    return rows.map((r) => r.id);
  }

  async attempt(userId: string, missionId: string) {
    const a = await this.attempts.findOne({ where: { userId, missionId } });
    return { data: a?.data ?? null, solved: !!a?.solvedAt };
  }

  async putAttempt(userId: string, missionId: string, dto: SaveDto) {
    await this.require(missionId);
    const data: SaveData = await this.saves.clean(dto, { faults: true });
    await this.attempts.upsert(
      { userId, missionId, data } as QueryDeepPartialEntity<DebugAttempt>,
      ['userId', 'missionId'],
    );
  }

  async clearAttempt(userId: string, missionId: string) {
    await this.attempts.update({ userId, missionId }, { data: null });
  }

  /** The checks run in the browser, which reports the repair, as for the built-in missions. */
  async solve(userId: string, missionId: string) {
    const m = await this.require(missionId);
    if (m.authorId === userId)
      throw new BadRequestException('Your own mission does not count.');
    const a = await this.attempts.findOne({ where: { userId, missionId } });
    if (!a?.data)
      throw new BadRequestException('Save the repair before reporting it');
    await this.attempts.update(
      { userId, missionId, solvedAt: IsNull() },
      { solvedAt: new Date() },
    );
  }

  private async require(id: string) {
    const m = await this.missions.findOne({
      where: { id },
      select: { id: true, authorId: true },
    });
    if (!m) throw new NotFoundException('No such mission');
    return m;
  }

  private async working(id: string) {
    const ws = await this.workspaces.findOne({
      where: { id, passesChecks: true },
      relations: { user: true },
    });
    if (!ws?.data?.items.length)
      throw new NotFoundException('There is no working workspace here.');
    return { ws, data: ws.data };
  }
}
