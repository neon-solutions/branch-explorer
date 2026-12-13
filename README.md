# Neon Branch Explorer

[Open Branch Explorer](https://branch-explorer.vercel.app/), fork a branch,
then add a widget and a file. Switch back to the parent to compare its Postgres
rows and stored objects with the fork.

It's split into two pieces:

- **API** — a [Hono](https://hono.dev) JSON API running on **Neon Functions**. It
  holds the Neon API key, manages branches, queries each branch's tables (Neon
  serverless driver), and reads/writes objects through the console storage
  endpoints. Also generates images via the **Neon AI Gateway**.
- **Web** (`web/`) — a **Vite + React + TanStack Router** SPA hosted on **Vercel**.
  It queries the Neon Function API (CORS) and renders the whole UI. No secrets in
  the browser — the API key stays in the function.

```
Browser ──► Vercel (TanStack Router SPA)
                 │  fetch + <img>  (CORS)
                 ▼
            Neon Function (Hono JSON API)
                 ├─ Neon API                  branches: list / fork / kill, connection URIs
                 ├─ console storage endpoints  buckets / objects / presign / download proxy
                 ├─ @neondatabase/serverless   per-branch table rows
                 └─ Neon AI Gateway            image generation
```

## Features

- **Branch tree visualizer** — fork, swap, and kill branches.
- **Always-expanded tables** — every public table shows columns + up to 100 rows;
  delete rows (by primary key) or drop whole tables.
- **Object storage with previews** — image thumbnails + type tiles; add a random
  file, generate an AI image, or delete objects (served via an auth'd proxy).
- **Limits** (be kind!) — 100 objects/bucket, 100 rows/table, 100 branches.
- Global loading indicator, per-action spinners, and an error toast.

## Repo layout

```
branch-explorer/
├── neon.ts                 # Neon policy: the API function + AI Gateway + injected env
├── src/
│   ├── index.ts            # Hono JSON API (/api/*) + object proxy
│   └── lib/                # env, neon-client, inspect, ops, sql, json, util
└── web/                    # Vercel SPA
    ├── src/
    │   ├── api.ts          # typed fetch client (VITE_API_BASE)
    │   ├── router.tsx      # TanStack Router
    │   ├── tree.ts         # build the branch forest
    │   └── components/     # App, BranchTree, Panel, TableGrid, ObjectRow
    └── vercel.json
```

## Deploy the API

Use a dedicated demo project in `aws-us-east-2`. Anyone with the Function URL
can edit rows, drop tables, delete files, create forks and generate images at
your expense. Use synthetic data and an API key scoped to this project.

```bash
npm ci
neon link --project-id <project-id> --branch main --no-env-pull
neon branches list
neon psql main -- -v ON_ERROR_STOP=1 -f seed.sql
```

Set `NEON_API_KEY`, `TARGET_PROJECT_ID` and `TRUNK_BRANCH_ID` (the ID of
`main`) in `.env.prod`. For staging, also set `NEON_API_BASE` to the staging
API URL. Deploy with the Neon CLI (9.2 or later):

```bash
neon deploy --env .env.prod --no-env-pull
neon buckets object put assets/seed.sql --branch main --file seed.sql --content-type text/plain
```

Rerun the SQL to recreate missing tables or refill empty ones. To free branch
slots, use **Kill** on your own finished forks, starting with their children.

To test against a seeded deployment, run the following with Node 22 or later.
The test creates a temporary fork, generates one image, checks file and row
changes, drops `notes` on the fork and deletes the fork.

```bash
VITE_API_BASE=https://<function-host> TARGET_PROJECT_ID=<project-id> node --test test/fork.mjs
```

## Run the Web SPA

```bash
cd web
npm install
# point at your deployed API:
echo "VITE_API_BASE=https://<your-function-url>" > .env
npm run dev
```

## Deploy the Web SPA (Vercel)

```bash
cd web
vercel link --project branch-explorer --scope <your-team>
vercel env add VITE_API_BASE production   # the deployed Neon Function URL
vercel deploy --prod
```
