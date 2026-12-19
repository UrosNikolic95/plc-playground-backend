import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CatalogService } from '../catalog/catalog.service';
import { UpdateMeDto } from './dto/update-me.dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly catalog: CatalogService,
  ) {}

  @Get('me')
  async me(@CurrentUser() u: AuthUser) {
    return UsersService.toPublic(await this.users.findById(u.id));
  }

  @Patch('me')
  async update(@CurrentUser() u: AuthUser, @Body() dto: UpdateMeDto) {
    await this.catalog.requireMission(dto.currentMissionId);
    return UsersService.toPublic(
      await this.users.setCurrentMission(u.id, dto.currentMissionId),
    );
  }
}
