import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SaveDto } from '../saves/dto/save.dto';
import { SavesService } from '../saves/saves.service';
import { Workspace } from './workspace.entity';

/** How many free-build workspaces one user may keep. */
export const MAX_WORKSPACES = 20;

const FREE = 'free';

@Injectable()
export class WorkspacesService {
  constructor(
    @InjectRepository(Workspace) private readonly repo: Repository<Workspace>,
    private readonly saves: SavesService,
  ) {}

  /**
   * The user's workspaces, oldest first. A user with none gets one, seeded
   * from the single free-build save kept before workspaces existed.
   */
  async list(userId: string) {
    const rows = await this.find(userId);
    if (rows.length) return rows;
    const legacy = await this.saves.get(userId, FREE);
    await this.repo.save(
      this.repo.create({ userId, name: 'Workspace 1', data: legacy }),
    );
    if (legacy) await this.saves.remove(userId, FREE);
    return this.find(userId);
  }

  async create(userId: string, name: string) {
    const count = await this.repo.count({ where: { userId } });
    if (count >= MAX_WORKSPACES)
      throw new BadRequestException(
        `You can keep up to ${MAX_WORKSPACES} workspaces. Delete one first.`,
      );
    return this.repo.save(this.repo.create({ userId, name, data: null }));
  }

  async rename(userId: string, id: string, name: string) {
    const ws = await this.require(userId, id);
    ws.name = name;
    return this.repo.save(ws);
  }

  async putData(userId: string, id: string, dto: SaveDto) {
    const ws = await this.require(userId, id);
    ws.data = await this.saves.clean(dto);
    await this.repo.save(ws);
    return { id, cost: await this.saves.cost(ws.data) };
  }

  /** "Restart from the beginning": back to an empty workspace. */
  async clearData(userId: string, id: string) {
    const ws = await this.require(userId, id);
    ws.data = null;
    await this.repo.save(ws);
  }

  async setChecks(userId: string, id: string, passed: boolean) {
    const ws = await this.require(userId, id);
    if (ws.passesChecks === passed) return;
    ws.passesChecks = passed;
    await this.repo.save(ws);
  }

  async remove(userId: string, id: string) {
    await this.require(userId, id);
    await this.repo.delete({ id, userId });
  }

  private find(userId: string) {
    return this.repo.find({ where: { userId }, order: { createdAt: 'ASC' } });
  }

  private async require(userId: string, id: string) {
    const ws = await this.repo.findOne({ where: { id, userId } });
    if (!ws) throw new NotFoundException('No such workspace');
    return ws;
  }
}
