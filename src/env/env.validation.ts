/**
 * Parses and checks the environment (.env plus real environment variables)
 * once at startup. Every problem is collected and reported together, and
 * the app refuses to start while any remain. Messages name the variable but
 * never echo its value, so secrets do not end up in logs.
 */

export type NodeEnv = 'development' | 'production' | 'test';

export interface Env {
  NODE_ENV: NodeEnv;
  PORT: number;
  /** Allowed browser origins for CORS. */
  CORS_ORIGIN: string[];
  /** When set, used instead of the DB_* variables. */
  DATABASE_URL: string | null;
  DB_HOST: string;
  DB_PORT: number;
  DB_USER: string;
  DB_PASSWORD: string;
  DB_NAME: string;
  /** Let TypeORM create and alter tables from the entities. */
  DB_SYNC: boolean;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  /** Frontend address used in emailed links, without a trailing slash. */
  APP_URL: string;
  MAIL_FROM: string;
  /** Null: emails are written to the log instead of sent. */
  SMTP_HOST: string | null;
  SMTP_PORT: number;
  SMTP_SECURE: boolean;
  SMTP_USER: string | null;
  SMTP_PASSWORD: string | null;
  /** Lower-case addresses of the accounts that may review suggestions. */
  DEVELOPER_EMAILS: string[];
}

export const KNOWN_KEYS: readonly (keyof Env)[] = [
  'NODE_ENV',
  'PORT',
  'CORS_ORIGIN',
  'DATABASE_URL',
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME',
  'DB_SYNC',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'APP_URL',
  'MAIL_FROM',
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_SECURE',
  'SMTP_USER',
  'SMTP_PASSWORD',
  'DEVELOPER_EMAILS',
];

/** Common misspellings, so a wrong name is pointed out instead of silently ignored. */
const ALIASES: Record<string, keyof Env> = {
  SMTP_PASS: 'SMTP_PASSWORD',
  SMTP_PWD: 'SMTP_PASSWORD',
  SMTP_USERNAME: 'SMTP_USER',
  SMTP_FROM: 'MAIL_FROM',
  SMTP_SSL: 'SMTP_SECURE',
  SMTP_TLS: 'SMTP_SECURE',
  MAIL_HOST: 'SMTP_HOST',
  MAIL_PORT: 'SMTP_PORT',
  MAIL_USER: 'SMTP_USER',
  MAIL_PASSWORD: 'SMTP_PASSWORD',
  DB_USERNAME: 'DB_USER',
  DB_PASS: 'DB_PASSWORD',
  DB_DATABASE: 'DB_NAME',
  DB_SYNCHRONIZE: 'DB_SYNC',
  JWT_EXPIRES: 'JWT_EXPIRES_IN',
  JWT_EXPIRATION: 'JWT_EXPIRES_IN',
  FRONTEND_URL: 'APP_URL',
  CORS_ORIGINS: 'CORS_ORIGIN',
  DEVELOPER_EMAIL: 'DEVELOPER_EMAILS',
  ADMIN_EMAIL: 'DEVELOPER_EMAILS',
  ADMIN_EMAILS: 'DEVELOPER_EMAILS',
};

/** Prefixes this app owns; unknown variables with them are reported. */
const OWN_PREFIXES = /^(DB|SMTP|MAIL|JWT|APP|CORS|DEVELOPER)_/;

/** The placeholder from .env.example. */
export const PLACEHOLDER_JWT_SECRET = 'change-me-to-a-long-random-string';
const JWT_SECRET_MIN = 32;

export class EnvValidationError extends Error {
  constructor(readonly problems: string[]) {
    super(
      'Invalid environment configuration (.env or environment variables):\n' +
        problems.map((p) => '  - ' + p).join('\n'),
    );
    this.name = 'EnvValidationError';
  }
}

export interface EnvResult {
  env: Env;
  warnings: string[];
}

/** user@host; the host may be a bare name such as localhost. */
const EMAIL = /[^\s<>@]+@[^\s<>@]+/;

export function validateEnv(raw: Record<string, unknown>): EnvResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  /** Trimmed value, or null when missing or blank. */
  const str = (k: string): string | null => {
    const v = raw[k];
    if (
      typeof v !== 'string' &&
      typeof v !== 'number' &&
      typeof v !== 'boolean'
    )
      return null;
    const s = String(v).trim();
    return s === '' ? null : s;
  };
  const int = (k: string, def: number, min: number, max: number) => {
    const s = str(k);
    if (s === null) return def;
    const n = Number(s);
    if (!Number.isInteger(n) || n < min || n > max) {
      errors.push(`${k} must be a whole number from ${min} to ${max}.`);
      return def;
    }
    return n;
  };
  const bool = (k: string, def: boolean) => {
    const s = str(k)?.toLowerCase();
    if (s === undefined || s === null) return def;
    if (['true', '1', 'yes', 'on'].includes(s)) return true;
    if (['false', '0', 'no', 'off'].includes(s)) return false;
    errors.push(`${k} must be true or false.`);
    return def;
  };
  const httpUrl = (k: string, v: string) => {
    try {
      const u = new URL(v);
      if (u.protocol === 'http:' || u.protocol === 'https:') return true;
    } catch {
      /* reported below */
    }
    errors.push(
      `${k} must be an http:// or https:// address${k === 'CORS_ORIGIN' ? ' (comma-separated for several)' : ''}.`,
    );
    return false;
  };

  // ---------- general ----------
  const nodeEnvRaw = str('NODE_ENV') ?? 'development';
  const NODE_ENV: NodeEnv = (
    ['development', 'production', 'test'] as const
  ).includes(nodeEnvRaw as NodeEnv)
    ? (nodeEnvRaw as NodeEnv)
    : (errors.push('NODE_ENV must be development, production or test.'),
      'development');
  const prod = NODE_ENV === 'production';
  /** A value that has a development default but must be set explicitly in production. */
  const required = (k: string, devDefault: string) => {
    const v = str(k);
    if (v !== null) return v;
    if (prod) errors.push(`${k} is required in production.`);
    return devDefault;
  };

  const PORT = int('PORT', 3000, 1, 65535);
  const CORS_ORIGIN = (str('CORS_ORIGIN') ?? 'http://localhost:4200')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);
  CORS_ORIGIN.forEach((o) => httpUrl('CORS_ORIGIN', o));

  // ---------- database ----------
  const DATABASE_URL = str('DATABASE_URL');
  if (DATABASE_URL !== null && !/^postgres(ql)?:\/\//.test(DATABASE_URL))
    errors.push('DATABASE_URL must start with postgres:// or postgresql://.');
  if (
    DATABASE_URL !== null &&
    ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'].some(
      (k) => str(k) !== null,
    )
  )
    warnings.push(
      'DATABASE_URL is set, so DB_HOST, DB_USER, DB_PASSWORD and DB_NAME are ignored.',
    );
  const viaUrl = DATABASE_URL !== null;
  const DB_HOST = viaUrl
    ? (str('DB_HOST') ?? 'localhost')
    : required('DB_HOST', 'localhost');
  const DB_PORT = int('DB_PORT', 5432, 1, 65535);
  const DB_USER = viaUrl ? (str('DB_USER') ?? '') : required('DB_USER', 'plc');
  const DB_PASSWORD = viaUrl
    ? (str('DB_PASSWORD') ?? '')
    : required('DB_PASSWORD', 'plc');
  const DB_NAME = viaUrl
    ? (str('DB_NAME') ?? '')
    : required('DB_NAME', 'plc_playground');
  const DB_SYNC = bool('DB_SYNC', !prod);
  if (prod && DB_SYNC)
    warnings.push(
      'DB_SYNC is on in production: TypeORM may alter or drop columns when entities change, and migrations are not run. Turn it off.',
    );

  // ---------- auth ----------
  const JWT_SECRET = str('JWT_SECRET') ?? '';
  if (!JWT_SECRET)
    errors.push(
      `JWT_SECRET is required: a random string of at least ${JWT_SECRET_MIN} characters.`,
    );
  else if (JWT_SECRET === PLACEHOLDER_JWT_SECRET) {
    const msg =
      "JWT_SECRET is still the example placeholder. Generate one, e.g. node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\".";
    if (prod) errors.push(msg);
    else warnings.push(msg);
  } else if (JWT_SECRET.length < JWT_SECRET_MIN)
    errors.push(
      `JWT_SECRET must be at least ${JWT_SECRET_MIN} characters long.`,
    );
  const JWT_EXPIRES_IN = str('JWT_EXPIRES_IN') ?? '7d';
  if (!/^\d+(ms|s|m|h|d|w|y)?$/.test(JWT_EXPIRES_IN))
    errors.push(
      'JWT_EXPIRES_IN must be a number of seconds or a duration like 30m, 12h or 7d.',
    );

  // ---------- links and email ----------
  const APP_URL = (str('APP_URL') ?? 'http://localhost:4200').replace(
    /\/$/,
    '',
  );
  httpUrl('APP_URL', APP_URL);
  if (prod && str('APP_URL') === null)
    errors.push(
      'APP_URL is required in production: emailed links point to it.',
    );

  const SMTP_HOST = str('SMTP_HOST');
  const SMTP_PORT = int('SMTP_PORT', 587, 1, 65535);
  const secureRaw = str('SMTP_SECURE');
  // Port 465 is TLS from the first byte; 587 and 25 start plain and upgrade with STARTTLS.
  const SMTP_SECURE =
    secureRaw === null ? SMTP_PORT === 465 : bool('SMTP_SECURE', false);
  const SMTP_USER = str('SMTP_USER');
  const SMTP_PASSWORD = str('SMTP_PASSWORD');
  const mailFrom = str('MAIL_FROM');
  const MAIL_FROM = mailFrom ?? 'PLC playground <no-reply@localhost>';

  if (SMTP_HOST !== null) {
    if (SMTP_PORT === 465 && !SMTP_SECURE)
      errors.push(
        'SMTP_PORT is 465, which needs SMTP_SECURE=true (TLS from the start). Leave SMTP_SECURE empty to choose it from the port.',
      );
    if ((SMTP_PORT === 587 || SMTP_PORT === 25) && SMTP_SECURE)
      errors.push(
        `SMTP_PORT is ${SMTP_PORT}, which needs SMTP_SECURE=false (it upgrades with STARTTLS). Leave SMTP_SECURE empty to choose it from the port.`,
      );
    if ((SMTP_USER === null) !== (SMTP_PASSWORD === null))
      errors.push(
        `Set both SMTP_USER and SMTP_PASSWORD, or neither. ${SMTP_USER === null ? 'SMTP_USER' : 'SMTP_PASSWORD'} is missing.`,
      );
    if (mailFrom === null)
      errors.push(
        'MAIL_FROM is required when SMTP_HOST is set, e.g. MAIL_FROM=PLC playground <you@example.com>.',
      );
    const raw_pw = raw['SMTP_PASSWORD'];
    if (typeof raw_pw === 'string' && raw_pw !== raw_pw.trim())
      warnings.push(
        'SMTP_PASSWORD has spaces at the start or end; they were removed.',
      );
    const fromAddr = EMAIL.exec(MAIL_FROM)?.[0].toLowerCase();
    if (
      SMTP_USER &&
      EMAIL.test(SMTP_USER) &&
      fromAddr &&
      fromAddr.split('@')[1] !== SMTP_USER.toLowerCase().split('@')[1]
    )
      warnings.push(
        'MAIL_FROM is on a different domain than SMTP_USER; many providers (Gmail included) reject or rewrite that sender.',
      );
  } else {
    if (prod)
      errors.push(
        'SMTP_HOST is required in production: without email nobody can verify an account or reset a password.',
      );
    const ignored = [
      'SMTP_USER',
      'SMTP_PASSWORD',
      'SMTP_PORT',
      'SMTP_SECURE',
    ].filter((k) => str(k) !== null);
    if (ignored.length)
      warnings.push(
        `SMTP_HOST is empty, so ${ignored.join(', ')} ${ignored.length > 1 ? 'are' : 'is'} ignored and emails go to the log.`,
      );
  }
  if (!EMAIL.test(MAIL_FROM))
    errors.push(
      'MAIL_FROM must contain an email address, e.g. PLC playground <you@example.com>.',
    );

  // ---------- developers ----------
  const DEVELOPER_EMAILS = (str('DEVELOPER_EMAILS') ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (DEVELOPER_EMAILS.some((e) => !/^[^\s<>@]+@[^\s<>@]+$/.test(e)))
    errors.push(
      'DEVELOPER_EMAILS must be email addresses, comma-separated for several.',
    );

  // ---------- misspelled or unknown names ----------
  for (const k of Object.keys(raw)) {
    if ((KNOWN_KEYS as readonly string[]).includes(k)) continue;
    const alias = ALIASES[k];
    if (alias) warnings.push(`${k} is not used; did you mean ${alias}?`);
    else if (OWN_PREFIXES.test(k))
      warnings.push(`${k} is not a setting this app reads.`);
  }

  if (errors.length) throw new EnvValidationError(errors);
  return {
    env: {
      NODE_ENV,
      PORT,
      CORS_ORIGIN,
      DATABASE_URL,
      DB_HOST,
      DB_PORT,
      DB_USER,
      DB_PASSWORD,
      DB_NAME,
      DB_SYNC,
      JWT_SECRET,
      JWT_EXPIRES_IN,
      APP_URL,
      MAIL_FROM,
      SMTP_HOST,
      SMTP_PORT,
      SMTP_SECURE,
      SMTP_USER,
      SMTP_PASSWORD,
      DEVELOPER_EMAILS,
    },
    warnings,
  };
}
