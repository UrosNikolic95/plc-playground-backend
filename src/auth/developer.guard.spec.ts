import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import type { AuthUser } from './current-user.decorator';
import { DeveloperGuard } from './developer.guard';

const ctx = (user?: AuthUser) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext;

describe('DeveloperGuard', () => {
  const guard = new DeveloperGuard();

  it('lets the developer through', () => {
    expect(
      guard.canActivate(ctx({ id: '1', username: 'dev', isDeveloper: true })),
    ).toBe(true);
  });

  it('refuses other players and requests without a user', () => {
    expect(() =>
      guard.canActivate(ctx({ id: '2', username: 'p', isDeveloper: false })),
    ).toThrow(ForbiddenException);
    expect(() => guard.canActivate(ctx())).toThrow(ForbiddenException);
  });
});
