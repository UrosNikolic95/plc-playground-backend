import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CatalogService } from '../catalog/catalog.service';
import { SavesService } from '../saves/saves.service';
import { Progress } from './progress.entity';
import { starsFor } from './stars';

@Injectable()
export class ProgressService {
  constructor(
    @InjectRepository(Progress) private readonly repo: Repository<Progress>,
    private readonly catalog: CatalogService,
    private readonly saves: SavesService,
  ) {}

  list(userId: string) {
    return this.repo.find({
      where: { userId },
      select: { missionId: true, stars: true, cost: true, updatedAt: true },
    });
  }

  /**
   * Records that the player's saved build for a mission passed inspection.
   * The cost and stars are worked out here from the stored save and the
   * catalog prices, not taken from the client. Only an improvement is kept.
   */
  async recordPass(userId: string, missionId: string) {
    const mission = await this.catalog.requireMission(missionId);
    if (mission.isExample)
      throw new BadRequestException('Examples are not scored');
    const save = await this.saves.get(userId, missionId);
    if (!save)
      throw new BadRequestException('Save the build before recording a pass');
    const cost = await this.saves.cost(save);
    const stars = starsFor(cost, mission.budget);
    const prev = await this.repo.findOne({ where: { userId, missionId } });
    const better =
      !prev || stars > prev.stars || (stars === prev.stars && cost < prev.cost);
    if (better)
      await this.repo.upsert({ userId, missionId, stars, cost }, [
        'userId',
        'missionId',
      ]);
    const best = better
      ? { stars, cost }
      : { stars: prev.stars, cost: prev.cost };
    return { missionId, stars, cost, improved: better, best };
  }
}
