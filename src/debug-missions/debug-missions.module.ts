import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SavesModule } from '../saves/saves.module';
import { Workspace } from '../workspaces/workspace.entity';
import { DebugAttempt } from './debug-attempt.entity';
import { DebugMission } from './debug-mission.entity';
import { DebugMissionsController } from './debug-missions.controller';
import { DebugMissionsService } from './debug-missions.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([DebugMission, DebugAttempt, Workspace]),
    SavesModule,
  ],
  providers: [DebugMissionsService],
  controllers: [DebugMissionsController],
})
export class DebugMissionsModule {}
