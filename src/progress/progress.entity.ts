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

  /** 1–3 stars, from the cost against the budget. */
  @Column({ type: 'int' })
  stars!: number;

  /** Bill-of-materials total of the best passing build, in euros. */
  @Column({ type: 'int' })
  cost!: number;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
