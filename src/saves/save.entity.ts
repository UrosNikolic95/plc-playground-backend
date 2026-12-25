import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

export interface SavedItem {
  id: number;
  t: string;
  x: number;
  y: number;
  o?: Record<string, unknown>;
  /** Only in debugging missions: the part does not do its job. */
  broken?: boolean;
}

export interface SavedWire {
  id: number;
  a: string;
  b: string;
  c: number;
  /** Only in debugging missions: the wire is there but carries nothing. */
  burnt?: boolean;
}

/** One mission's layout, wiring, settings, program and RUN/STOP state. */
export interface SaveData {
  items: SavedItem[];
  wires: SavedWire[];
  prog: string;
  run: boolean;
}

@Entity('saves')
@Index(['userId', 'missionId'], { unique: true })
export class Save {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'mission_id', length: 20 })
  missionId!: string;

  @Column({ type: 'jsonb' })
  data!: SaveData;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
