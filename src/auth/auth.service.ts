import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { EnvService } from '../env/env.service';
import { MailService } from '../mail/mail.service';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/credentials.dto';
import { TokensService } from './tokens.service';

/** Same answer whether or not the address has an account, so it cannot be probed. */
const SENT_IF_EXISTS = {
  message: 'If an account uses that address, an email is on its way.',
};

@Injectable()
export class AuthService {
  private readonly log = new Logger(AuthService.name);
  private readonly appUrl: string;

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly tokens: TokensService,
    private readonly mail: MailService,
    env: EnvService,
  ) {
    this.appUrl = env.appUrl;
  }

  /** Creates an unverified account and emails the verification link. */
  async register(dto: RegisterDto) {
    if (await this.users.findByUsername(dto.username))
      throw new ConflictException('That username is taken');
    if (await this.users.findByEmail(dto.email))
      throw new ConflictException('An account already uses that email address');
    const user = await this.users.create(
      dto.username,
      dto.email,
      await bcrypt.hash(dto.password, 10),
    );
    // The account exists either way; if the email fails the player can ask for it again.
    const sent = await this.trySend(() => this.sendVerification(user));
    return {
      message: sent
        ? `Account created. Check ${user.email} for the link to verify it.`
        : 'Account created, but the verification email could not be sent. Try logging in later to have it sent again.',
    };
  }

  async login(dto: LoginDto) {
    const user = await this.users.findByLogin(dto.login);
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash)))
      throw new UnauthorizedException('Wrong username or password');
    if (!user.emailVerified)
      throw new ForbiddenException({
        message:
          'Verify your email address first: follow the link we sent you.',
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
      });
    return this.session(user);
  }

  /** Following the emailed link verifies the address and signs the player in. */
  async verifyEmail(token: string) {
    const userId = await this.tokens.consume(token, 'verify_email');
    return this.session(await this.users.markEmailVerified(userId));
  }

  async resendVerification(email: string) {
    const user = await this.users.findByEmail(email);
    if (user && !user.emailVerified)
      await this.trySend(() => this.sendVerification(user));
    return SENT_IF_EXISTS;
  }

  /** "Forgot password": emails a link to set a new one. */
  async forgotPassword(email: string) {
    const user = await this.users.findByEmail(email);
    if (user) await this.trySend(() => this.sendReset(user));
    return SENT_IF_EXISTS;
  }

  /**
   * Sets a new password from an emailed link. Signs out every other
   * session; the link also proves the address, so it counts as verified.
   */
  async resetPassword(dto: ResetPasswordDto) {
    const userId = await this.tokens.consume(dto.token, 'reset_password');
    await this.users.setPassword(userId, await bcrypt.hash(dto.password, 10));
    const user = await this.users.markEmailVerified(userId);
    await this.tokens.revoke(userId, 'verify_email');
    return this.session(user);
  }

  /** Signed-in password change. Other sessions are signed out; this one gets a new token. */
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.users.findById(userId);
    // 400, not 401: a wrong current password must not sign the player out.
    if (!(await bcrypt.compare(dto.currentPassword, user.passwordHash)))
      throw new BadRequestException('Current password is wrong');
    const updated = await this.users.setPassword(
      userId,
      await bcrypt.hash(dto.newPassword, 10),
    );
    await this.tokens.revoke(userId, 'reset_password');
    return this.session(updated);
  }

  private async sendVerification(user: User) {
    if (!user.email) return;
    const link = `${this.appUrl}/verify-email?token=${await this.tokens.issue(user.id, 'verify_email')}`;
    await this.mail.send({
      to: user.email,
      subject: 'Verify your PLC playground account',
      text: `Hi ${user.username},\n\nConfirm your email address to start building:\n${link}\n\nThe link works for 24 hours. If you did not sign up, ignore this email.`,
      html: `<p>Hi ${user.username},</p><p>Confirm your email address to start building:</p><p><a href="${link}">Verify my email</a></p><p>The link works for 24 hours. If you did not sign up, ignore this email.</p>`,
    });
  }

  private async sendReset(user: User) {
    if (!user.email) return;
    const link = `${this.appUrl}/reset-password?token=${await this.tokens.issue(user.id, 'reset_password')}`;
    await this.mail.send({
      to: user.email,
      subject: 'Reset your PLC playground password',
      text: `Hi ${user.username},\n\nSet a new password here:\n${link}\n\nThe link works for 1 hour. If you did not ask for this, ignore this email; your password stays the same.`,
      html: `<p>Hi ${user.username},</p><p><a href="${link}">Set a new password</a></p><p>The link works for 1 hour. If you did not ask for this, ignore this email; your password stays the same.</p>`,
    });
  }

  /** A mail failure must not reveal whether the account exists. */
  private async trySend(send: () => Promise<void>) {
    try {
      await send();
      return true;
    } catch (e) {
      this.log.error(`Could not send email: ${(e as Error).message}`);
      return false;
    }
  }

  private async session(user: User) {
    return {
      accessToken: await this.jwt.signAsync({
        sub: user.id,
        username: user.username,
        ver: user.tokenVersion,
      }),
      user: UsersService.toPublic(user),
    };
  }
}
