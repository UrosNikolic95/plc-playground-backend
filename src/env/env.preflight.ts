import { Logger } from '@nestjs/common';
import { parse } from 'dotenv';
import { existsSync, readFileSync } from 'node:fs';
import { EnvValidationError, validateEnv } from './env.validation';

/**
 * Runs the same validation EnvModule will run, before Nest starts, so a bad
 * configuration ends the process with a plain list of problems instead of a
 * stack trace. Real environment variables win over .env, as in ConfigModule.
 */
export function preflightEnv(file = '.env') {
  const fromFile = existsSync(file) ? parse(readFileSync(file)) : {};
  try {
    validateEnv({ ...fromFile, ...process.env });
  } catch (e) {
    if (!(e instanceof EnvValidationError)) throw e;
    new Logger('Env').error(e.message);
    process.exit(1);
  }
}
