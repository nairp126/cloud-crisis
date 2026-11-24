# Cloud Crisis - BUILD_INSTRUCTIONS

## Read first
Implement only after reading, in order:
1. `01_Cloud_Crisis_PRD.docx`
2. `02_Cloud_Crisis_Game_and_Scoring_Spec.docx`
3. `03_Cloud_Crisis_UI_UX_Visual_Spec.docx`
4. `04_Cloud_Crisis_Technical_Design_Spec.docx`

If documents conflict, use this precedence: **PRD product boundary -> Game/Scoring rules -> UI/UX behavior -> TDS implementation recommendation**. Ask for approval rather than inventing a rule.

## Product to build
A laptop-first realtime team challenge platform for the AWS Student Builder Group Launch Day. V1 contains **Mission 1 BUILD** and **Mission 2 BREAK** only. One laptop per team. Support 100 concurrent teams / 500 participants. Students create or join teams without user accounts. Admin/judge access is authenticated. Projector uses read-only display mode.

## Non-negotiable rules
- Do **not** use an LLM/AI to judge, score, rank, generate adaptive incidents live, or select winners.
- Do **not** change point values, hint penalties, Cloud Token costs, finalist logic, tie-breakers, timers, or mission mechanics without explicit approval.
- Do **not** require AWS accounts, Builder IDs, email accounts, passwords, or social login for team play.
- Do **not** expose SAP IDs or phone numbers to projector/public/team-to-team APIs.
- Do **not** call this an official AWS GameDay, AWS Jam, AWS product, certification, assessment, or Well-Architected Review.
- Do **not** invent AWS logos, icons, fonts, brand art, or event assets. Use supplied/approved assets; use neutral placeholders in development.
- Do **not** calculate official scores, timers, event state, or mission eligibility only on the client.
- Do **not** make realtime/WebSocket messages the source of truth. Persist authoritative state.
- Do **not** silently accept a submission after a mission has expired while a client was offline. Escalate to admin.
- Do **not** add Mission 3, Cloud Cup season management, chat, profiles, certificates, achievements, AI assistant, payments, or unrelated features to V1.

## Required routes / surfaces
Student: landing, create team, join team, lobby, BUILD, locked, incident, BREAK, finals/waiting, results, reconnect/degraded.
Admin: event control, teams, mission monitor, scoring, finals, exports, simulation, system health.
Judge: finalist packets + 0-5 bonus only.
Display: holding/boot, connected teams, mission countdown, incident, leaderboard, finalists, winners, Cloud Cup reveal/next step.

## Implementation order
1. Schema + migrations + seed data.
2. Event state machine and server-authoritative timer helpers.
3. Team create/join/session/reconnect.
4. Admin auth + event controls.
5. BUILD canvas + autosave.
6. Deterministic M1 scorer + trait derivation + tests.
7. Hint system + penalties.
8. Adaptive BREAK payload generator + tests.
9. Token action UI + deterministic M2 scorer + tests.
10. Leaderboard/finalist/tie-break logic.
11. Judge bonus.
12. Realtime adapter + projector display.
13. CSV export + audit log.
14. Offline/reconnect/degraded behavior.
15. Simulation mode and 100-team load rehearsal.
16. Integrate final supplied assets, sound effects, polish and accessibility.

## Definition of done
A fresh production-like environment can run a complete 100-team simulated event from registration to winner reveal with no duplicate official submissions, no score divergence, no PII leakage, correct adaptive Mission 2 payloads, recoverable refresh/reconnect behavior, auditable judge/admin changes, working CSV export, and a documented paper fallback.

## Before changing a rule
Stop and ask. Do not “improve” game mechanics, scoring, branding claims, data collection, or role permissions on your own.
