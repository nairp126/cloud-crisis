# Local setup

Needs Node.js 20 or newer and npm.

```bash
git clone https://github.com/nairp126/cloud-crisis.git
cd cloud-crisis
cp .env.example .env.local
npm ci        # installs, then builds
npm run dev   # http://localhost:3000
```

## Configuration

| Variable | Required | Purpose |
|---|---|---|
| `ADMIN_SECRET` | In production | Admin password, and signs admin sessions |
| `JUDGE_SECRET` | In production | Judge password, and signs judge sessions |
| `DATABASE_URL` | No | Neon Postgres mirror. Leave unset to skip |
| `DATA_DIR` | No | Where state is saved. Defaults to `./data` |
| `PORT` | No | Used by `node server.js`. Defaults to 3000 |

In development, unset secrets fall back to `cloud-crisis-admin-secret-2026` and `cloud-crisis-judge-secret-2026`. In production there is no fallback.

If you use `.env.example` unchanged, remove the placeholder `DATABASE_URL` or leave it as is: the placeholder is ignored.

To create the database tables, run `npm run db:push` with `DATABASE_URL` set.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the build on port 3000 |
| `npm test` | Unit tests |

## Trying it alone

1. Open `/admin` and sign in.
2. Press **+ 100-Team Simulation** to add made-up teams. Pressed during registration, it creates teams without scores, because submissions are only accepted during their mission.
3. In a second browser profile, create a team, then move through the phases in the admin console and play it.
4. Open `/display` to see the leaderboard.
5. Press **Reset Event** and clear teams before real use.
