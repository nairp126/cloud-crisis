# Build, Deployment, and Event Challenges (Start to End)

A chronological record of the errors, technical roadblocks, architectural pivots, and lessons learned while building, deploying, running, and tearing down **Cloud Crisis** (November–December 2026).

---

## 1. Initial Build & Local Development Challenges (Nov 18–19, 2026)

### 1.1 Windows Sandbox `EPERM` on `next build`
- **Symptom:** Running `npm run build` failed with `Error: EPERM: operation not permitted, mkdir 'D:\AWS Club\.next\server\app\api\mission'`.
- **Cause:** Transient Windows directory creation lock inside `.next` during parallel webpack output writes.
- **Fix:** Re-ran the build after clearing/retrying the directory creation step.

### 1.2 TypeScript Iterator Target Error (`TS2802`)
- **Symptom:** `npx tsc --noEmit` failed in `lib/services/event-service.ts` with `Type 'MapIterator<TeamRecord>' can only be iterated through when using the '--downlevelIteration' flag or with a '--target' of 'es2015' or higher`.
- **Cause:** Direct iteration over `Map.prototype.values()` without wrapping in `Array.from(...)`.
- **Fix:** Converted map iterators with `Array.from(this.teams.values())`.

### 1.3 State-Machine Integration Test Failure
- **Symptom:** `tests/unit/integration/full-competition-flow.test.ts` failed with `AssertionError: expected 'MISSION_1' to be 'INCIDENT'`.
- **Cause:** The test attempted to transition directly from `MISSION_1` to `INCIDENT`, which `ALLOWED_TRANSITIONS` in `lib/state-machine.ts` rejected because `M1_LOCKED` is required between them.
- **Fix:** Aligned the competition flow to follow `MISSION_1 -> M1_LOCKED -> INCIDENT`.

### 1.4 Team Creation Silently Redirected Back to Home (`/`)
- **Symptom:** Submitting the **Create Team** form redirected to `/lobby` and immediately bounced the user back to `/`.
- **Causes:**
  1. **Next.js Dev Module Isolation:** In `next dev`, separate API route handlers (`/api/team/create` and `/api/team/state`) compiled into independent bundles and instantiated separate `EventStore` instances. `/api/team/state` saw an empty store and returned `401`.
  2. **Aggressive Redirect:** `/lobby` immediately pushed back to `/` on any non-OK response.
  3. **Cookie-Only Auth:** Session tokens were only stored in HTTP cookies without a JSON/bearer fallback if client navigation raced cookie persistence.
- **Fix:**
  - Attached `eventStore` (`lib/services/event-service.ts`) and `eventBus` (`lib/realtime/event-bus.ts`) to `globalThis`.
  - Switched client requests to `authFetch` (`lib/client/api.ts`), returning the token in JSON and passing `Authorization: Bearer <token>` alongside cookies.

### 1.5 Stale `globalThis` Prototype Across Hot Reloads
- **Symptom:** Clicking the newly added **Reset Event** button crashed with `eventStore.resetEvent is not a function`.
- **Cause:** The running `next dev` server had already cached an older `EventStore` instance on `globalThis` before `resetEvent` was added to the class.
- **Fix:** Ensured server restart / prototype compatibility when adding new methods to the `globalThis`-backed singleton.

### 1.6 Pre-Event Security & Edge-Case Audit Bugs
A full audit uncovered several latent crashes and auth gaps:
- **`crypto.timingSafeEqual` Buffer Length Crash:** Passing malformed or truncated role tokens threw `RangeError: Input buffers must have the same byte length` (HTTP 500) instead of returning `null`. Fixed in `lib/admin-auth.ts` by checking `sigBuf.length === expBuf.length` first.
- **Cookie-Only Admin/Judge Auth:** `/api/admin/*` and `/api/judge/*` ignored `Authorization: Bearer` headers, and `/api/admin/auth` omitted the token from JSON. Unified via `getRoleToken(req)` and `authFetch`.
- **Mission 2 Crash for Non-Submitting M1 Teams:** Teams that never submitted Mission 1 had no `m2Payload`. Added automatic fallback to `team.m1Draft` (or empty graph) on transition to `INCIDENT`/`MISSION_2`.
- **Missing `FINALS` / `RESULTS` Route Sync:** Pages such as `lobby`, `locked`, `incident`, and `break` didn't uniformly route to `/game/finals` or `/results`. Added `getGameRouteForState()` in `lib/client/api.ts`.
- **CSV Export Date Crash Risk:** `app/api/admin/export/route.ts` called `.submittedAt.toISOString()` directly, which crashes if timestamps were deserialized from JSON as strings. Wrapped with `new Date(...)`.
- **Null-Graph Crash in Scorers:** Added `Array.isArray(...)` guards in `lib/scoring/traits.ts` and `lib/scoring/m1-scorer.ts`.

### 1.7 State Machine Blocked Post-Event Reset
- **Symptom:** Clicking back to Registration from `RESULTS` produced `Invalid state transition from RESULTS to REGISTRATION`.
- **Cause:** `ALLOWED_TRANSITIONS` originally permitted `RESULTS` to transition only to `FINALS`, `PAUSED`, or `DEGRADED`.
- **Fix:** Updated allowed transitions in `lib/state-machine.ts` and added explicit **Reset Event** (with or without clearing teams) and **Logout** controls in `app/admin/page.tsx`.

---

## 2. Gameplay UX & Canvas Issues (Nov 19, 2026)

### 2.1 Silent Validation Failure on Mission 2 Submit (`/game/break`)
- **Symptom:** Clicking **Confirm & Lock** with an empty reasoning field appeared to do nothing.
- **Cause:** Client validation stopped submission when `reasoning.trim().length < 15`, but the error banner wasn't surfaced prominently inside the confirmation modal.
- **Fix:** Rendered validation errors and a character-count warning directly inside the submission modal in `app/game/break/page.tsx`.

### 2.2 Mission 1 Architecture Canvas Friction (`/game/build`)
- **Issues reported during testing:**
  1. Clicking service cards multiple times spawned duplicate nodes with no obvious delete control.
  2. Nodes only had 2 side handles, making wiring awkward.
  3. Players couldn't inspect detailed "what it is / when to use" explanations for services.
  4. The Mission 1 scenario/goal wasn't clearly visible on the canvas screen.
- **Fix:** Added per-node `✕` delete buttons + keyboard deletion, improved connection handles, rich service detail inspection cards, and a Mission 1 scenario banner.

---

## 3. Architecture Pivot & Persistence Design (Nov 24, 2026)

### 3.1 Vercel Serverless Incompatibility & App Runner Unavailability
- **Challenge:** The original design spec targeted Vercel, but serverless functions isolate memory per invocation, risk cold-start spikes when 50–100 teams submit simultaneously, and complicate continuous state updates for `/display`.
- **Secondary Roadblock:** AWS App Runner was unavailable in the target account/region setup.
- **Decision:** Pivoted to a single persistent Node.js server on **AWS Elastic Beanstalk** (`t3.small`, 64-bit Amazon Linux 2023 running Node.js 22, region `ap-south-1`). *(Note: local Docker validation on Windows also hit a named-pipe / `.docker/config.json` Access Denied error because Docker Desktop was not accessible.)*

### 3.2 Zero Data Loss Requirement
- **Challenge:** Running an in-memory `EventStore` on a single instance risks losing live competition data if the Node process restarts.
- **Fix:** Added dual-tier persistence (`lib/services/persistence.ts`, `db/sync.ts`): every mutation writes an atomic JSON snapshot (`data/cloud-crisis-state.json`), appends to a write-ahead log (`data/cloud-crisis-wal.jsonl`), optionally mirrors event/team state to Neon Postgres, and exposes admin backup/restore endpoints (`/api/admin/backup`).

---

## 4. AWS Elastic Beanstalk Deployment Battles (Nov 24, 2026)

### 4.1 Initial Environment Creation Failure
- **Symptom:** `Create environment operation is complete, but with errors` -> `[Instance: i-0ac6998201ef2ab86] Command failed on instance. Return code: 1 Output: Engine execution has encountered an error.`
- **Cause:** Missing root `server.js` entrypoint / `Procfile` fallback when initializing the Node.js platform environment.
- **Fix:** Added `server.js` (`node server.js` in `Procfile`). Confirmed Node.js 22 LTS compatibility with Next.js 14.

### 4.2 `NODE_ENV=production` Skipped Build Dependencies & EC2 OOM Risk
- **Symptom:** Deployment aborted on EC2: `Incorrect application version found on all instances. Expected version "1.0.0" (deployment 1). Application update is aborting.`
- **Cause:** When Elastic Beanstalk runs `npm install` with `NODE_ENV=production`, npm skips `devDependencies` (`typescript`, `tailwindcss`, `postcss`, `autoprefixer`, `@types/*`), breaking `next build` on the instance. Additionally, a `t3.small` (2 GB RAM) can run out of memory compiling Next.js.
- **Fix:** Moved TypeScript, Tailwind, PostCSS, Autoprefixer, and `@types/*` into `dependencies` in `package.json`, and added `.ebextensions/01_swap.config` to allocate a **2 GB `/swapfile`** on Amazon Linux.

### 4.3 `502 Bad Gateway` (nginx) & "Impaired Services" Health
- **Symptom:** Deployments reported success, yet the environment stayed `Degraded` (`Impaired services on all instances`) and the browser hit `502 Bad Gateway (nginx)`.
- **Misdiagnosis & Detour:** Initially suspected Elastic Beanstalk Nginx defaulted to upstream port `5000` (commit `ded66a8`), which did not fix the `502`.
- **Actual Root Cause (from EC2 `TailLogs`):**
  1. `/var/log/nginx/error.log` showed `connect() failed (111: Connection refused) ... upstream: "http://127.0.0.1:3000/"` — confirming Nginx actually expected port **`3000`**, not `5000`.
  2. `/var/log/web.stdout.log` showed `web.service` crashing on startup: `Error: Could not find a production build in the '.next' directory. Try building your app with 'next build' before starting the production server.`
  3. Because `.next` was in `.gitignore` (`git archive` omitted it) and Beanstalk didn't automatically run `npm run build`, the server had nothing to serve.
- **Fix:** Reverted `PORT` to `3000`, added `/api/health`, and ran `"postinstall": "next build"` so Elastic Beanstalk builds `.next` during `npm install`.

### 4.4 Windows `Compress-Archive` Backslash Zip Failure
- **Symptom:** Uploading a zip created with PowerShell `Compress-Archive` failed during `[StageApplication]` on EC2:
  ```text
  Command /usr/bin/unzip -q -o /opt/elasticbeanstalk/deployment/app_source_bundle -d /var/app/staging/ failed with error exit status 1.
  Stderr: warning: /opt/elasticbeanstalk/deployment/app_source_bundle appears to use backslashes as path separators
  ```
  PowerShell's `Compress-Archive` also intermittently failed locally with `Write-Progress : Win32 internal error "Access is denied" 0x5`.
- **Fix:** Switched to Windows' built-in `tar.exe -a -c -f <bundle.zip> ...`, which writes POSIX forward-slash (`/`) paths accepted cleanly by Amazon Linux `unzip`.

### 4.5 Local Windows Commit-Memory Exhaustion (`3221226505` & `0x800705AF`)
- **Symptom:** Later local `next build` attempts crashed on Windows with `memory allocation of ... bytes failed` / `Next.js build worker exited with code: 3221226505`, and PowerShell/AWS CLI occasionally failed with `The paging file is too small for this operation to complete. (HRESULT: 0x800705AF)`.
- **Fix:** Avoided building `.next` locally on the memory-constrained Windows host; packaged only source files (`~150 KB` zip via `tar.exe`) and relied on `"postinstall": "next build"` inside Amazon Linux 2023 (backed by the 2 GB `/swapfile`).

---

## 5. Event-Day Requests & Live Issues (Nov 25, 2026)

### 5.1 Projector Display Showed No Live Progress (`/display`)
- **Issue:** During rehearsal, `/display` didn't display overall stage progression, remaining time bar, or submission completion counts.
- **Fix:** Extended `app/api/display/route.ts` with `m1SubmittedCount`, `m2SubmittedCount`, `totalDurationSeconds`, and PII-free team statuses; rebuilt `app/display/page.tsx` with a 7-stage phase stepper, live countdown bar, submission progress bar, and activity badges (`✓ SUBMITTED`, `⚡ BUILDING`, `⚡ DIAGNOSING`).

### 5.2 Manual Team Registration Bottleneck
- **Issue:** Registering dozens of participants manually was impractical for event day, and organizers needed support for solo participants as well as team rows exported from Excel/Google Forms.
- **Fix:** Built `components/admin/BulkRegistrationModal.tsx` and bulk API actions in `app/api/admin/teams/route.ts` supporting CSV file upload, sample template download, spreadsheet paste, quick team generation, and automatic grouping of matching team names (including 1-member-per-row solo entries).

### 5.3 Need to Shorten Mission Timers & Break Score Ties
- **Issue:** Admins could only extend timers (`+2m`, `+5m`), not shorten them or set exact minutes; ties on the leaderboard weren't clearly surfaced as earlier-submission wins.
- **Fix:** Added `-5m`, `-2m`, `-1m`, `+1m`, `+2m`, `+5m`, and direct **`Set`** timer controls (`adjustTimer` / `setRemainingTime` with 5-second grace clamping), and updated `getLeaderboard()` so tied scores prioritize earlier `m2SubmittedAt` / `m1SubmittedAt` timestamps with `⚡ Earlier Submission` badges.

### 5.4 Mobile Viewport Hid the Build Submit Button (Live Event Bug)
- **Context:** Used live at **AWS Student Builder Group Kickoff 2026** (UPES Dehradun, Nov 25, 2026) with ~47 participants competing as solo teams (42 registered teams).
- **What went wrong:** On mobile phone screens, the three-column `/game/build` layout pushed the **Submit** button off-screen / out of view.
- **Fix (`fa402d2`, Dec 23):** Updated `app/game/build/page.tsx` so panels stack vertically on small screens (`flex-col md:flex-row`) with the Submit bar pinned to the bottom (`fixed inset-x-0 bottom-0 md:static`), and updated `docs/05-event-guide.md` and `docs/06-how-we-used-it.md`.

---

## 6. Post-Event Hardening & AWS Cleanup (Nov 30 – Dec 23, 2026)

### 6.1 Production Fallback Secrets & Broken Docker Build (`53e151a`)
- **Secret Fallback Issue:** `lib/admin-auth.ts` previously fell back to hardcoded development passwords even when `NODE_ENV === "production"` if `ADMIN_SECRET` / `JUDGE_SECRET` were unset. Fixed to disable admin/judge sign-in in production unless environment secrets are explicitly provided.
- **Docker Build Failures:**
  1. `npm ci` in the `deps` stage ran `"postinstall": "next build"` before source code was copied into `/app`. Fixed with `npm ci --ignore-scripts`.
  2. The `runner` stage executed `COPY --from=builder /app/public ./public`, which failed because the repository has no `public/` directory. Removed that copy instruction and excluded `data/`, `.env*`, and raw creative assets in `.dockerignore`.

### 6.2 S3 Bucket Deletion Blocked by Elastic Beanstalk Policy (Nov 30)
- **Symptom:** After terminating `Cloud-Crisis-env`, deleting versions `v1.0.0`–`v1.0.11`, deleting the `Cloud-Crisis` application, and purging all objects from S3, `aws s3 rb s3://elasticbeanstalk-ap-south-1-120569617989 --force` failed with:
  `AccessDenied when calling the DeleteBucket operation ... with an explicit deny in a resource-based policy`.
- **Cause:** AWS attaches a protective resource-based `Deny s3:DeleteBucket` policy to auto-created Elastic Beanstalk S3 buckets.
- **Outcome:** All EC2 compute, Elastic Beanstalk resources, and S3 objects were removed; only the empty S3 bucket remained under AWS's default bucket-protection policy.
