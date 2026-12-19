import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { SaveData } from '../saves/save.entity';
import { User } from '../users/user.entity';

/** One named free-build workspace. A user can keep several. */
@Entity('workspaces')
@Index(['userId', 'createdAt'])
export class Workspace {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ length: 60 })
  name!: string;

  /** Null means empty: the free build's start layout. */
  @Column({ type: 'jsonb', nullable: true })
  data!: SaveData | null;

  /**
   * Whether the build passed every free-build check when last opened or
   * changed. The checks run in the browser, so this is reported by it.
   */
  @Column({ name: 'passes_checks', default: false })
  passesChecks!: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
