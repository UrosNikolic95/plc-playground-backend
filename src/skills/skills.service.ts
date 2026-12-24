import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { CatalogService } from '../catalog/catalog.service';
import { Progress } from '../progress/progress.entity';
import type { SaveData } from '../saves/save.entity';
import { SavesService } from '../saves/saves.service';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { Workspace } from '../workspaces/workspace.entity';
import { SkillProfileDto } from './dto/skill-profile.dto';
import { SkillProfile } from './skill-profile.entity';

/** The free build is in the missions table but is not a mission to solve. */
const FREE = 'free';

export interface SolvedMission {
  id: string;
  name: string;
  stars: number;
  cost: number;
}

export interface ShownWorkspace {
  id: string;
  name: string;
  passesChecks: boolean;
  cost: number;
  data: SaveData;
}

/** Everything a visitor sees. Never the email address. */
export interface SkillPage {
  username: string;
  firstName: string;
  lastName: string;
  missions: SolvedMission[];
  missionTotal: number;
  passingWorkspaces: number;
  workspaces: ShownWorkspace[];
}

export interface OwnSkillPage {
  isPublic: boolean;
  page: SkillPage;
}

@Injectable()
export class SkillsService {
  constructor(
    @InjectRepository(SkillProfile)
    private readonly profiles: Repository<SkillProfile>,
    @InjectRepository(Workspace)
    private readonly workspaces: Repository<Workspace>,
    @InjectRepository(Progress)
    private readonly progress: Repository<Progress>,
    private readonly users: UsersService,
    private readonly catalog: CatalogService,
    private readonly saves: SavesService,
  ) {}

  /** The player's own page, public or not; names are empty until first saved. */
  async own(userId: string): Promise<OwnSkillPage> {
    const user = await this.users.findById(userId);
    const profile = await this.profiles.findOne({ where: { userId } });
    return {
      isPublic: profile?.isPublic ?? false,
      page: await this.page(user, profile),
    };
  }

  async update(userId: string, dto: SkillProfileDto): Promise<OwnSkillPage> {
    const usable = await this.shown(userId, dto.workspaceIds);
    if (usable.length !== dto.workspaceIds.length)
      throw new BadRequestException(
        'Only your own workspaces with something built in them can be shown.',
      );
    const { firstName, lastName, isPublic, workspaceIds } = dto;
    await this.profiles.save({
      userId,
      firstName,
      lastName,
      isPublic,
      workspaceIds,
    });
    return this.own(userId);
  }

  /** A private page and an unknown player give the same answer. */
  async published(username: string): Promise<SkillPage> {
    const user = await this.users.findByUsername(username);
    const profile =
      user &&
      (await this.profiles.findOne({
        where: { userId: user.id, isPublic: true },
      }));
    if (!user || !profile)
      throw new NotFoundException('There is no public skills page here.');
    return this.page(user, profile);
  }

  private async page(
    user: User,
    profile: SkillProfile | null,
  ): Promise<SkillPage> {
    const [catalog, progress, passingWorkspaces, shown] = await Promise.all([
      this.catalog.listMissions(),
      this.progress.find({ where: { userId: user.id } }),
      this.countPassing(user.id),
      this.shown(user.id, profile?.workspaceIds ?? []),
    ]);
    const missions = catalog.filter((m) => !m.isExample && m.id !== FREE);
    const best = new Map(progress.map((p) => [p.missionId, p]));
    return {
      username: user.username,
      firstName: profile?.firstName ?? '',
      lastName: profile?.lastName ?? '',
      missions: missions.flatMap(({ id, name }) => {
        const p = best.get(id);
        return p ? [{ id, name, stars: p.stars, cost: p.cost }] : [];
      }),
      missionTotal: missions.length,
      passingWorkspaces,
      workspaces: await Promise.all(
        shown.map(async ({ id, name, passesChecks, data }) => ({
          id,
          name,
          passesChecks,
          cost: await this.saves.cost(data),
          data,
        })),
      ),
    };
  }

  /** Same rule as the "clean" ranking: an empty workspace does not count. */
  private countPassing(userId: string) {
    return this.workspaces
      .createQueryBuilder('w')
      .where('w.userId = :userId AND w.passesChecks', { userId })
      .andWhere(`jsonb_array_length(w.data -> 'items') > 0`)
      .getCount();
  }

  /** The user's own non-empty workspaces among `ids`, in that order. */
  private async shown(userId: string, ids: string[]) {
    if (!ids.length) return [];
    const rows = await this.workspaces.find({
      where: { userId, id: In(ids) },
    });
    const byId = new Map(rows.map((w) => [w.id, w]));
    return ids.flatMap((id) => {
      const w = byId.get(id);
      return w?.data?.items.length ? [{ ...w, data: w.data }] : [];
    });
  }
}
