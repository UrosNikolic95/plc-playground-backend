import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from '../catalog/catalog.module';
import { Progress } from '../progress/progress.entity';
import { UsersModule } from '../users/users.module';
import { Workspace } from '../workspaces/workspace.entity';
import { SkillProfile } from './skill-profile.entity';
import { SkillsController } from './skills.controller';
import { SkillsService } from './skills.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([SkillProfile, Workspace, Progress]),
    UsersModule,
    CatalogModule,
  ],
  providers: [SkillsService],
  controllers: [SkillsController],
})
export class SkillsModule {}
