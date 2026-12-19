import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { CredentialsDto } from './dto/credentials.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: CredentialsDto) {
    if (await this.users.findByUsername(dto.username))
      throw new ConflictException('That username is taken');
    const user = await this.users.create(
      dto.username,
      await bcrypt.hash(dto.password, 10),
    );
    return this.session(user);
  }

  async login(dto: CredentialsDto) {
    const user = await this.users.findByUsername(dto.username);
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash)))
      throw new UnauthorizedException('Wrong username or password');
    return this.session(user);
  }

  private async session(user: User) {
    return {
      accessToken: await this.jwt.signAsync({
        sub: user.id,
        username: user.username,
      }),
      user: UsersService.toPublic(user),
    };
  }
}
