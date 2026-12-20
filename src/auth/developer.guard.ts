import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthUser } from './current-user.decorator';

/**
 * Lets through only accounts listed in DEVELOPER_EMAILS. Use after
 * JwtAuthGuard, which puts the user on the request.
 */
@Injectable()
export class DeveloperGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const user = ctx.switchToHttp().getRequest<{ user?: AuthUser }>().user;
    if (!user?.isDeveloper)
      throw new ForbiddenException('Only the developer can do this.');
    return true;
  }
}
