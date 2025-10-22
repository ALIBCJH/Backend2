import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TreesService } from './trees.service';
import { TreesController } from './trees.controller';
import { Tree } from './tree.entity';
import { User } from '../users/user.entity';
import { SpeciesService } from './species.service';
import { SpeciesController } from './species.controller';
import { TreeSpecies } from './tree-species.entity';
import { OracleModule } from '../db/oracle.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Tree, User, TreeSpecies]),
    OracleModule
  ],
  controllers: [TreesController, SpeciesController],
  providers: [TreesService, SpeciesService],
  exports: [TreesService, SpeciesService],
})
export class TreesModule {}
