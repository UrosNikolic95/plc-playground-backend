import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { CatalogModule } from './catalog/catalog.module';
import { EnvModule } from './env/env.module';
import { EnvService } from './env/env.service';
import { ProgressModule } from './progress/progress.module';
import { SavesModule } from './saves/saves.module';
import { UsersModule } from './users/users.module';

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
  ],
  controllers: [AppController],
})
export class AppModule {}
