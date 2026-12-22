# Architecture

A single Next.js 14 application serves both the screens and the API.

```text
Team laptops    Admin / Judge    Projector
      \              |              /
       \      HTTP (screens poll)  /
        v            v            v
          Next.js app (one instance)
             |                  |
             v                  v
     In-memory event store   Postgres mirror (optional, Neon)
             |
             v
   data/cloud-crisis-state.json   snapshot
   data/cloud-crisis-wal.jsonl    append-only log
```

| Path | Contents |
|---|---|
| `app/` | Screens and API routes |
| `components/` | Shared interface parts |
| `lib/services/` | Event store and disk persistence |
| `lib/scoring/` | Scoring rules and incident generation |
| `lib/state-machine.ts` | Phases and default timings |
| `db/` | Postgres schema and mirroring |

## State

The live event is held in memory. Each change rewrites the snapshot file, which is reloaded when the server starts. The log records what happened and is not replayed.

If `DATABASE_URL` is set, the event and team records are copied to Postgres using the Neon serverless driver. Participants and submissions are not copied, and the app never restores from the database.

**Run exactly one instance.** Two instances would hold two different events.

## Access

| Who | How |
|---|---|
| Teams | A team code to join, then a session cookie |
| Admin | `ADMIN_SECRET` |
| Judge | `JUDGE_SECRET` |
| Projector | No sign-in, read-only |

## Limits

The planning documents target 100 teams. That has not been load tested.
