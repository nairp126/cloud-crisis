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

## How screens stay in step

Screens poll the server every 2 to 4 seconds. There is no WebSocket connection. `lib/realtime/event-bus.ts` passes events around inside the server only.

## Phase flow

```mermaid
stateDiagram-v2
  [*] --> Registration
  Registration --> Lobby
  Lobby --> Build
  Build --> BuildLocked
  BuildLocked --> Incident
  Incident --> Break
  Break --> Scoring
  Scoring --> Results
```

The admin can also pause and resume. A submission is accepted during its mission and during the locked phase that follows. Each team gets one submission per mission.

## Data model

The schema in `db/schema.ts` defines events, teams, participants, sessions, drafts, submissions, hints, incident payloads, judge bonuses, score overrides and audit events. Only events and teams are mirrored to Postgres today, so treat the rest as a design for a future database backend.

## Scoring and leaderboard

Mission 1 is scored from the services and connections on the canvas. Mission 2 evidence is generated from that design, then the chosen actions and written reasoning are scored. Judges may add up to 5 points to each of the top three teams. Tie-breaks are listed in [About](01-about-cloud-crisis.md).

## Design decisions

| Decision | Why it matters |
|---|---|
| Rules, not AI, do the scoring | The same answer always gets the same score, and organizers can explain it |
| State lives in memory and on disk | An event needs no database, but only one instance can run |
| Screens poll | Simple to deploy behind any proxy, at the cost of a few seconds' delay |
| Team codes instead of accounts | Fast to join in a room, but anyone with a code can join that team |
