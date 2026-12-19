import { Controller, Get } from '@nestjs/common';
import { CatalogService } from './catalog.service';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  /** Parts and missions in one call, since the game needs both to start. */
  @Get()
  async all() {
    const [parts, missions] = await Promise.all([
      this.catalog.listParts(),
      this.catalog.listMissions(),
    ]);
    return { parts, missions };
  }

  @Get('parts')
  parts() {
    return this.catalog.listParts();
  }

  @Get('missions')
  missions() {
    return this.catalog.listMissions();
  }
}
