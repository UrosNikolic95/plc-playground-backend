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

  @Column({ name: 'password_hash' })
  passwordHash!: string;

  /** The mission or example the player had open last. */
  @Column({ name: 'current_mission_id', length: 20, default: 'm1' })
  currentMissionId!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;
}
