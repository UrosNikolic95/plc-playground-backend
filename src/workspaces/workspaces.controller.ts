import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SaveDto } from '../saves/dto/save.dto';
import { WorkspaceChecksDto, WorkspaceNameDto } from './dto/workspace.dto';
import { WorkspacesService } from './workspaces.service';

/** Free-build workspaces: several named builds per user. */
@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspacesController {
  constructor(private readonly workspaces: WorkspacesService) {}

  @Get()
  list(@CurrentUser() u: AuthUser) {
    return this.workspaces.list(u.id);
  }

  @Post()
  create(@CurrentUser() u: AuthUser, @Body() dto: WorkspaceNameDto) {
    return this.workspaces.create(u.id, dto.name);
  }

  @Patch(':id')
  rename(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkspaceNameDto,
  ) {
    return this.workspaces.rename(u.id, id, dto.name);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.workspaces.remove(u.id, id);
  }

  @Put(':id/data')
  putData(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveDto,
  ) {
    return this.workspaces.putData(u.id, id, dto);
  }

  /** The browser reports whether the build passes every free-build check. */
  @Put(':id/checks')
  @HttpCode(204)
  setChecks(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: WorkspaceChecksDto,
  ) {
    return this.workspaces.setChecks(u.id, id, dto.passed);
  }

  @Delete(':id/data')
  @HttpCode(204)
  clearData(
    @CurrentUser() u: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.workspaces.clearData(u.id, id);
  }
}
