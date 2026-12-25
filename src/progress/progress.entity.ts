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

/** A player's best passing result for one mission. */
@Entity('progress')
@Index(['userId', 'missionId'], { unique: true })
export class Progress {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'mission_id', length: 20 })
  missionId!: string;

  /** 1–3 stars for workmanship, graded by the game's connection check. */
  @Column({ type: 'int' })
  stars!: number;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
