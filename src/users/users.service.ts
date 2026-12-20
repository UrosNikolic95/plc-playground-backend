import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EnvService } from '../env/env.service';
import { User } from './user.entity';

export interface PublicUser {
  id: string;
  username: string;
  email: string | null;
  currentMissionId: string;
  /** May review suggestions; shows the "Review suggestions" button. */
  isDeveloper: boolean;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    private readonly env: EnvService,
  ) {}

  findByUsername(username: string) {
    return this.repo.findOne({ where: { username: username.toLowerCase() } });
  }

  findByEmail(email: string) {
    return this.repo.findOne({ where: { email: email.toLowerCase() } });
  }

  /** Login accepts either the username or the email address. */
  findByLogin(login: string) {
    return login.includes('@')
      ? this.findByEmail(login)
      : this.findByUsername(login);
  }

  async findById(id: string) {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  create(username: string, email: string, passwordHash: string) {
    return this.repo.save(
      this.repo.create({
        username: username.toLowerCase(),
        email: email.toLowerCase(),
        passwordHash,
      }),
    );
  }

  async markEmailVerified(id: string) {
    await this.repo.update({ id }, { emailVerified: true });
    return this.findById(id);
  }

  /** Sets a new password and signs out every existing session. */
  async setPassword(id: string, passwordHash: string) {
    await this.repo.increment({ id }, 'tokenVersion', 1);
    await this.repo.update({ id }, { passwordHash });
    return this.findById(id);
  }

  async setCurrentMission(id: string, missionId: string) {
    await this.repo.update({ id }, { currentMissionId: missionId });
    return this.findById(id);
  }

  toPublic(u: User): PublicUser {
    return {
      id: u.id,
      username: u.username,
      email: u.email,
      currentMissionId: u.currentMissionId,
      isDeveloper: this.env.isDeveloper(u.email),
    };
  }
}
