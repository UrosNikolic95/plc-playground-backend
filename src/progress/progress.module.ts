import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from '../catalog/catalog.module';
import { SavesModule } from '../saves/saves.module';
import { Progress } from './progress.entity';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';

@Module({
  imports: [TypeOrmModule.forFeature([Progress]), CatalogModule, SavesModule],
  providers: [ProgressService],
  controllers: [ProgressController],
})
export class ProgressModule {}
