import { Injectable, Inject, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as oracledb from 'oracledb';
import { TreeSpecies } from './tree-species.entity';

@Injectable()
export class SpeciesService {
  constructor(
    @Inject('ORACLE_POOL') private readonly pool: oracledb.Pool,
    @InjectRepository(TreeSpecies)
    private readonly speciesRepo: Repository<TreeSpecies>,
  ) {}

  async search(query: string): Promise<TreeSpecies[]> {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];

    const connection = await this.pool.getConnection();
    try {
      const result = await connection.execute(
        `SELECT * FROM "tree_species" 
         WHERE LOWER("commonName") LIKE :search 
         OR LOWER("scientificName") LIKE :search`,
        { search: `%${q}%` },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      return result.rows as TreeSpecies[];
    } finally {
      await connection.close();
    }
  }
}
