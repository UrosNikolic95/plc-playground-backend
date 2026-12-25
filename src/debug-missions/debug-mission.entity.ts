import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { SaveData } from '../saves/save.entity';
import { User } from '../users/user.entity';

/** A player-made mission: a working machine with faults put in, for others to repair. */
@Entity('debug_missions')
@Index(['createdAt'])
export class DebugMission {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'author_id', type: 'uuid' })
  authorId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_id' })
  author?: User;

  @Column({ length: 80 })
  title!: string;

  /** What the "customer" reports. */
  @Column({ type: 'text' })
  brief!: string;

  /** The working machine, copied when the mission was made. */
  @Column({ type: 'jsonb' })
  source!: SaveData;

  /** The same machine with the faults in it. */
  @Column({ type: 'jsonb' })
  data!: SaveData;

  /** How many faults were put in. */
  @Column({ type: 'int' })
  faults!: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
