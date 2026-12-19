import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';

export interface PublicUser {
  id: string;
  username: string;
  currentMissionId: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
  ) {}

  findByUsername(username: string) {
    return this.repo.findOne({ where: { username: username.toLowerCase() } });
  }

  async findById(id: string) {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  create(username: string, passwordHash: string) {
    return this.repo.save(
      this.repo.create({ username: username.toLowerCase(), passwordHash }),
    );
  }

  async setCurrentMission(id: string, missionId: string) {
    await this.repo.update({ id }, { currentMissionId: missionId });
    return this.findById(id);
  }

  static toPublic(u: User): PublicUser {
    return {
      id: u.id,
      username: u.username,
      currentMissionId: u.currentMissionId,
    };
  }
}
