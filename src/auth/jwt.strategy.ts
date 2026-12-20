import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { EnvService } from '../env/env.service';
import { UsersService } from '../users/users.service';
import { AuthUser } from './current-user.decorator';

interface JwtPayload {
  sub: string;
  username: string;
  /** User's token version when the token was issued. */
  ver?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly env: EnvService,
    private readonly users: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: env.jwt.secret,
    });
  }

  /** Rejects tokens issued before the last password change or for unverified accounts. */
  async validate(payload: JwtPayload): Promise<AuthUser> {
    const user = await this.users.findById(payload.sub).catch(() => null);
    if (
      !user ||
      !user.emailVerified ||
      (payload.ver ?? 0) !== user.tokenVersion
    )
      throw new UnauthorizedException();
    return {
      id: user.id,
      username: user.username,
      isDeveloper: this.env.isDeveloper(user.email),
    };
  }
}
