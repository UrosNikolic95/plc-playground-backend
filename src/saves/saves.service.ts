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
    return { missionId };
  }

  /**
   * Checks every part exists and keeps only the fields a save holds. Faults
   * (broken parts, burnt wires) are kept only for debugging missions.
   */
  async clean(dto: SaveDto, { faults = false } = {}): Promise<SaveData> {
    const types = await this.catalog.partTypes();
    const unknown = dto.items.find((i) => !types.has(i.t));
    if (unknown) throw new BadRequestException(`Unknown part "${unknown.t}"`);
    return {
      items: dto.items.map(({ id, t, x, y, o, broken }) => ({
        id,
        t,
        x,
        y,
        ...(o && { o }),
        ...(faults && broken && { broken }),
      })),
      wires: dto.wires.map(({ id, a, b, c, burnt }) => ({
        id,
        a,
        b,
        c,
        ...(faults && burnt && { burnt }),
      })),
      prog: dto.prog,
      run: dto.run,
    };
  }

  async remove(userId: string, missionId: string) {
    await this.repo.delete({ userId, missionId });
  }
}
