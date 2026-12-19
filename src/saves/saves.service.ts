import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';
import { CatalogService } from '../catalog/catalog.service';
import { SaveDto } from './dto/save.dto';
import { Save, SaveData } from './save.entity';

@Injectable()
export class SavesService {
  constructor(
    @InjectRepository(Save) private readonly repo: Repository<Save>,
    private readonly catalog: CatalogService,
  ) {}

  /** All of a user's saves, keyed by mission id. */
  async all(userId: string): Promise<Record<string, SaveData>> {
    const rows = await this.repo.find({ where: { userId } });
    return Object.fromEntries(rows.map((r) => [r.missionId, r.data]));
  }

  async get(userId: string, missionId: string) {
    const row = await this.repo.findOne({ where: { userId, missionId } });
    return row?.data ?? null;
  }

  async put(userId: string, missionId: string, dto: SaveDto) {
    await this.catalog.requireMission(missionId);
    const data = await this.clean(dto);
    // jsonb column: TypeORM's deep-partial type cannot describe free-form part settings.
    const row = { userId, missionId, data } as QueryDeepPartialEntity<Save>;
    await this.repo.upsert(row, ['userId', 'missionId']);
    return { missionId, cost: await this.cost(data) };
  }

  /** Checks every part exists and keeps only the fields a save holds. */
  async clean(dto: SaveDto): Promise<SaveData> {
    const prices = await this.catalog.priceMap();
    const unknown = dto.items.find((i) => !prices.has(i.t));
    if (unknown) throw new BadRequestException(`Unknown part "${unknown.t}"`);
    return {
      items: dto.items.map(({ id, t, x, y, o }) =>
        o ? { id, t, x, y, o } : { id, t, x, y },
      ),
      wires: dto.wires.map(({ id, a, b, c }) => ({ id, a, b, c })),
      prog: dto.prog,
      run: dto.run,
    };
  }

  async remove(userId: string, missionId: string) {
    await this.repo.delete({ userId, missionId });
  }

  cost(data: SaveData) {
    return this.catalog.cost(
      data.items.map((i) => i.t),
      data.wires.length,
    );
  }
}
