import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SaveDto } from '../saves/dto/save.dto';
import { DebugMissionsService } from './debug-missions.service';
import { CreateDebugMissionDto } from './dto/debug-mission.dto';

const CREATE_LIMIT = { default: { limit: 20, ttl: 60 * 60_000 } };

/** Debugging missions made by players: anyone may read and try them. */
@Controller('debug-missions')
export class DebugMissionsController {
  constructor(private readonly missions: DebugMissionsService) {}

  @Get()
  list() {
    return this.missions.list();
  }

  @Get('solved')
  @UseGuards(JwtAuthGuard)
  solved(@CurrentUser() u: AuthUser) {
    return this.missions.solved(u.id);
  }

  /** Working workspaces of all players, to make a mission from. */
  @Get('sources')
  @UseGuards(JwtAuthGuard)
  sources(@CurrentUser() u: AuthUser) {
    return this.missions.sources(u.id);
  }

  @Get('sources/:id')
  @UseGuards(JwtAuthGuard)
  source(@Param('id', ParseUUIDPipe) id: string) {
    return this.missions.source(id);
  }

  @Get(':id')
  one(@Param('id', ParseUUIDPipe) id: string) {
    return this.missions.one(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, ThrottlerGuard)
  @Throttle(CREATE_LIMIT)
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateDebugMissionDto) {
    return this.missions.create(u.id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(204)
  remove(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.missions.remove(u, id);
  }

  @Get(':id/attempt')
  @UseGuards(JwtAuthGuard)
  attempt(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.missions.attempt(u.id, id);
  }

  @Put(':id/attempt')
  @UseGuards(JwtAuthGuard)
  @HttpCode(204)
  putAttempt(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveDto,
  ) {
    return this.missions.putAttempt(u.id, id, dto);
  }

  /** "Restart from the beginning". A solved mission stays solved. */
  @Delete(':id/attempt')
  @UseGuards(JwtAuthGuard)
  @HttpCode(204)
  clearAttempt(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.missions.clearAttempt(u.id, id);
  }

  @Post(':id/solve')
  @UseGuards(JwtAuthGuard)
  @HttpCode(204)
  solve(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.missions.solve(u.id, id);
  }
}
