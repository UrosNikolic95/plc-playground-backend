import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SkillProfileDto } from './dto/skill-profile.dto';
import { SkillsService } from './skills.service';

/** Skills pages: a player edits their own; anyone may read a public one. */
@Controller('skills')
export class SkillsController {
  constructor(private readonly skills: SkillsService) {}

  // "me" cannot be a username: those have at least 3 characters.
  @Get('me')
  @UseGuards(JwtAuthGuard)
  own(@CurrentUser() u: AuthUser) {
    return this.skills.own(u.id);
  }

  @Put('me')
  @UseGuards(JwtAuthGuard)
  update(@CurrentUser() u: AuthUser, @Body() dto: SkillProfileDto) {
    return this.skills.update(u.id, dto);
  }

  @Get(':username')
  published(@Param('username') username: string) {
    return this.skills.published(username);
  }
}
