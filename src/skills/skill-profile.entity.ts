import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

/** What a player adds to their skills page; the rest is counted from their work. */
@Entity('skill_profiles')
export class SkillProfile {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'first_name', length: 60 })
  firstName!: string;

  @Column({ name: 'last_name', length: 60 })
  lastName!: string;

  /** Off until the player turns it on: the page shows their real name. */
  @Column({ name: 'is_public', default: false })
  isPublic!: boolean;

  /**
   * Workspaces shown as demonstrations, in order. May name workspaces deleted
   * or emptied since; those are left out when the page is read.
   */
  @Column({ name: 'workspace_ids', type: 'uuid', array: true, default: [] })
  workspaceIds!: string[];

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}
