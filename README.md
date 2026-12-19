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

## API (prefix `/api`)

| Method | Path | Auth | What |
|---|---|---|---|
| GET | `/health` | – | Liveness |
| POST | `/auth/register` | – | `{username, password}` → `{accessToken, user}` |
| POST | `/auth/login` | – | same |
| GET | `/users/me` | JWT | Current user and the mission they had open |
| PATCH | `/users/me` | JWT | `{currentMissionId}` |
| GET | `/catalog` | – | `{parts, missions}`: names, prices, help text, budgets, briefs |
| GET | `/saves` | JWT | Every mission's save, keyed by mission id |
| GET/PUT/DELETE | `/saves/:missionId` | JWT | One save: `{items, wires, prog, run}` (validated; unknown parts rejected) |
| GET | `/progress` | JWT | Best stars and cost per mission |
| POST | `/progress/:missionId/pass` | JWT | Records a passed inspection. Cost and stars are computed on the server from the stored save and catalog prices (3★ within budget, 2★ up to 20 % over, else 1★). |

## Tables

`users`, `parts`, `missions`, `saves` (jsonb layout per user and mission), `progress`.
