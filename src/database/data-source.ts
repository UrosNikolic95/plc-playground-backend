import { parse } from 'dotenv';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { DataSource } from 'typeorm';
import { validateEnv } from '../env/env.validation';
import { MIGRATIONS } from './migration-paths';

/**
 * DataSource for the TypeORM CLI only (see the migration:* npm scripts); the
 * app builds its own in AppModule. Reads the same .env and settings as the
 * app, but never synchronizes: the CLI is for migrations.
 */
const fromFile = existsSync('.env') ? parse(readFileSync('.env')) : {};
const { env } = validateEnv({ ...fromFile, ...process.env });

const connection = env.DATABASE_URL
  ? { url: env.DATABASE_URL }
  : {
      host: env.DB_HOST,
      port: env.DB_PORT,
      username: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
    };

export default new DataSource({
  type: 'postgres',
  ...connection,
  entities: [join(__dirname, '..', '**', `*.entity${extname(__filename)}`)],
  migrations: MIGRATIONS,
  synchronize: false,
});
