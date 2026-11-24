**AWS STUDENT BUILDER GROUP**

**Product Requirements Document**

Launch Day V1 - Cloud Crisis Challenge Platform

**CLOUD CRISIS \| BUILD. BREAK.**

01 / PRD • Version 1.0 • 18 Nov 2026

# 1. Product Summary

Cloud Crisis is a browser-based, team competition platform for the one-hour AWS Student Builder Group Launch Day. Teams use one laptop per team to create or join a team, complete two timed missions, receive adaptive incident information based on their Mission 1 architecture, request penalized hints, submit decisions, and compete on a live leaderboard. The same platform provides protected admin/judge controls and a projector-safe display mode.

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Product boundary<br />
</strong>Cloud Crisis is a locally developed campus activity and website. It must not present itself as an official AWS GameDay, AWS Jam, AWS product, certification, assessment, or Well-Architected Review.</th>
</tr>
</thead>
<tbody>
</tbody>
</table>

# 2. Goals

- Make a beginner-friendly AWS architecture activity feel like a live game rather than a quiz.

- Support 100 concurrent teams and up to 500 participants, with one active laptop per team.

- Allow on-the-spot team creation while also supporting pre-created teams/codes.

- Make Mission 1 choices materially affect Mission 2.

- Keep scoring deterministic, auditable, fast, and fair.

- Provide a polished projector experience synchronized with the game.

- Retain event results and structured data for reporting and future Cloud Cup integration.

- Be reusable as the foundation of an AWS SBG Challenge Platform.

# 3. Non-goals / V1 Out of Scope

- Student user accounts, passwords, AWS account login, or Builder ID authentication inside the game.

- Full Cloud Cup season management; only store fields/hooks needed to add it later.

- AI/LLM judging or AI-generated scores.

- A full AWS console simulator or real AWS resource provisioning.

- Mission 3 / SCALE during Launch Day V1.

- Public social profiles, chat, messaging, or user-generated media.

- Payment, merchandise, certificates, or credential issuance.

- A single canonical architecture that every team must reproduce.

# 4. User Roles

| **Role**            | **Primary capabilities**                                                                                                         |
|---------------------|----------------------------------------------------------------------------------------------------------------------------------|
| Team                | Create/join team; manage roster; complete missions; request hints; submit once; view own status/score and permitted leaderboard. |
| Super Admin         | Full event configuration, team management, state control, score overrides with audit reason, exports, simulation, recovery.      |
| Judge / Scorekeeper | Review finalists, award 0-5 finalist bonus, inspect submissions/scores, flag anomalies; cannot change global event state.        |
| Display-only        | Read-only projector route; no controls, personal data, SAP IDs, phone numbers, or admin navigation.                              |

# 5. Team & Participant Data

Each team record must support: team name, unique team code, member names, SAP IDs, year, batch, phone number(s), creation method (self-created/admin-created), timestamps, mission submissions, hint usage, score components, finalist bonus, and total. The UI should make it clear which phone number is the team contact. Avoid collecting more personal data than required.

# 6. Core User Journeys

## 6.1 On-the-spot team creation

1.  Open event URL / scan QR.

2.  Choose “Create Team”.

3.  Enter team name and required participant details.

4.  System generates a short, human-readable unique team code and displays it prominently.

5.  Team enters lobby and sees connection status plus “waiting for host”.

6.  Roster may be edited until Mission 1 starts; after start, roster is locked except by Super Admin.

## 6.2 Join a pre-created team

7.  Open event URL.

8.  Choose “Join Team”.

9.  Enter team code.

10. Confirm displayed team name; enter/confirm roster if allowed.

11. Enter lobby.

## 6.3 Live game

12. Lobby waits on server-authoritative event state.

13. Mission 1 opens simultaneously for all eligible teams.

14. Team builds architecture visually and may request hints at a defined score cost.

15. At deadline or submission, architecture locks.

16. System computes Mission 1 score and derived architecture traits.

17. Host triggers BREAK incident; Mission 2 payload is generated from team traits plus common incident rules.

18. Team spends limited Cloud Tokens on response actions and submits short reasoning.

19. System computes Mission 2 score; finalists are selected deterministically.

20. Judge may add 0-5 bonus to finalists only.

21. Display reveals winners, then Cloud Cup teaser/reveal.

# 7. Functional Requirements

| **ID** | **Requirement**                                                                                                                            | **Priority** |
|--------|--------------------------------------------------------------------------------------------------------------------------------------------|--------------|
| FR-01  | Create and join teams with unique codes; prevent duplicate team names/codes where configured.                                              | Must         |
| FR-02  | Roster supports member name, SAP ID, year, batch, phone/contact.                                                                           | Must         |
| FR-03  | One active team session is the intended mode; reconnect/refresh must restore state without losing work.                                    | Must         |
| FR-04  | Server-authoritative event state and timers. Client clocks are display-only.                                                               | Must         |
| FR-05  | Visual drag/connect architecture builder with service palette, canvas, connections, delete/undo, requirement checklist and autosave.       | Must         |
| FR-06  | Multiple valid architectures; deterministic rule/trait scoring rather than exact-diagram matching.                                         | Must         |
| FR-07  | Hints cost points and are logged. Hints cannot reduce score below zero.                                                                    | Must         |
| FR-08  | Mission 2 incident content adapts to Mission 1 traits and omissions.                                                                       | Must         |
| FR-09  | Mission 2 uses limited Cloud Tokens; UI prevents overspending.                                                                             | Must         |
| FR-10  | Short reasoning response with character limit; reasoning contributes only deterministic rubric points unless finalist judge bonus is used. | Must         |
| FR-11  | Leaderboard updates live; projector view shows only safe team-level data.                                                                  | Must         |
| FR-12  | Super Admin can pause/resume, extend time, lock/unlock, disqualify/restore, override score with reason, and trigger recovery states.       | Must         |
| FR-13  | Judge can inspect finalists and award max +5 bonus; all bonus actions audited.                                                             | Must         |
| FR-14  | CSV export for teams, participants, scores, hint usage, timestamps and submissions.                                                        | Must         |
| FR-15  | Simulation mode can generate at least 100 synthetic teams and run full state/scoring flow.                                                 | Must         |
| FR-16  | Paper/degraded-mode fallback materials can be exported/printed from canonical game content.                                                | Should       |
| FR-17  | Future Cloud Cup fields/events can be added without redesigning team/score history.                                                        | Should       |
| FR-18  | Event assets, logos and branding are replaceable/configurable; no hard-coded unapproved AWS assets.                                        | Must         |

# 8. Event State Machine

| **State**    | **Team experience**                               | **Allowed admin actions**                           |
|--------------|---------------------------------------------------|-----------------------------------------------------|
| REGISTRATION | Create/join/edit roster; lobby.                   | Create/edit teams; close registration; start lobby. |
| LOBBY        | Waiting screen, team identity, connection status. | Start M1; remove/repair teams.                      |
| MISSION_1    | Architecture builder + timer + hints.             | Pause/resume/extend; lock all.                      |
| M1_LOCKED    | Read-only submission; “systems deploying”.        | Review; trigger incident.                           |
| INCIDENT     | Cinematic alert / incident briefing.              | Start M2.                                           |
| MISSION_2    | Token response + reasoning + timer.               | Pause/resume/extend; lock all.                      |
| M2_LOCKED    | Read-only; scoring in progress.                   | Finalize auto scores; select finalists.             |
| FINALS       | Finalist status or waiting.                       | Judge bonus; reveal.                                |
| RESULTS      | Final results / next-step CTA.                    | Export; end event.                                  |
| PAUSED       | Overlay; no edits unless explicitly permitted.    | Resume/extend/recover.                              |
| DEGRADED     | Instructions for paper/manual continuation.       | Manual scoring/import/recovery.                     |

# 9. Performance & Reliability Requirements

- Design target: 100 concurrent teams / 500 participants; one primary active browser session per team.

- A team submission must be idempotent: double-clicks/retries cannot create duplicate submissions or scores.

- Autosave Mission 1 work frequently and on meaningful changes; reconnect must restore latest accepted state.

- Leaderboard and display updates should normally appear within ~2 seconds under expected venue conditions.

- The game must remain usable if display mode disconnects; projector is never a dependency for team submissions.

- Admin control must require confirmation for destructive/global actions.

- Provide health indicators for realtime connection, database/API availability and number of connected teams.

- No single client may determine official time, score or event state.

# 10. Privacy, Security & Fairness

- Student-facing team codes are not authentication for privileged actions.

- Admin and judge routes require authenticated role-based access.

- Never expose SAP IDs or phone numbers in leaderboard/display/public APIs.

- Apply rate limits to team creation, code lookup and submission endpoints.

- Validate all score-affecting inputs server-side.

- Maintain an immutable audit trail for manual score changes, disqualifications, judge bonus and timer/state overrides.

- Provide data-retention controls after the event; export before deletion if required.

- Do not infer or display individual rankings; competition is team-based.

# 11. Analytics & Success Metrics

- Teams created / joined / active / completed.

- Mission 1 and Mission 2 completion rates.

- Median submission time and hint usage.

- Score distributions and common architecture traits.

- Reconnect/error counts.

- Leaderboard latency / realtime health.

- Finalist bonus audit.

- CSV export for faculty/event reporting and future Cloud Cup ingestion.

# 12. Acceptance Criteria

- A 100-team simulation can complete the entire event without duplicate scoring or lost submissions.

- Refresh/reconnect during either mission restores the team’s accepted work and current server time.

- Two different valid architectures can both score well when they satisfy requirements.

- Mission 2 payload demonstrably changes based on Mission 1 traits.

- A team cannot spend more Cloud Tokens than available or bypass hint penalties.

- Only finalists can receive the 0-5 judge bonus.

- Projector route never exposes participant PII.

- Admin can recover from a disconnected display, individual team reconnect, and global pause without database edits.

- CSV exports reconcile exactly with the final leaderboard totals.

- Paper fallback can be activated without inventing new rules on event day.

# 13. Product Principles

- Beginner-readable, not beginner-trivial.

- Reason about functions and consequences, not memorize AWS product names.

- Game first, lecture second: explanations are concise and contextual.

- Every score must be explainable.

- No hidden AI deciding outcomes.

- Failure must degrade gracefully.

- Visual drama belongs in transitions; controls and scoring remain calm and legible.

# 14. External Design Basis

The game takes inspiration from AWS GameDay’s team-based, open-ended problem solving and from the AWS Well-Architected idea that architectural choices involve trade-offs. This product is not an official AWS GameDay or Well-Architected Review. Technical implementation may use Vercel, but the product requirements are intentionally implementation-agnostic.
