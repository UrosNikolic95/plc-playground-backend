# PLC playground: backend

NestJS + TypeORM + PostgreSQL API for the PLC cabinet builder game.

## Run

```bash
cp .env.example .env        # then set JWT_SECRET and the DB_* values
docker compose up -d        # optional: a PostgreSQL 17 on :5432 (plc/plc, db plc_playground)
npm install
npm run start:dev           # http://localhost:3000/api
```

The database must use **UTF-8** encoding (part descriptions contain characters such as `−` and `–`).
On Windows a database created with the default locale may be `WIN1252`; create it with
`CREATE DATABASE plc_playground ENCODING 'UTF8' TEMPLATE template0;`.

`DB_SYNC=true` lets TypeORM create and update the tables from the entities. Turn it off in production
and manage the schema with migrations.

On start the `parts` and `missions` tables are upserted from `src/catalog/catalog.seed.ts`.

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
| GET | `/catalog` | – | `{parts, missions}`: names, prices, help text, budgets, briefs |
| GET | `/saves` | JWT | Every mission's save, keyed by mission id |
| GET/PUT/DELETE | `/saves/:missionId` | JWT | One save: `{items, wires, prog, run}` (validated; unknown parts rejected) |
| GET | `/progress` | JWT | Best stars and cost per mission |
| POST | `/progress/:missionId/pass` | JWT | Records a passed inspection. Cost and stars are computed on the server from the stored save and catalog prices (3★ within budget, 2★ up to 20 % over, else 1★). |

## Accounts and email

- Passwords need at least 8 characters and are stored as bcrypt hashes.
- Login is refused until the email address is verified. Verification links last 24 hours, reset links 1 hour; each works once, and asking for a new one cancels the old one. Only a SHA-256 hash of each link token is stored (`user_tokens`).
- Forgot-password and resend-verification give the same answer whether or not the address has an account.
- Every JWT carries the user's `token_version`. Changing or resetting the password bumps it, which signs out every other session.
- Auth routes are rate limited per client: 30 requests a minute, and 5 per 15 minutes for routes that send email.
- Email goes over SMTP (`SMTP_*`, `MAIL_FROM`). Without `SMTP_HOST` it is printed to the server log, so links can be followed in development. `APP_URL` is the frontend address used in the links.
- Accounts created before emails were added have no address and cannot log in; delete them or set `email` and `email_verified` by hand.

## Tables

`users`, `user_tokens`, `parts`, `missions`, `saves` (jsonb layout per user and mission), `progress`.
