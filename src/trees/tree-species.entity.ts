import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'tree_species' })
export class TreeSpecies {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  commonName: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  scientificName: string | null;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  synonyms: string | null;

  @Column({ type: 'varchar', length: 2000, nullable: true })
  description: string | null;
}
