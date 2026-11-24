**AWS STUDENT BUILDER GROUP**

**UI / UX & Visual Design Specification**

Student, Admin, Judge and Projector Experiences

**CLOUD CRISIS \| BUILD. BREAK.**

03 / UIUX • Version 1.0 • 18 Nov 2026

# 1. Visual Direction

The interface should feel like a polished cloud operations / builder challenge: dark technical base, clear grid structure, high-contrast status colors, restrained motion, and bright accent blocks. Use the current AWS Student Builder Group visual language as inspiration, but only use logos, service icons, fonts or branded assets actually supplied/approved by the event team.

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Do not imitate an AWS console<br />
</strong>The product should feel event-specific and cinematic, not like a counterfeit AWS management console. Avoid copying AWS console chrome, navigation or proprietary layouts.</th>
</tr>
</thead>
<tbody>
</tbody>
</table>

# 2. Experience Principles

- Laptop-first team interface; responsive enough for emergency phone/tablet use.

- One primary action per screen/state.

- Critical instructions visible without scrolling at 1366×768 where practical.

- Timers and state are prominent but never obscure task content.

- Animations reinforce transitions, not routine form interactions.

- Use plain language first; AWS terminology second.

- Never rely on color alone for status.

- Respect prefers-reduced-motion; provide sound mute.

# 3. Global Shell

| **Area**    | **Requirement**                                                                                     |
|-------------|-----------------------------------------------------------------------------------------------------|
| Header      | Event mark / Cloud Crisis title, team name/code (team routes), connection indicator, current phase. |
| Main        | State-specific content.                                                                             |
| Timer       | Large, synchronized, server-derived countdown during missions.                                      |
| Status rail | Autosave/submission state, hints used, Cloud Tokens (M2), score visibility per configuration.       |
| Footer      | Minimal: help/instructions, version/event label; no distracting external navigation.                |

# 4. Student Screens

| **Route / State** | **Required content & behavior**                                                                                       |
|-------------------|-----------------------------------------------------------------------------------------------------------------------|
| /                 | Landing: event title, short description, Create Team, Join Team; asset-safe branding.                                 |
| /create           | Team name + roster form; repeatable member rows; SAP ID/year/batch; one contact phone; validation; privacy note.      |
| /join             | Team code input; confirm team identity; permitted roster completion.                                                  |
| /lobby            | Team name/code, roster summary, “waiting for host”, connected status, device readiness checklist, rules teaser.       |
| /game/build       | Service palette, visual canvas, requirement checklist, timer, hint drawer, autosave state, submit/lock confirmation.  |
| /game/locked      | Read-only architecture, “submission received”, no score details until configured reveal.                              |
| /game/incident    | Full-screen incident transition, optional sound, adaptive evidence card, clear “BREAK begins when host starts”.       |
| /game/break       | Evidence panel, Cloud Token budget, action cards, selected actions/cost, short reasoning field, hints, timer, submit. |
| /game/finals      | Finalist: prepare 30-second defense; non-finalist: waiting/debrief content.                                           |
| /results          | Own final score breakdown, winner reveal/CTA as configured, future event/Cloud Cup messaging.                         |
| /reconnect        | Clear recovery UI; never imply data loss until server confirms.                                                       |

# 5. Mission 1 Architecture Builder

- Desktop layout: service palette left (~22%), canvas center (~58%), requirements/status right (~20%).

- Cards show icon placeholder, service name, category and one-sentence function.

- Drag/drop to canvas; click/tap card as accessible alternative to drag.

- Connection mode must be obvious: select source → select target or drag connector handle.

- Edges show direction; invalid connection may be prevented or visually flagged, but do not reveal score.

- Support keyboard deletion, undo/redo, fit-to-screen, and a “Reset architecture” confirmation.

- Do not allow decorative free text/shapes in V1; keep the graph machine-scoreable.

- Show “Saved” / “Saving…” / “Offline changes pending” states.

# 6. Mission 2 BREAK UI

- Incident header with severity and common scenario.

- Adaptive evidence panel clearly labels observed symptoms; it must not say “because you forgot X”.

- Cloud Tokens displayed as 10/10 and update immediately as actions are selected.

- Action cards show cost and plain-language effect; selected state is unmistakable.

- Overspend is impossible; selecting a new action may require deselecting another.

- Reasoning field has visible character count and concise prompt: “What failed, what did you change, and why?”

- Submission confirmation summarizes selected actions, token spend and reasoning before lock.

# 7. Projector / Display Mode

- Designed for 16:9 projector at distance: large typography, minimal text, no PII.

- States: boot/holding, teams connected, mission title/countdown, incident alert, leaderboard, finalists, winners, Cloud Cup reveal, next step.

- Display reconnects automatically and reflects authoritative state; it has no controls.

- Top 5 cards should emphasize rank/team/score only.

- Incident transition may use short alarm/stinger and red alert animation; include a mute flag.

- Winner reveal may use restrained confetti; no continuous animation afterward.

# 8. Admin Console

| **Panel**       | **Functions**                                                                                                            |
|-----------------|--------------------------------------------------------------------------------------------------------------------------|
| Event control   | Current state, connected teams, start/lock/pause/resume/extend/advance; destructive confirmation.                        |
| Teams           | Search/filter teams; inspect roster; create/pre-create; regenerate code; repair session; disqualify/restore with reason. |
| Mission monitor | Submission counts, late/unsubmitted teams, hint usage, autosave/reconnect health.                                        |
| Scoring         | Per-team breakdown, rule results, manual override with mandatory reason and audit.                                       |
| Finals          | Deterministic finalists, judge status, reveal controls.                                                                  |
| Exports         | CSV downloads, score snapshot, event audit log.                                                                          |
| Simulation      | Generate synthetic teams; auto-submit scenarios; run load/realtime rehearsal.                                            |
| System health   | Database/API/realtime health, connected clients, last event broadcast, error summary.                                    |

# 9. Judge / Scorekeeper UI

- Finalists-only queue by default.

- Shows architecture snapshot, Mission 1 score breakdown, adaptive incident, Mission 2 actions/reasoning, automatic score.

- 0-5 bonus control with rubric fields and mandatory confirmation.

- Cannot change event phase, timers, base scoring rules or non-finalist scores.

- Read-only audit of prior judge actions.

# 10. Sound & Motion

| **Moment**          | **Effect**                                                  |
|---------------------|-------------------------------------------------------------|
| System boot / lobby | Subtle ambient boot/pulse optional; no looping loud audio.  |
| Mission start       | Short confirmation stinger.                                 |
| Final minute        | Visual urgency; optional soft tick only if not distracting. |
| Incident            | 1-2 second alert stinger + brief red/glitch transition.     |
| Submission lock     | Short lock/confirmation sound.                              |
| Winner              | Short celebratory sound + restrained confetti.              |

All sound effects should be provided as part of the website asset pack or sourced/licensed appropriately by the implementer. Do not scrape copyrighted audio. Provide global mute and respect browser autoplay restrictions.

# 11. Branding & Asset Slots

- College logo slot.

- AWS Student Builder Group approved logo/mark slot.

- Cloud Crisis event wordmark/background slot.

- Approved AWS service icons for cards.

- Optional custom texture/grid/background assets.

- Favicon/social preview.

- Sound effects directory.

- Do not generate or alter AWS logos; do not use unapproved brand assets as placeholders in production.

# 12. Accessibility

- Keyboard-accessible architecture operations must exist alongside drag/drop.

- Focus states visible; semantic labels for controls and service cards.

- Color contrast suitable for projector and laptop use.

- Status uses icon/text in addition to color.

- Reduced-motion mode suppresses glitch/confetti transitions.

- Sound is supplementary; every audio cue has a visual equivalent.

- Error messages identify the field/action and how to fix it.

# 13. Error / Recovery UX

| **Condition**                | **User experience**                                                                                                                        |
|------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------|
| Temporary network loss       | Banner: “Connection interrupted - your latest saved work is retained locally; reconnecting…”; disable final submit until server reachable. |
| Reconnect                    | Restore authoritative mission/state and latest accepted draft; show success confirmation.                                                  |
| Mission closed while offline | Do not silently submit late data; show locked state and instruct team to contact facilitator.                                              |
| Invalid team code            | Clear error, retry, and facilitator help path.                                                                                             |
| Duplicate active session     | Explain that another device is active; allow read-only or facilitator-authorized takeover.                                                 |
| Global pause                 | Full-screen paused overlay; timer frozen by server.                                                                                        |
| Degraded mode                | Display facilitator instructions and paper fallback code; no fake “online” status.                                                         |

# 14. What the UI Must Not Do

- Do not reveal scoring rules, architecture trait names, adaptive branching logic or answer keys to teams.

- Do not show member phone numbers or SAP IDs outside authorized admin views.

- Do not display an “AWS official” badge or imply endorsement beyond the actual Student Builder Group affiliation.

- Do not add AI chatbots, social feeds, unnecessary dashboards, achievements or gamification beyond the approved event.

- Do not require students to create AWS accounts to play.

- Do not use tiny mobile-first controls on the laptop canvas; optimize for laptops first.
