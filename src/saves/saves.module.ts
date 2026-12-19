import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogModule } from '../catalog/catalog.module';
import { Save } from './save.entity';
import { SavesController } from './saves.controller';
import { SavesService } from './saves.service';

@Module({
  imports: [TypeOrmModule.forFeature([Save]), CatalogModule],
  providers: [SavesService],
  controllers: [SavesController],
  exports: [SavesService],
})
export class SavesModule {}
