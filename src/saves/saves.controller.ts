import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SaveDto } from './dto/save.dto';
import { SavesService } from './saves.service';

@Controller('saves')
@UseGuards(JwtAuthGuard)
export class SavesController {
  constructor(private readonly saves: SavesService) {}

  @Get()
  all(@CurrentUser() u: AuthUser) {
    return this.saves.all(u.id);
  }

  @Get(':missionId')
  async one(@CurrentUser() u: AuthUser, @Param('missionId') missionId: string) {
    const data = await this.saves.get(u.id, missionId);
    if (!data) throw new NotFoundException('No save for this mission');
    return data;
  }

  @Put(':missionId')
  put(
    @CurrentUser() u: AuthUser,
    @Param('missionId') missionId: string,
    @Body() dto: SaveDto,
  ) {
    return this.saves.put(u.id, missionId, dto);
  }

  /** "Restart from the beginning": drop the save so the start layout loads. */
  @Delete(':missionId')
  @HttpCode(204)
  remove(@CurrentUser() u: AuthUser, @Param('missionId') missionId: string) {
    return this.saves.remove(u.id, missionId);
  }
}
