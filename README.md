# PLC playground: backend

NestJS + TypeORM + PostgreSQL API for the PLC cabinet builder game.

## Run

```bash
cp .env.example .env        # then set JWT_SECRET and the DB_* values
docker compose up -d db     # optional: a PostgreSQL 17 on :5432 (plc/plc, db plc_playground)
npm install
npm run start:dev           # http://localhost:3000/api
```

The database must use **UTF-8** encoding (part descriptions contain characters such as `−` and `–`).
On Windows a database created with the default locale may be `WIN1252`; create it with
`CREATE DATABASE plc_playground ENCODING 'UTF8' TEMPLATE template0;`.

On start the `parts` and `missions` tables are upserted from `src/catalog/catalog.seed.ts`.

## Database schema and migrations

- `DB_SYNC=true` (development default): TypeORM creates and changes the tables straight from the entities.
  Migrations are not run.
- `DB_SYNC=false` (production default): the schema comes only from the migrations in
  `src/database/migrations`. Pending ones run automatically when the app starts, each in a transaction.

After changing an entity, generate a migration against a database that is up to date with the
existing migrations (one with `DB_SYNC=false`, not a synced development database), review it and commit it:

```bash
npm run migration:generate -- src/database/migrations/AddSomething
npm run migration:show                    # [X] applied, [ ] pending
npm run migration:run                     # apply now instead of on the next start
npm run migration:revert                  # undo the last one
npm run migration:create -- src/database/migrations/Manual   # empty one for hand-written SQL / data
```

These scripts build first and use `src/database/data-source.ts`, which reads the same `.env`. Inside the
Docker image: `docker compose exec app npx typeorm -d dist/database/data-source.js migration:show`.

A database created with `DB_SYNC=true` has the tables but no record of the migrations, so it cannot simply
switch to `DB_SYNC=false`: start from an empty database instead.

## Docker

`docker compose up -d --build` runs two containers:

- `db`: PostgreSQL 17, data in the `pgdata` volume, reachable from the host on `127.0.0.1:$DB_PORT` (default 5432).
- `app`: the API, built by `Dockerfile`, under `/api` on `127.0.0.1:$PORT` (`PORT` from `.env`, default 3000).

The frontend is not part of the image. On a server, build it in the frontend repository (`npm ci && npm run build`)
and let the web server serve `dist/plc-playground/browser` (with `index.html` as the fallback for client-side
routes) and forward `/api` to `127.0.0.1:$PORT`. The app reads its settings from `.env`. Compose points it at the `db` container,
so `DB_HOST` and `DATABASE_URL` in `.env` are ignored, and the database container is created with
`DB_USER`, `DB_PASSWORD` and `DB_NAME`. Postgres applies those only when the volume is new. To change the
password later, change it in Postgres too.

For a server, set `NODE_ENV=production`, `APP_URL` and `CORS_ORIGIN` to the public address, SMTP and a
real `JWT_SECRET`, leave `DB_SYNC` off (migrations then run on start), and put a web server with HTTPS
in front (e.g. nginx: the frontend build as static files, `/api` → `127.0.0.1:$PORT`).

## Configuration

All settings come from `.env` (see `.env.example`) or real environment variables, which win. They are checked once at startup by `src/env/env.validation.ts`:

- Every problem is listed together and the server does not start until they are fixed, e.g. a port that is not a number, a `JWT_SECRET` under 32 characters, `SMTP_PORT=465` with `SMTP_SECURE=false`, or `SMTP_USER` without `SMTP_PASSWORD`.
- Questionable settings start anyway with a warning: the example `JWT_SECRET`, a misspelled name such as `SMTP_PASS` (did you mean `SMTP_PASSWORD`?), a sender on another domain than the SMTP login.
- With `NODE_ENV=production` the database settings, `APP_URL`, `SMTP_HOST` and a real `JWT_SECRET` are required, and `DB_SYNC` defaults to off.
- Messages name the variable but never print its value.

Code reads settings through the typed `EnvService` (`env.database`, `env.jwt`, `env.smtp`, …), never `process.env` directly.

## API (prefix `/api`)

| Method | Path | Auth | What |
|---|---|---|---|
| GET | `/health` | – | Liveness |
| POST | `/auth/register` | – | `{username, email, password}`: creates an unverified account and emails a verification link |
| POST | `/auth/verify-email` | – | `{token}` from the link: verifies the address and returns `{accessToken, user}` |
| POST | `/auth/resend-verification` | – | `{email}`: sends a new verification link |
| POST | `/auth/login` | – | `{login, password}` (username or email) → `{accessToken, user}`; 403 `EMAIL_NOT_VERIFIED` until verified |
| POST | `/auth/forgot-password` | – | `{email}`: emails a password-reset link |
| POST | `/auth/reset-password` | – | `{token, password}`: sets the new password, signs out other sessions, returns a session |
| POST | `/auth/change-password` | JWT | `{currentPassword, newPassword}`: signs out other sessions, returns a new session |
| GET | `/users/me` | JWT | Current user and the mission they had open |
| PATCH | `/users/me` | JWT | `{currentMissionId}` |
| GET | `/catalog` | – | `{parts, missions}`: names, help text, briefs |
| GET | `/saves` | JWT | Every mission's save, keyed by mission id |
| GET/PUT/DELETE | `/saves/:missionId` | JWT | One save: `{items, wires, prog, run}` (validated; unknown parts rejected) |
| GET | `/progress` | JWT | Best stars per mission |
| POST | `/progress/:missionId/pass` | JWT | `{stars}` (1–3): records a passed inspection of the saved build. The game grades the workmanship with its connection check (3★ nothing to improve, 2★ only warnings, 1★ errors or parts left unwired); only an improvement is kept. |
| POST | `/suggestions` | JWT | `{text}` (5–2000 characters): a suggestion for the developer. 10 an hour per client. |
| GET | `/suggestions/mine` | JWT | The player's own suggestions (newest 50) with their status |
| GET | `/suggestions` | developer | Every suggestion, newest first, with the sender's username |
| PATCH | `/suggestions/:id` | developer | `{status}`: `new`, `planned`, `done` or `declined` |
| DELETE | `/suggestions/:id` | developer | Deletes a suggestion |
| GET | `/skills/me` | JWT | `{isPublic, page}`: the player's own skills page, public or not |
| PUT | `/skills/me` | JWT | `{firstName, lastName, isPublic, workspaceIds}`: up to 6 of their own non-empty workspaces, in display order |
| GET | `/skills/:username` | – | A public skills page: name, solved missions, number of workspaces passing every check, and the chosen workspaces with their builds. 404 while it is private. |
| GET | `/debug-missions` | – | Debugging missions made by players: title, brief, author, number of faults and of players who solved it |
| GET | `/debug-missions/:id` | – | One mission with `source` (the working machine) and `data` (the faulty one) |
| GET | `/debug-missions/sources` | JWT | Every player's workspaces that pass every check, own ones first; `/sources/:id` returns one with its build and `version` |
| POST | `/debug-missions` | JWT | `{workspaceId, version, title, brief, data}`: publishes a copy of that workspace with faults. Only broken parts and the wiring are taken from `data`. 409 if the workspace changed since. |
| DELETE | `/debug-missions/:id` | JWT | Its author or the developer |
| GET | `/debug-missions/solved` | JWT | Ids of the missions the player solved |
| GET/PUT/DELETE | `/debug-missions/:id/attempt` | JWT | The player's repair so far |
| POST | `/debug-missions/:id/solve` | JWT | Records the saved repair as solved (checked in the browser; not for the author) |

"developer" means a JWT for an account whose email is in `DEVELOPER_EMAILS` (comma-separated, in `.env`);
`/users/me` and the login session report it as `isDeveloper`. Without the setting nobody can review suggestions.

## Accounts and email

- Passwords need at least 8 characters and are stored as bcrypt hashes.
- Login is refused until the email address is verified. Verification links last 24 hours, reset links 1 hour; each works once, and asking for a new one cancels the old one. Only a SHA-256 hash of each link token is stored (`user_tokens`).
- Forgot-password and resend-verification give the same answer whether or not the address has an account.
- Every JWT carries the user's `token_version`. Changing or resetting the password bumps it, which signs out every other session.
- Auth routes are rate limited per client: 30 requests a minute, and 5 per 15 minutes for routes that send email.
- Email goes over SMTP (`SMTP_*`, `MAIL_FROM`). Without `SMTP_HOST` it is printed to the server log, so links can be followed in development. `APP_URL` is the frontend address used in the links.
- Accounts created before emails were added have no address and cannot log in; delete them or set `email` and `email_verified` by hand.

## Tables

`users`, `user_tokens`, `parts`, `missions`, `saves` (jsonb layout per user and mission), `progress`, `workspaces`, `suggestions`, `skill_profiles`, `debug_missions`, `debug_attempts`.
