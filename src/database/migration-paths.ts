import { extname, join } from 'node:path';

/**
 * Where the migration files are, for the app and the TypeORM CLI alike:
 * src/database/migrations/*.ts under ts-node, dist/database/migrations/*.js
 * once built (matching only this file's own extension skips the .d.ts files).
 */
export const MIGRATIONS = [
  join(__dirname, 'migrations', `*${extname(__filename)}`),
];
