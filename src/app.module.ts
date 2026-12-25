import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { CatalogModule } from './catalog/catalog.module';
import { DebugMissionsModule } from './debug-missions/debug-missions.module';
import { EnvModule } from './env/env.module';
import { EnvService } from './env/env.service';
import { ProgressModule } from './progress/progress.module';
import { RankingsModule } from './rankings/rankings.module';
import { SavesModule } from './saves/saves.module';
import { SkillsModule } from './skills/skills.module';
import { SuggestionsModule } from './suggestions/suggestions.module';
import { UsersModule } from './users/users.module';
import { WorkspacesModule } from './workspaces/workspaces.module';

@Module({
  imports: [
    EnvModule,
    TypeOrmModule.forRootAsync({
      inject: [EnvService],
      useFactory: (env: EnvService) => ({
        ...env.database,
        autoLoadEntities: true,
      }),
    }),
    UsersModule,
    AuthModule,
    CatalogModule,
    SavesModule,
    ProgressModule,
    WorkspacesModule,
    RankingsModule,
    SuggestionsModule,
    SkillsModule,
    DebugMissionsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
