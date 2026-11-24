**AWS STUDENT BUILDER GROUP**

**Game Design & Scoring Specification**

Launch Day V1 - BUILD and BREAK

**CLOUD CRISIS \| BUILD. BREAK.**

02 / GAME • Version 1.0 • 18 Nov 2026

# 1. Game Premise

Teams are the engineering group behind a fictional campus event platform. In BUILD, they must design a sensible AWS-based architecture from beginner-readable service cards. In BREAK, the deployed system experiences a viral traffic incident. The second mission is not independent: the information and weaknesses exposed depend on what the team built in Mission 1.

# 2. Design Rules

- No single exact architecture is required.

- AWS service cards always show service name + functional category + plain-language purpose.

- Scoring evaluates capabilities, sensible relationships, resilience signals and consequences.

- A beginner must be able to reason from card descriptions without prior AWS memorization.

- Experienced teams may earn deeper architecture points but cannot win through obscure trivia alone.

- Hints are available, visible, logged and penalized.

- All official scoring is deterministic; finalist judge bonus is the only subjective component.

# 3. Mission 1 - BUILD

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Scenario<br />
</strong>Your team is launching a campus event platform. Students must access the application, browse event content, upload/view images, store registration data securely, and the team must be able to understand system health. Build an architecture before launch.</th>
</tr>
</thead>
<tbody>
</tbody>
</table>

## 3.1 Suggested service palette

| **Service card**       | **Plain-language function**                           | **Primary trait**  |
|------------------------|-------------------------------------------------------|--------------------|
| Amazon Route 53        | DNS / directs users to the application.               | entry              |
| Amazon CloudFront      | Delivers cached/static content closer to users.       | cdn                |
| Amazon S3              | Stores images, files and static assets.               | object_storage     |
| Amazon EC2             | Runs application/server workloads.                    | compute            |
| AWS Lambda             | Runs code on demand without managing servers.         | serverless_compute |
| Elastic Load Balancing | Distributes incoming traffic across compute targets.  | load_balance       |
| EC2 Auto Scaling       | Adjusts compute capacity as demand changes.           | autoscale          |
| Amazon RDS             | Managed relational database for structured data.      | database           |
| Amazon DynamoDB        | Managed NoSQL database for key-value/document data.   | nosql_database     |
| AWS IAM                | Controls identities and permissions to AWS resources. | access_control     |
| Amazon CloudWatch      | Metrics, logs and monitoring for system health.       | monitoring         |
| AWS WAF                | Helps filter and protect web traffic.                 | web_protection     |

Final service list may be reduced after playtesting. Do not overload beginners with unnecessary services. Service icons/assets must come from supplied/approved assets.

## 3.2 Architecture canvas

- Left/service palette; center canvas; right requirement checklist/status.

- Drag service cards to canvas and connect nodes with directed edges.

- Allow move, delete, reconnect, undo/redo, zoom/fit, and clear confirmation.

- Connections are semantic: client/entry → delivery/compute → data; monitoring/security may attach to relevant workload scope.

- Autosave the graph as nodes + edges + positions + revision.

- A compact “Explain card” drawer may repeat the plain-language description; it must not reveal scoring.

## 3.3 Mission 1 scoring - 50 points

| **Category**                       | **Points** | **Deterministic rule intent**                                                            |
|------------------------------------|------------|------------------------------------------------------------------------------------------|
| Application compute                | 8          | Has at least one sensible application compute option reachable from entry path.          |
| File/object storage                | 7          | Uses object storage for images/static assets in a sensible relationship.                 |
| Structured application data        | 7          | Uses an appropriate data service connected to application compute.                       |
| Traffic path / delivery            | 8          | Reasonable user-to-application path; CDN/load distribution can earn higher completeness. |
| Security / access                  | 5          | Includes access control and/or web protection in a relevant scope.                       |
| Observability                      | 5          | Includes monitoring connected/associated with workload.                                  |
| Scalability / resilience readiness | 6          | Auto scaling/load distribution/serverless pattern or equivalent trait.                   |
| Architecture coherence             | 4          | No critical orphan components, impossible cycles, or obviously contradictory placement.  |
| Base total                         | 50         | Before hint deductions.                                                                  |

The scoring engine should produce both points and derived traits such as has_cdn, has_monitoring, has_autoscale, has_load_balancer, compute_mode, database_mode, has_waf, has_iam, orphan_count, and critical_path_complete. Exact implementation rules belong in code/config and tests, not hidden UI logic.

## 3.4 Hints

| **Hint** | **Penalty** | **Example**                                              |
|----------|-------------|----------------------------------------------------------|
| Hint 1   | -2          | “Think about where uploaded images should live.”         |
| Hint 2   | -3          | “What helps distribute requests when traffic increases?” |
| Hint 3   | -4          | “How will your team know what is failing?”               |

Hints unlock sequentially or by mission configuration. Each request is irreversible, logged with timestamp, and reflected in score breakdown.

# 4. Mission 2 - BREAK

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<thead>
<tr class="header">
<th><strong>Common incident<br />
</strong>The application has gone viral: approximately 500 users become 50,000. Users report slow loading and failed requests. The system now exposes weaknesses in the architecture the team chose.</th>
</tr>
</thead>
<tbody>
</tbody>
</table>

## 4.1 Adaptive diagnostics

| **Mission 1 trait**                     | **Mission 2 consequence / information**                                                     |
|-----------------------------------------|---------------------------------------------------------------------------------------------|
| No monitoring                           | Team receives vague symptoms and “limited visibility”; diagnostic advantage is unavailable. |
| Monitoring present                      | Team receives a more specific signal such as compute saturation or error-rate spike.        |
| No CDN                                  | Static/media delivery becomes a highlighted latency/load issue.                             |
| CDN present                             | Static-content pressure is reduced; incident emphasis shifts elsewhere.                     |
| No scaling/load distribution            | Compute saturation/failure risk is stronger.                                                |
| Scaling/load distribution present       | Compute pressure is reduced; database or another bottleneck may dominate.                   |
| Weak/no data layer                      | Registration/data operations become a critical failure.                                     |
| No web protection/access-control signal | Incident may mention suspicious traffic/security exposure as a secondary risk.              |

Adaptive content must be deterministic from stored Mission 1 traits. It must not be generated live by an LLM.

## 4.2 Emergency actions and Cloud Tokens

Each team receives 10 Cloud Tokens. The exact action list can be tuned in playtests, but the UI must prevent spending above the budget.

| **Action**                              | **Cost** | **Primary effect**                                                         |
|-----------------------------------------|----------|----------------------------------------------------------------------------|
| Enable / improve Auto Scaling           | 4        | Mitigates compute-capacity pressure when applicable.                       |
| Add / improve load distribution         | 3        | Improves request distribution across compute targets.                      |
| Add / improve content delivery          | 3        | Reduces static/media delivery pressure.                                    |
| Increase database capacity / resilience | 4        | Mitigates data-layer saturation when applicable.                           |
| Add monitoring / diagnostics            | 2        | Improves visibility; weaker if added only after incident but still useful. |
| Add web protection / access controls    | 3        | Mitigates suspicious web traffic / access risk.                            |
| Targeted compute capacity increase      | 4        | Immediate capacity relief; may be less efficient than scaling pattern.     |
| Hold 1+ tokens                          | 0        | No direct benefit; may be valid if team already mitigated the issue.       |

## 4.3 Mission 2 scoring - 50 points

| **Category**                           | **Points** | **Rule intent**                                                                                             |
|----------------------------------------|------------|-------------------------------------------------------------------------------------------------------------|
| Bottleneck recognition                 | 10         | Chosen actions align with the team-specific incident evidence.                                              |
| Mitigation effectiveness               | 18         | Actions materially reduce the highest-severity weaknesses.                                                  |
| Budget efficiency                      | 8          | Avoids waste/redundancy and stays within 10 tokens.                                                         |
| Consistency with original architecture | 7          | Response sensibly evolves what the team built.                                                              |
| Reasoning rubric                       | 7          | Short response identifies cause + action + expected effect using keyword/structured rubric; no LLM judging. |
| Base total                             | 50         | Before Mission 2 hint deductions.                                                                           |

## 4.4 Mission 2 hints

| **Hint**        | **Penalty** | **Example**                                                               |
|-----------------|-------------|---------------------------------------------------------------------------|
| Diagnostic hint | -2          | “Use the evidence panel: what resource is closest to saturation?”         |
| Trade-off hint  | -3          | “You cannot buy everything. Prioritize the highest-impact bottleneck.”    |
| Action hint     | -4          | “Static content and application compute do not always need the same fix.” |

# 5. Final Score & Finalists

Official pre-final score = max(0, M1 base - M1 hints) + max(0, M2 base - M2 hints). Maximum automatic score = 100. The system selects a configurable number of finalists (default 3) using deterministic tie-breakers.

| **Order** | **Tie-breaker**                                                                                          |
|-----------|----------------------------------------------------------------------------------------------------------|
| 1         | Higher Mission 2 score                                                                                   |
| 2         | Fewer total hint penalty points                                                                          |
| 3         | Earlier valid Mission 2 submission                                                                       |
| 4         | If still tied, Super Admin triggers a documented tie-break question; do not use random winner selection. |

# 6. Judge Bonus

- Only finalists are eligible.

- 0-5 points maximum per finalist.

- Judge sees architecture, incident, actions, score breakdown and the team’s short explanation.

- Suggested rubric: clarity (0-2), causal reasoning (0-2), concise defense (0-1).

- Bonus and judge identity are audited.

- Final total maximum = 105.

# 7. Leaderboard Rules

- During missions, optionally show only team count / status, not live exact ranks, to avoid gaming.

- After Mission 1, display Top 5 with Mission 1 score only if desired by host configuration.

- After Mission 2, display finalists or Top 5; full final ranking may remain admin-only.

- Projector never displays SAP IDs, phone numbers or member-level details.

- A score under review may be marked “pending” rather than silently changed.

# 8. Anti-cheating & Integrity

- One official submission per mission revision; server accepts only while mission is open.

- Team code is sufficient for team play but not privileged actions.

- Prevent changing roster after M1 starts without admin audit.

- Log hint requests, submissions, reconnects, score overrides and judge bonuses.

- Do not expose scoring thresholds or adaptive rule tables to student clients.

- No client-calculated official scores.

- If duplicate/abusive sessions appear, allow admin to designate the authoritative team session without deleting prior audit history.

# 9. Timing Defaults

| **Phase**                 | **Default**     |
|---------------------------|-----------------|
| Lobby / briefing          | Host-controlled |
| Mission 1 BUILD           | 13 minutes      |
| M1 lock / reveal          | 3 minutes       |
| Incident transition       | 2 minutes       |
| Mission 2 BREAK           | 10 minutes      |
| Scoring/debrief           | 4 minutes       |
| Finalists / judge bonus   | 5 minutes       |
| Winner / Cloud Cup reveal | 2-3 minutes     |

Timers must be configurable by Super Admin because the faculty-approved run-of-show may change. Official timer is server-authoritative.

# 10. Future Extension Hooks

- Mission 3 SCALE can later reuse architecture traits and token decisions.

- Challenge definitions should be data/config-driven where practical.

- Cloud Cup can ingest event results as immutable point-award events rather than rewriting game scores.

- Future challenge types may include quiz, architecture wars, AI challenge and hackathon judging, but none belong in Launch Day V1.
