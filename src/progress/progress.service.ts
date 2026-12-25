import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CatalogService } from '../catalog/catalog.service';
import { SavesService } from '../saves/saves.service';
import { Progress } from './progress.entity';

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
      select: { missionId: true, stars: true, updatedAt: true },
    });
  }

  /**
   * Records that the player's saved build for a mission passed inspection.
   * The checks and the grading run in the browser, so the stars are reported
   * by it. Only an improvement is kept.
   */
  async recordPass(userId: string, missionId: string, stars: number) {
    const mission = await this.catalog.requireMission(missionId);
    if (mission.isExample)
      throw new BadRequestException('Examples are not scored');
    const save = await this.saves.get(userId, missionId);
    if (!save)
      throw new BadRequestException('Save the build before recording a pass');
    const prev = await this.repo.findOne({ where: { userId, missionId } });
    const improved = !prev || stars > prev.stars;
    if (improved)
      await this.repo.upsert({ userId, missionId, stars }, [
        'userId',
        'missionId',
      ]);
    const best = { stars: improved ? stars : prev.stars };
    return { missionId, stars, improved, best };
  }
}
