import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true, length: 40 })
  username!: string;

  /** Stored lower-case. Nullable only for accounts made before emails existed. */
  @Column({ type: 'varchar', unique: true, length: 254, nullable: true })
  email!: string | null;

  /** Login is refused until the player follows the link in the verification email. */
  @Column({ name: 'email_verified', default: false })
  emailVerified!: boolean;

  @Column({ name: 'password_hash' })
  passwordHash!: string;

  /**
   * Carried in every JWT. Bumped when the password changes, which
   * invalidates every session issued before.
   */
  @Column({ name: 'token_version', type: 'int', default: 0 })
  tokenVersion!: number;

  /** The mission or example the player had open last. */
  @Column({ name: 'current_mission_id', length: 20, default: 'm1' })
  currentMissionId!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
