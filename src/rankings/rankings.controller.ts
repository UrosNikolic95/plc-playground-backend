import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { RANKINGS, RankingKind, RankingsService } from './rankings.service';

/** Public leaderboards: anyone, logged in or not, may look. */
@Controller('rankings')
export class RankingsController {
  constructor(private readonly rankings: RankingsService) {}

  @Get()
  async list(@Query('by') by = 'passed') {
    if (!RANKINGS.includes(by as RankingKind))
      throw new BadRequestException(
        `Unknown ranking "${by}". Use one of: ${RANKINGS.join(', ')}.`,
      );
    const kind = by as RankingKind;
    return { by: kind, rows: await this.rankings.list(kind) };
  }
}
