**AWS STUDENT BUILDER GROUP**

**Technical Design Specification**

Vercel-first, implementation-separated architecture

**CLOUD CRISIS \| BUILD. BREAK.**

04 / TDS • Version 1.0 • 18 Nov 2026

# 1. Technical Objective

Implement the PRD as a reliable realtime event application deployable on Vercel, while keeping persistence/realtime interfaces replaceable. The product must survive refreshes, reconnects and a projector failure; official state, timers and scores are server-authoritative.

# 2. Recommended Stack

| **Layer**           | **Recommendation**                                                                      | **Reason**                                                                                              |
|---------------------|-----------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------------|
| Frontend            | Next.js + TypeScript + React                                                            | Strong Vercel fit; shared routes/components; type safety.                                               |
| Styling             | Tailwind CSS or equivalent tokenized CSS system                                         | Fast iteration; enforce design tokens rather than ad-hoc styles.                                        |
| Architecture canvas | React Flow / equivalent graph library                                                   | Drag/connect nodes, edges, zoom, keyboard support; do not hand-roll graph interaction unless necessary. |
| Deployment          | Vercel                                                                                  | User preference; simple previews/deployments.                                                           |
| Realtime            | Adapter interface; Vercel WebSockets is viable; managed realtime provider is acceptable | Vercel WebSockets are GA as of Oct 2026, but product should not couple game logic to transport.         |
| Database            | Managed Postgres recommended (e.g. Neon/Supabase Postgres/Vercel-compatible Postgres)   | Relational integrity, audit history, exports, deterministic transactions.                               |
| ORM                 | Drizzle or Prisma                                                                       | Schema migrations and typed access.                                                                     |
| Auth                | Admin/judge auth only via trusted provider or secure credential system                  | Students do not create accounts.                                                                        |
| Observability       | Vercel logs/analytics + application event/error logging                                 | Live-event diagnosis and postmortem.                                                                    |
| Testing             | Unit + integration + Playwright E2E + load/simulation harness                           | Live-event reliability.                                                                                 |

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Realtime note<br />
</strong>Vercel WebSockets are currently generally available, but realtime should be abstracted behind an EventBus/RealtimeAdapter. The authoritative state is stored transactionally; WebSocket messages notify clients to refetch/refresh state rather than becoming the sole source of truth.</th>
</tr>
</thead>
<tbody>
</tbody>
</table>

# 3. High-level Architecture

Clients (Team / Admin / Judge / Display) → Next.js application/API → service layer → Postgres. A realtime adapter broadcasts event-state changes, timers, leaderboard snapshots and connection presence. The database remains the source of truth. Client-side local persistence is only a temporary resilience layer for unsent drafts.

# 4. Core Data Model

| **Entity**             | **Key fields**                                                                                                     |
|------------------------|--------------------------------------------------------------------------------------------------------------------|
| Event                  | id, name, slug, status, state, state_started_at, state_ends_at, paused_at, config_json, created_at                 |
| Team                   | id, event_id, name, code_hash/code, creation_method, status, contact_phone, created_at, roster_locked_at           |
| Participant            | id, team_id, name, sap_id, year, batch, phone(optional if team contact only), created_at                           |
| TeamSession            | id, team_id, session_token_hash, device_label, last_seen_at, is_authoritative, revoked_at                          |
| Mission                | id, event_id, key, title, config_version, scoring_version                                                          |
| M1Draft                | team_id, graph_json, revision, updated_at                                                                          |
| M1Submission           | team_id, graph_json, submitted_at, base_score, hint_penalty, final_score, traits_json, scoring_breakdown_json      |
| HintUsage              | id, team_id, mission_key, hint_key, penalty, used_at                                                               |
| M2Payload              | team_id, incident_version, evidence_json, generated_from_traits_hash, created_at                                   |
| M2Submission           | team_id, actions_json, token_spend, reasoning, submitted_at, base_score, hint_penalty, final_score, breakdown_json |
| JudgeBonus             | team_id, judge_user_id, bonus_0_5, rubric_json, created_at                                                         |
| ScoreOverride          | team_id, admin_user_id, delta_or_value, reason, created_at                                                         |
| AuditEvent             | id, event_id, actor_type/id, action, entity_type/id, payload_json, created_at                                      |
| CloudCupAward (future) | id, source_event_id, team/house target, points, reason, immutable award event                                      |

# 5. Team Session Model

- Team code locates/joins a team; after successful join, issue an opaque signed/random team session token stored securely.

- Team code itself must not authorize admin actions.

- Intended mode is one authoritative device per team.

- If a second device joins, default to read-only or require facilitator takeover; exact policy configurable.

- Session heartbeat updates presence. A stale session can be replaced without losing team data.

# 6. Server-authoritative Timing

- Store state_started_at and state_ends_at in the event record.

- Clients calculate display countdown from server timestamps plus periodically measured offset; they do not decide expiration.

- Submission endpoint checks current server time/state transactionally.

- Pause stores remaining duration or adjusts end timestamp atomically.

- Extend-time action is audited and broadcast.

# 7. API / Service Boundaries

| **Area**         | **Representative operations**                                                                                                                  |
|------------------|------------------------------------------------------------------------------------------------------------------------------------------------|
| Public/team      | createTeam, joinTeam, getTeamState, saveM1Draft, requestHint, submitM1, getIncident, submitM2, getOwnResult                                    |
| Admin            | listTeams, createTeam, repairSession, setEventState, pause/resume/extend, lockMission, overrideScore, disqualify, exportCSV, runSimulation     |
| Judge            | getFinalists, getFinalistPacket, setJudgeBonus                                                                                                 |
| Display          | getDisplaySnapshot / subscribeDisplay                                                                                                          |
| Internal scoring | scoreM1(graph, rulesVersion), deriveTraits(graph), buildM2Payload(traits, incidentVersion), scoreM2(payload, actions, reasoning, rulesVersion) |

# 8. Scoring Engine Architecture

- Pure deterministic functions with versioned configuration.

- Inputs and outputs serializable and testable.

- No score logic in React components.

- Every score returns a human-readable internal breakdown for admin audit.

- Persist scoring_version with each submission so future rule changes do not rewrite historical results.

- Trait derivation is separate from points so Mission 2 can depend on architecture without leaking score implementation.

- Reasoning rubric must be deterministic (structured selections/keyword concepts or judge-only bonus); do not call an LLM.

# 9. Realtime Events

| **Event message**        | **Consumers**               |
|--------------------------|-----------------------------|
| event.state.changed      | Team, Admin, Display, Judge |
| event.timer.changed      | Team, Display, Admin        |
| team.presence.changed    | Admin                       |
| mission.submission.count | Admin, optional Display     |
| leaderboard.updated      | Display, Admin              |
| incident.ready           | Team                        |
| finalists.updated        | Judge, Display/Admin        |
| results.revealed         | All relevant clients        |

Realtime messages are notifications, not authoritative data. On receipt, clients should reconcile against API/database state.

# 10. Offline / Uncertain Wi-Fi Strategy

- Cache static app shell/assets aggressively.

- Persist M1 draft locally (IndexedDB/local storage) in addition to server autosave; include revision IDs.

- Queue non-score-affecting draft saves while offline.

- Final submissions require server acknowledgement; never claim “submitted” based only on local state.

- On reconnect, reconcile revisions and authoritative mission state.

- If the mission expired while offline, escalate to facilitator/admin rather than auto-accept late data.

- Provide printable canonical mission/fallback sheets generated from the same challenge configuration where feasible.

# 11. Security

- Role-based authorization enforced server-side for admin/judge/display configuration.

- Use secure, HttpOnly cookies/session tokens for privileged users where applicable.

- Hash or otherwise protect team session tokens; do not log raw secrets.

- Validate and normalize SAP IDs, phone numbers, team names and reasoning text; prevent script injection.

- Rate limit team creation/join and hint/submission endpoints.

- CSRF protections appropriate to chosen auth/session approach.

- PII never appears in display/leaderboard payloads.

- Audit privileged changes and exports.

- Backups/export before any cleanup; define retention after faculty/event requirements are known.

# 12. Simulation & Load Testing

- Admin simulation can generate 100 synthetic teams with 1-5 fake participants each.

- Simulation can create representative M1 graphs across strong/weak architectures.

- Auto-run hint patterns, submissions, reconnects and M2 responses.

- Measure API error rate, p95 response latency, realtime propagation, duplicate submission prevention and leaderboard consistency.

- Run at least one rehearsal from the actual venue/network if possible.

- Simulation data is clearly tagged and purgeable.

# 13. Deployment Environments

| **Environment**     | **Purpose**                                                         |
|---------------------|---------------------------------------------------------------------|
| Local               | Developer work; seeded event and scoring tests.                     |
| Preview             | Every PR/branch; safe stakeholder review.                           |
| Staging / Rehearsal | Production-like database/config; core-team dry runs and load tests. |
| Production          | Launch Day only; protected admin accounts; backups/export enabled.  |

# 14. Observability & Runbook Signals

- Connected team count vs registered teams.

- Submission count per mission.

- API errors and database errors.

- Realtime connection/broadcast health.

- Autosave failures/retries.

- Duplicate/rejected submissions.

- Admin state changes.

- Scoring exceptions (must fail closed and flag for admin, never silently award arbitrary points).

# 15. Vercel-specific Notes

Vercel is the preferred deployment target. As of October 2026, Vercel Functions support WebSockets generally, making direct realtime connections viable. Keep WebSocket handlers lightweight and persist authoritative state outside the connection. Avoid long-running per-team function loops; timers should be timestamp/state based rather than a server process sleeping for 13 minutes.

# 16. Build Phases

1.  Foundation: schema, event state machine, team create/join, admin auth, lobby.

2.  Mission 1: graph builder, autosave, deterministic scoring, hints, lock.

3.  Mission 2: adaptive payload, token actions, reasoning rubric, scoring.

4.  Realtime/display: projector states, leaderboard, presence, state sync.

5.  Finals: judge workflow, bonus, winner reveal.

6.  Resilience: reconnect, pause/recovery, degraded mode, CSV export.

7.  Simulation/load: 100-team harness, venue rehearsal, bug fixing.

8.  Branding/assets: integrate supplied assets only after flows are stable.

# 17. Definition of Technical Done

- Database migrations reproducible from empty environment.

- All scoring rules have unit tests including edge cases and hint deductions.

- E2E test covers create team → M1 → incident → M2 → finalist → result.

- 100-team simulation passes agreed error/consistency thresholds.

- Refresh/reconnect tests pass during every state.

- Role tests prove team/display cannot access PII/admin actions.

- CSV totals match persisted score components.

- Production runbook documents pause, extend, team takeover, score correction, display reconnect and paper fallback.
