import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { MIGRATIONS } from '../database/migration-paths';
import type { Env } from './env.validation';

export interface SmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  auth: { user: string; pass: string } | null;
}

/** Typed, already-validated settings. Inject this instead of ConfigService. */
@Injectable()
export class EnvService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  get<K extends keyof Env>(key: K): Env[K] {
    return this.config.get(key, { infer: true });
  }

  get isProduction() {
    return this.get('NODE_ENV') === 'production';
  }

  get port() {
    return this.get('PORT');
  }

  get corsOrigins() {
    return this.get('CORS_ORIGIN');
  }

  get appUrl() {
    return this.get('APP_URL');
  }

  get database(): TypeOrmModuleOptions {
    const url = this.get('DATABASE_URL');
    return {
      type: 'postgres',
      ...(url
        ? { url }
        : {
            host: this.get('DB_HOST'),
            port: this.get('DB_PORT'),
            username: this.get('DB_USER'),
            password: this.get('DB_PASSWORD'),
            database: this.get('DB_NAME'),
          }),
      // Either the entities shape the schema (development) or the
      // migrations do, applied on start (production).
      synchronize: this.get('DB_SYNC'),
      migrations: MIGRATIONS,
      migrationsRun: !this.get('DB_SYNC'),
    };
  }

  /** Whether the account with this email may review suggestions (DEVELOPER_EMAILS). */
  isDeveloper(email: string | null) {
    return (
      !!email && this.get('DEVELOPER_EMAILS').includes(email.toLowerCase())
    );
  }

  get jwt() {
    return {
      secret: this.get('JWT_SECRET'),
      expiresIn: this.get('JWT_EXPIRES_IN'),
    };
  }

  get mailFrom() {
    return this.get('MAIL_FROM');
  }

  /** Null when SMTP_HOST is empty: emails are then logged, not sent. */
  get smtp(): SmtpSettings | null {
    const host = this.get('SMTP_HOST');
    if (!host) return null;
    const user = this.get('SMTP_USER');
    const pass = this.get('SMTP_PASSWORD');
    return {
      host,
      port: this.get('SMTP_PORT'),
      secure: this.get('SMTP_SECURE'),
      auth: user && pass ? { user, pass } : null,
    };
  }
}
