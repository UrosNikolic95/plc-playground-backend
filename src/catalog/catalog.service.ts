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

/** Price of one wire, in euros. */
export const WIRE_PRICE = 1;

@Injectable()
export class CatalogService implements OnApplicationBootstrap {
  private readonly log = new Logger(CatalogService.name);
  private priceCache: Map<string, number> | null = null;

  constructor(
    @InjectRepository(Part) private readonly parts: Repository<Part>,
    @InjectRepository(Mission) private readonly missions: Repository<Mission>,
  ) {}

  /** Upserts the built-in parts and missions so the tables always match the game. */
  async onApplicationBootstrap() {
    await this.parts.upsert(PART_SEED, ['type']);
    await this.missions.upsert(MISSION_SEED, ['id']);
    this.priceCache = null;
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

  async priceMap() {
    if (!this.priceCache) {
      const all = await this.parts.find();
      this.priceCache = new Map(all.map((p) => [p.type, p.price]));
    }
    return this.priceCache;
  }

  /** Bill-of-materials total: every placed part plus each wire. */
  async cost(itemTypes: string[], wireCount: number) {
    const prices = await this.priceMap();
    return (
      itemTypes.reduce((sum, t) => sum + (prices.get(t) ?? 0), 0) +
      wireCount * WIRE_PRICE
    );
  }
}
