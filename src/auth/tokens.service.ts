import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import { IsNull, Repository } from 'typeorm';
import { UserToken, UserTokenType } from './user-token.entity';

const TTL_MS: Record<UserTokenType, number> = {
  verify_email: 24 * 60 * 60 * 1000,
  reset_password: 60 * 60 * 1000,
};

const hash = (raw: string) => createHash('sha256').update(raw).digest('hex');

@Injectable()
export class TokensService {
  constructor(
    @InjectRepository(UserToken) private readonly repo: Repository<UserToken>,
  ) {}

  /** Issues a fresh token, revoking any unused one of the same type. */
  async issue(userId: string, type: UserTokenType) {
    await this.revoke(userId, type);
    const raw = randomBytes(32).toString('base64url');
    await this.repo.insert({
      userId,
      type,
      tokenHash: hash(raw),
      expiresAt: new Date(Date.now() + TTL_MS[type]),
    });
    return raw;
  }

  /** Marks the token used and returns its user id, or throws if it is not valid. */
  async consume(raw: string, type: UserTokenType) {
    const t = await this.repo.findOne({
      where: { tokenHash: hash(raw), type, usedAt: IsNull() },
    });
    if (!t || t.expiresAt.getTime() < Date.now())
      throw new BadRequestException({
        message: 'This link is invalid or has expired. Ask for a new one.',
        code: 'TOKEN_INVALID',
      });
    // Conditional update so two concurrent uses cannot both succeed.
    const res = await this.repo.update(
      { id: t.id, usedAt: IsNull() },
      { usedAt: new Date() },
    );
    if (!res.affected)
      throw new BadRequestException({
        message: 'This link has already been used.',
        code: 'TOKEN_INVALID',
      });
    return t.userId;
  }

  async revoke(userId: string, type: UserTokenType) {
    await this.repo.update(
      { userId, type, usedAt: IsNull() },
      { usedAt: new Date() },
    );
  }
}
