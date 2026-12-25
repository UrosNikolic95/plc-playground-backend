import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { SaveData } from '../saves/save.entity';
import { User } from '../users/user.entity';
import { DebugMission } from './debug-mission.entity';

/** One player's repair of one debugging mission. */
@Entity('debug_attempts')
@Index(['userId', 'missionId'], { unique: true })
export class DebugAttempt {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Index()
  @Column({ name: 'mission_id', type: 'uuid' })
  missionId!: string;

  @ManyToOne(() => DebugMission, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'mission_id' })
  mission?: DebugMission;

  /** Null: starting over from the faulty machine. */
  @Column({ type: 'jsonb', nullable: true })
  data!: SaveData | null;

  /** First time the repair passed; kept when the player starts over. */
  @Column({ name: 'solved_at', type: 'timestamptz', nullable: true })
  solvedAt!: Date | null;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
