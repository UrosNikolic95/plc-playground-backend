import {
  EnvValidationError,
  PLACEHOLDER_JWT_SECRET,
  validateEnv,
} from './env.validation';

const SECRET = 'x'.repeat(40);
const base = { JWT_SECRET: SECRET };

/** Problems reported for a given environment, or [] if it is valid. */
const problems = (raw: Record<string, string>) => {
  try {
    validateEnv(raw);
    return [];
  } catch (e) {
    if (e instanceof EnvValidationError) return e.problems;
    throw e;
  }
};

describe('validateEnv', () => {
  it('fills development defaults', () => {
    const { env, warnings } = validateEnv(base);
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      CORS_ORIGIN: ['http://localhost:4200'],
      DB_HOST: 'localhost',
      DB_PORT: 5432,
      DB_SYNC: true,
      JWT_EXPIRES_IN: '7d',
      APP_URL: 'http://localhost:4200',
      SMTP_HOST: null,
    });
    expect(warnings).toEqual([]);
  });

  it('parses numbers, booleans and lists', () => {
    const { env } = validateEnv({
      ...base,
      PORT: '8080',
      DB_SYNC: 'no',
      CORS_ORIGIN: 'http://a.test, https://b.test/',
      APP_URL: 'https://play.test/',
    });
    expect(env.PORT).toBe(8080);
    expect(env.DB_SYNC).toBe(false);
    expect(env.CORS_ORIGIN).toEqual(['http://a.test', 'https://b.test']);
    expect(env.APP_URL).toBe('https://play.test');
  });

  describe('DEVELOPER_EMAILS', () => {
    it('is empty by default and lower-cases a comma-separated list', () => {
      expect(validateEnv(base).env.DEVELOPER_EMAILS).toEqual([]);
      expect(
        validateEnv({
          ...base,
          DEVELOPER_EMAILS: ' Dev@Example.com, b@x.test ',
        }).env.DEVELOPER_EMAILS,
      ).toEqual(['dev@example.com', 'b@x.test']);
    });

    it('rejects something that is not an address and points out ADMIN_EMAILS', () => {
      expect(problems({ ...base, DEVELOPER_EMAILS: 'me' })).toEqual([
        'DEVELOPER_EMAILS must be email addresses, comma-separated for several.',
      ]);
      expect(
        validateEnv({ ...base, ADMIN_EMAILS: 'a@b.c' }).warnings,
      ).toContain('ADMIN_EMAILS is not used; did you mean DEVELOPER_EMAILS?');
    });
  });

  it('collects every problem at once', () => {
    expect(
      problems({
        PORT: 'abc',
        DB_SYNC: 'maybe',
        APP_URL: 'nope',
        JWT_EXPIRES_IN: 'forever',
      }),
    ).toEqual([
      'PORT must be a whole number from 1 to 65535.',
      'DB_SYNC must be true or false.',
      'JWT_SECRET is required: a random string of at least 32 characters.',
      'JWT_EXPIRES_IN must be a number of seconds or a duration like 30m, 12h or 7d.',
      'APP_URL must be an http:// or https:// address.',
    ]);
  });

  it('rejects a short JWT secret and only warns about the placeholder outside production', () => {
    expect(problems({ JWT_SECRET: 'short' })).toEqual([
      'JWT_SECRET must be at least 32 characters long.',
    ]);
    const { warnings } = validateEnv({ JWT_SECRET: PLACEHOLDER_JWT_SECRET });
    expect(warnings[0]).toMatch(/placeholder/);
  });

  it('never puts secret values in messages', () => {
    const e = problems({
      JWT_SECRET: 'tiny-secret',
      SMTP_HOST: 'smtp.test',
      SMTP_PASSWORD: 'hunter2hunter2',
    });
    expect(e.join(' ')).not.toMatch(/tiny-secret|hunter2/);
  });

  describe('SMTP', () => {
    const smtp = {
      ...base,
      SMTP_HOST: 'smtp.gmail.com',
      SMTP_USER: 'me@gmail.com',
      SMTP_PASSWORD: 'abcd',
      MAIL_FROM: 'Me <me@gmail.com>',
    };

    it('turns TLS on for port 465 and off for 587 when SMTP_SECURE is empty', () => {
      expect(validateEnv({ ...smtp, SMTP_PORT: '465' }).env.SMTP_SECURE).toBe(
        true,
      );
      expect(validateEnv({ ...smtp, SMTP_PORT: '587' }).env.SMTP_SECURE).toBe(
        false,
      );
    });

    it('rejects a port and SMTP_SECURE that do not match', () => {
      expect(
        problems({ ...smtp, SMTP_PORT: '465', SMTP_SECURE: 'false' })[0],
      ).toMatch(/465, which needs SMTP_SECURE=true/);
      expect(
        problems({ ...smtp, SMTP_PORT: '587', SMTP_SECURE: 'true' })[0],
      ).toMatch(/587, which needs SMTP_SECURE=false/);
    });

    it('points out a misspelled password variable', () => {
      const raw = { ...smtp, SMTP_PASSWORD: '', SMTP_PASS: 'abcd' };
      expect(problems(raw)).toEqual([
        'Set both SMTP_USER and SMTP_PASSWORD, or neither. SMTP_PASSWORD is missing.',
      ]);
      const { warnings } = validateEnv({
        ...smtp,
        SMTP_PASS: 'abcd',
        SMTP_FROM: 'me@gmail.com',
      });
      expect(warnings).toEqual([
        'SMTP_PASS is not used; did you mean SMTP_PASSWORD?',
        'SMTP_FROM is not used; did you mean MAIL_FROM?',
      ]);
    });

    it('requires MAIL_FROM and warns when its domain differs from the login', () => {
      expect(problems({ ...smtp, MAIL_FROM: '' })[0]).toMatch(
        /MAIL_FROM is required/,
      );
      expect(
        validateEnv({ ...smtp, MAIL_FROM: 'x <no-reply@example.com>' })
          .warnings[0],
      ).toMatch(/different domain/);
    });

    it('trims a password with stray spaces and says so', () => {
      const { env, warnings } = validateEnv({
        ...smtp,
        SMTP_PASSWORD: 'abcd ',
      });
      expect(env.SMTP_PASSWORD).toBe('abcd');
      expect(warnings).toContain(
        'SMTP_PASSWORD has spaces at the start or end; they were removed.',
      );
    });
  });

  it('demands explicit settings in production', () => {
    const p = problems({
      NODE_ENV: 'production',
      JWT_SECRET: PLACEHOLDER_JWT_SECRET,
    });
    expect(p).toEqual([
      'DB_HOST is required in production.',
      'DB_USER is required in production.',
      'DB_PASSWORD is required in production.',
      'DB_NAME is required in production.',
      expect.stringMatching(/JWT_SECRET is still the example placeholder/),
      'APP_URL is required in production: emailed links point to it.',
      'SMTP_HOST is required in production: without email nobody can verify an account or reset a password.',
    ]);
  });

  it('uses DATABASE_URL instead of DB_* and turns DB_SYNC off by default in production', () => {
    const { env } = validateEnv({
      NODE_ENV: 'production',
      JWT_SECRET: SECRET,
      DATABASE_URL: 'postgres://u:p@db/plc',
      APP_URL: 'https://play.test',
      SMTP_HOST: 'smtp.test',
      MAIL_FROM: 'a@play.test',
    });
    expect(env.DATABASE_URL).toBe('postgres://u:p@db/plc');
    expect(env.DB_SYNC).toBe(false);
    expect(problems({ ...base, DATABASE_URL: 'mysql://x' })).toEqual([
      'DATABASE_URL must start with postgres:// or postgresql://.',
    ]);
  });
});
