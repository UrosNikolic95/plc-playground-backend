import {
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProgressService } from './progress.service';

@Controller('progress')
@UseGuards(JwtAuthGuard)
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Get()
  list(@CurrentUser() u: AuthUser) {
    return this.progress.list(u.id);
  }

  @Post(':missionId/pass')
  @HttpCode(200)
  pass(@CurrentUser() u: AuthUser, @Param('missionId') missionId: string) {
    return this.progress.recordPass(u.id, missionId);
  }
}
