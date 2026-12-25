import {
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MISSION_SEED, PART_SEED } from './catalog.seed';
import { Mission } from './mission.entity';
import { Part } from './part.entity';

@Injectable()
export class CatalogService implements OnApplicationBootstrap {
  private readonly log = new Logger(CatalogService.name);
  private typeCache: Set<string> | null = null;

  constructor(
    @InjectRepository(Part) private readonly parts: Repository<Part>,
    @InjectRepository(Mission) private readonly missions: Repository<Mission>,
  ) {}

  /** Upserts the built-in parts and missions so the tables always match the game. */
  async onApplicationBootstrap() {
    await this.parts.upsert(PART_SEED, ['type']);
    await this.missions.upsert(MISSION_SEED, ['id']);
    this.typeCache = null;
    this.log.log(
      `Catalog ready: ${PART_SEED.length} parts, ${MISSION_SEED.length} missions`,
    );
  }

  listParts() {
    return this.parts.find({ order: { sortOrder: 'ASC' } });
  }

  listMissions() {
    return this.missions.find({ order: { sortOrder: 'ASC' } });
  }

  async requireMission(id: string) {
    const m = await this.missions.findOne({ where: { id } });
    if (!m) throw new NotFoundException(`Unknown mission "${id}"`);
    return m;
  }

  /** Every part type a build may contain. */
  async partTypes() {
    if (!this.typeCache) {
      const all = await this.parts.find();
      this.typeCache = new Set(all.map((p) => p.type));
    }
    return this.typeCache;
  }
}
