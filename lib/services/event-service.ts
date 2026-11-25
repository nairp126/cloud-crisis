import { EventState, eventStates } from "@/db/schema";
import { canTransition, getDefaultDurationMinutes } from "@/lib/state-machine";
import { computeRemainingSeconds, isMissionActive } from "@/lib/timer";
import { generateTeamCode, generateSessionToken, hashToken } from "@/lib/team-auth";
import { ArchitectureGraph, deriveTraits } from "@/lib/scoring/traits";
import { scoreM1, M1ScoreBreakdown } from "@/lib/scoring/m1-scorer";
import { scoreM2, M2ScoreBreakdown } from "@/lib/scoring/m2-scorer";
import { generateM2Payload, M2IncidentPayload } from "@/lib/scoring/m2-payload";
import { eventBus } from "@/lib/realtime/event-bus";
import { persistStateToDisk, loadStateFromDisk, appendWalEntry } from "@/lib/services/persistence";
import { syncStateToPostgres } from "@/db/sync";

export interface ParticipantData {
  name: string;
  sapId: string;
  year: string;
  batch: string;
  phone?: string;
  isContact?: boolean;
}

export interface TeamRecord {
  id: string;
  name: string;
  code: string;
  contactPhone: string;
  status: "active" | "disqualified" | "withdrawn";
  creationMethod: "self" | "admin";
  participants: ParticipantData[];
  createdAt: Date;
  rosterLocked: boolean;
  sessions: { tokenHash: string; deviceLabel?: string; lastSeenAt: Date }[];

  // Game state
  m1Draft?: ArchitectureGraph;
  m1DraftRevision: number;
  m1Submission?: {
    graph: ArchitectureGraph;
    submittedAt: Date;
    score: M1ScoreBreakdown;
  };
  m1Hints: { key: string; penalty: number; usedAt: Date }[];

  m2Payload?: M2IncidentPayload;
  m2Submission?: {
    actions: string[];
    tokenSpend: number;
    reasoning: string;
    submittedAt: Date;
    score: M2ScoreBreakdown;
  };
  m2Hints: { key: string; penalty: number; usedAt: Date }[];

  judgeBonus?: {
    bonus: number; // 0-5
    judgeId: string;
    rubric: any;
    awardedAt: Date;
  };
  scoreOverrides: {
    delta: number;
    reason: string;
    adminId: string;
    createdAt: Date;
  }[];
}

export interface EventRecord {
  id: string;
  name: string;
  slug: string;
  state: EventState;
  previousState?: EventState;
  stateStartedAt: Date | null;
  stateEndsAt: Date | null;
  pausedAt: Date | null;
  config: Record<string, any>;
  createdAt: Date;
}

// Global in-memory state container backed by durable snapshot WAL & optional Postgres sync
export class EventStore {
  private event: EventRecord;
  private teams: Map<string, TeamRecord> = new Map(); // id -> team
  private codeIndex: Map<string, string> = new Map(); // code -> id
  private sessionIndex: Map<string, string> = new Map(); // sessionTokenHash -> id

  constructor() {
    this.event = {
      id: "event-launch-day-1",
      name: "AWS Student Builder Group Launch Day",
      slug: "launch-day-2026",
      state: "REGISTRATION",
      stateStartedAt: new Date(),
      stateEndsAt: null,
      pausedAt: null,
      config: {
        maxFinalists: 3,
      },
      createdAt: new Date(),
    };

    if (process.env.NODE_ENV !== "test") {
      this.loadSnapshot();
    }
  }

  private loadSnapshot(): void {
    const snapshot = loadStateFromDisk();
    if (!snapshot || !snapshot.event) return;

    try {
      this.event = {
        ...snapshot.event,
        stateStartedAt: snapshot.event.stateStartedAt ? new Date(snapshot.event.stateStartedAt) : null,
        stateEndsAt: snapshot.event.stateEndsAt ? new Date(snapshot.event.stateEndsAt) : null,
        pausedAt: snapshot.event.pausedAt ? new Date(snapshot.event.pausedAt) : null,
        createdAt: snapshot.event.createdAt ? new Date(snapshot.event.createdAt) : new Date(),
      };

      this.teams.clear();
      this.codeIndex.clear();
      this.sessionIndex.clear();

      if (Array.isArray(snapshot.teams)) {
        for (const t of snapshot.teams) {
          const restoredTeam: TeamRecord = {
            ...t,
            createdAt: new Date(t.createdAt),
            sessions: (t.sessions || []).map((s: any) => ({
              ...s,
              lastSeenAt: new Date(s.lastSeenAt),
            })),
            m1Submission: t.m1Submission
              ? {
                  ...t.m1Submission,
                  submittedAt: new Date(t.m1Submission.submittedAt),
                }
              : undefined,
            m1Hints: (t.m1Hints || []).map((h: any) => ({
              ...h,
              usedAt: new Date(h.usedAt),
            })),
            m2Submission: t.m2Submission
              ? {
                  ...t.m2Submission,
                  submittedAt: new Date(t.m2Submission.submittedAt),
                }
              : undefined,
            m2Hints: (t.m2Hints || []).map((h: any) => ({
              ...h,
              usedAt: new Date(h.usedAt),
            })),
            judgeBonus: t.judgeBonus
              ? {
                  ...t.judgeBonus,
                  awardedAt: new Date(t.judgeBonus.awardedAt),
                }
              : undefined,
            scoreOverrides: (t.scoreOverrides || []).map((o: any) => ({
              ...o,
              createdAt: new Date(o.createdAt),
            })),
          };

          this.teams.set(restoredTeam.id, restoredTeam);
          this.codeIndex.set(restoredTeam.code, restoredTeam.id);
          for (const s of restoredTeam.sessions) {
            this.sessionIndex.set(s.tokenHash, restoredTeam.id);
          }
        }
      }
      console.log(`[EventStore] Restored ${this.teams.size} teams and event state (${this.event.state}) from persistent store.`);
    } catch (err) {
      console.error("[EventStore] Error hydrating snapshot:", err);
    }
  }

  private persist(actionType?: string, payload?: any): void {
    if (process.env.NODE_ENV === "test") return;

    const teamsList = Array.from(this.teams.values());
    persistStateToDisk({
      version: 1,
      savedAt: new Date().toISOString(),
      event: this.event,
      teams: teamsList,
    });

    if (actionType) {
      appendWalEntry(actionType, payload);
    }

    syncStateToPostgres(this.event, teamsList).catch(() => {});
  }

  resetEvent(clearTeams = false): void {
    this.event = {
      id: "event-launch-day-1",
      name: "AWS Student Builder Group Launch Day",
      slug: "launch-day-2026",
      state: "REGISTRATION",
      stateStartedAt: new Date(),
      stateEndsAt: null,
      pausedAt: null,
      config: {
        maxFinalists: 3,
      },
      createdAt: new Date(),
    };

    if (clearTeams) {
      this.teams.clear();
      this.codeIndex.clear();
      this.sessionIndex.clear();
    } else {
      // Reset team competition progress but keep rosters
      Array.from(this.teams.values()).forEach((team) => {
        team.rosterLocked = false;
        team.m1Draft = undefined;
        team.m1DraftRevision = 1;
        team.m1Submission = undefined;
        team.m1Hints = [];
        team.m2Payload = undefined;
        team.m2Submission = undefined;
        team.m2Hints = [];
        team.judgeBonus = undefined;
        team.scoreOverrides = [];
      });
    }

    this.persist("event.reset", { clearTeams });

    eventBus.publish("event.state.changed", {
      state: "REGISTRATION",
      stateStartedAt: this.event.stateStartedAt,
      stateEndsAt: null,
    });
    eventBus.publish("leaderboard.updated", {});
  }

  getEvent(): EventRecord {
    return { ...this.event };
  }

  setEventState(nextState: EventState, durationMinutes?: number): { success: boolean; error?: string } {
    if (!canTransition(this.event.state, nextState)) {
      return { success: false, error: `Invalid state transition from ${this.event.state} to ${nextState}` };
    }

    const previousState = this.event.state;
    this.event.previousState = previousState;
    this.event.state = nextState;
    this.event.stateStartedAt = new Date();

    // Calculate duration
    const minutes = durationMinutes ?? getDefaultDurationMinutes(nextState);
    if (minutes) {
      const endsAt = new Date(Date.now() + minutes * 60 * 1000);
      this.event.stateEndsAt = endsAt;
    } else {
      this.event.stateEndsAt = null;
    }
    this.event.pausedAt = null;

    // Lock rosters if transitioning to MISSION_1
    if (nextState === "MISSION_1") {
      Array.from(this.teams.values()).forEach((team) => {
        team.rosterLocked = true;
      });
    }

    // Auto-generate M2 payloads if entering INCIDENT or MISSION_2
    if (nextState === "INCIDENT" || nextState === "MISSION_2") {
      Array.from(this.teams.values()).forEach((team) => {
        if (!team.m2Payload) {
          const traits = team.m1Submission
            ? team.m1Submission.score.traits
            : deriveTraits(team.m1Draft || { nodes: [], edges: [] });
          team.m2Payload = generateM2Payload(traits);
        }
      });
    }

    this.persist("event.state.changed", {
      state: this.event.state,
      stateStartedAt: this.event.stateStartedAt,
      stateEndsAt: this.event.stateEndsAt,
    });

    eventBus.publish("event.state.changed", {
      state: this.event.state,
      stateStartedAt: this.event.stateStartedAt,
      stateEndsAt: this.event.stateEndsAt,
    });

    return { success: true };
  }

  pauseEvent(): boolean {
    if (this.event.state === "PAUSED" || !this.event.stateEndsAt) return false;
    this.event.pausedAt = new Date();
    this.event.previousState = this.event.state;
    this.event.state = "PAUSED";

    this.persist("event.paused", { pausedAt: this.event.pausedAt });

    eventBus.publish("event.state.changed", {
      state: "PAUSED",
      pausedAt: this.event.pausedAt,
    });
    return true;
  }

  resumeEvent(): boolean {
    if (this.event.state !== "PAUSED" || !this.event.pausedAt || !this.event.previousState) return false;

    // Adjust stateEndsAt forward by the paused duration
    const pausedDurationMs = Date.now() - this.event.pausedAt.getTime();
    if (this.event.stateEndsAt) {
      this.event.stateEndsAt = new Date(this.event.stateEndsAt.getTime() + pausedDurationMs);
    }

    this.event.state = this.event.previousState;
    this.event.pausedAt = null;

    this.persist("event.resumed", {
      state: this.event.state,
      stateEndsAt: this.event.stateEndsAt,
    });

    eventBus.publish("event.state.changed", {
      state: this.event.state,
      stateEndsAt: this.event.stateEndsAt,
    });
    return true;
  }

  extendTimer(additionalMinutes: number): boolean {
    return this.adjustTimer(additionalMinutes).success;
  }

  adjustTimer(deltaMinutes: number): { success: boolean; stateEndsAt: Date | null; remainingSeconds: number } {
    if (!this.event.stateEndsAt) return { success: false, stateEndsAt: null, remainingSeconds: 0 };
    const now = Date.now();
    let newEndsAtMs = this.event.stateEndsAt.getTime() + deltaMinutes * 60 * 1000;
    // Clamping: give at least 5 seconds grace if reducing past current time
    if (newEndsAtMs < now + 5000) {
      newEndsAtMs = now + 5000;
    }
    this.event.stateEndsAt = new Date(newEndsAtMs);
    this.persist("event.timer.adjusted", { deltaMinutes, stateEndsAt: this.event.stateEndsAt });
    eventBus.publish("event.timer.changed", { stateEndsAt: this.event.stateEndsAt });
    const remainingSeconds = Math.max(0, Math.floor((newEndsAtMs - now) / 1000));
    return { success: true, stateEndsAt: this.event.stateEndsAt, remainingSeconds };
  }

  setRemainingTime(minutes: number): { success: boolean; stateEndsAt: Date | null; remainingSeconds: number } {
    const now = Date.now();
    const clampedMinutes = Math.max(0.1, minutes);
    const newEndsAtMs = now + Math.round(clampedMinutes * 60 * 1000);
    this.event.stateEndsAt = new Date(newEndsAtMs);
    this.persist("event.timer.set", { minutes: clampedMinutes, stateEndsAt: this.event.stateEndsAt });
    eventBus.publish("event.timer.changed", { stateEndsAt: this.event.stateEndsAt });
    const remainingSeconds = Math.max(0, Math.floor((newEndsAtMs - now) / 1000));
    return { success: true, stateEndsAt: this.event.stateEndsAt, remainingSeconds };
  }

  // Team Management
  createTeam(data: {
    name: string;
    contactPhone: string;
    participants: ParticipantData[];
    creationMethod?: "self" | "admin";
  }): { team: TeamRecord; sessionToken: string } {
    let code = generateTeamCode();
    while (this.codeIndex.has(code)) {
      code = generateTeamCode();
    }

    const teamId = `team-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const sessionToken = generateSessionToken();
    const tokenHash = hashToken(sessionToken);

    const teamRecord: TeamRecord = {
      id: teamId,
      name: data.name.trim(),
      code,
      contactPhone: data.contactPhone.trim(),
      status: "active",
      creationMethod: data.creationMethod || "self",
      participants: data.participants,
      createdAt: new Date(),
      rosterLocked: this.event.state !== "REGISTRATION",
      sessions: [{ tokenHash, lastSeenAt: new Date() }],
      m1DraftRevision: 1,
      m1Hints: [],
      m2Hints: [],
      scoreOverrides: [],
    };

    this.teams.set(teamId, teamRecord);
    this.codeIndex.set(code, teamId);
    this.sessionIndex.set(tokenHash, teamId);

    this.persist("team.created", { teamId, code, name: teamRecord.name });

    eventBus.publish("team.presence.changed", { teamCount: this.teams.size });

    return { team: teamRecord, sessionToken };
  }

  joinTeam(code: string, deviceLabel?: string): { team: TeamRecord; sessionToken: string } | null {
    const normalizedCode = code.trim().toUpperCase();
    const teamId = this.codeIndex.get(normalizedCode);
    if (!teamId) return null;

    const team = this.teams.get(teamId);
    if (!team || team.status !== "active") return null;

    const sessionToken = generateSessionToken();
    const tokenHash = hashToken(sessionToken);

    team.sessions.push({
      tokenHash,
      deviceLabel,
      lastSeenAt: new Date(),
    });
    this.sessionIndex.set(tokenHash, teamId);

    this.persist("team.joined", { teamId, deviceLabel });

    return { team, sessionToken };
  }

  getTeamByToken(token: string): TeamRecord | null {
    if (!token) return null;
    const tokenHash = hashToken(token);
    const teamId = this.sessionIndex.get(tokenHash);
    if (!teamId) return null;
    const team = this.teams.get(teamId);
    if (!team) return null;

    // Update presence
    const sess = team.sessions.find((s) => s.tokenHash === tokenHash);
    if (sess) sess.lastSeenAt = new Date();

    return team;
  }

  getTeamById(id: string): TeamRecord | null {
    return this.teams.get(id) || null;
  }

  getAllTeams(): TeamRecord[] {
    return Array.from(this.teams.values());
  }

  // Mission 1 Actions
  saveM1Draft(teamId: string, graph: ArchitectureGraph, revision: number): boolean {
    const team = this.teams.get(teamId);
    if (!team || team.m1Submission) return false;
    team.m1Draft = graph;
    team.m1DraftRevision = revision;
    this.persist("m1.draft.saved", { teamId, revision });
    return true;
  }

  requestHint(teamId: string, missionKey: "m1" | "m2", hintKey: string, penalty: number): boolean {
    const team = this.teams.get(teamId);
    if (!team) return false;

    if (missionKey === "m1") {
      if (team.m1Submission) return false;
      if (team.m1Hints.some((h) => h.key === hintKey)) return true;
      team.m1Hints.push({ key: hintKey, penalty, usedAt: new Date() });
    } else {
      if (team.m2Submission) return false;
      if (team.m2Hints.some((h) => h.key === hintKey)) return true;
      team.m2Hints.push({ key: hintKey, penalty, usedAt: new Date() });
    }

    this.persist("hint.requested", { teamId, missionKey, hintKey });
    return true;
  }

  submitM1(teamId: string, graph: ArchitectureGraph): { success: boolean; score?: M1ScoreBreakdown; error?: string } {
    const team = this.teams.get(teamId);
    if (!team) return { success: false, error: "Team not found" };
    if (team.m1Submission) return { success: true, score: team.m1Submission.score }; // Idempotent

    const valid = isMissionActive(this.event.state, "MISSION_1", this.event.stateEndsAt, this.event.pausedAt);
    if (!valid && this.event.state !== "M1_LOCKED") {
      return { success: false, error: "Mission 1 is not accepting submissions" };
    }

    const hintPenalty = team.m1Hints.reduce((sum, h) => sum + h.penalty, 0);
    const score = scoreM1(graph, hintPenalty);

    team.m1Submission = {
      graph,
      submittedAt: new Date(),
      score,
    };
    team.m1Draft = graph;

    // Pre-generate M2 payload for this team
    team.m2Payload = generateM2Payload(score.traits);

    this.persist("m1.submitted", { teamId, finalScore: score.finalScore });

    eventBus.publish("mission.submission.count", { mission: "m1" });
    return { success: true, score };
  }

  // Mission 2 Actions
  submitM2(
    teamId: string,
    actions: string[],
    reasoning: string
  ): { success: boolean; score?: M2ScoreBreakdown; error?: string } {
    const team = this.teams.get(teamId);
    if (!team) return { success: false, error: "Team not found" };
    if (team.m2Submission) return { success: true, score: team.m2Submission.score }; // Idempotent

    const valid = isMissionActive(this.event.state, "MISSION_2", this.event.stateEndsAt, this.event.pausedAt);
    if (!valid && this.event.state !== "M2_LOCKED") {
      return { success: false, error: "Mission 2 is not accepting submissions" };
    }

    const traits = team.m1Submission
      ? team.m1Submission.score.traits
      : deriveTraits(team.m1Draft || { nodes: [], edges: [] });

    const hintPenalty = team.m2Hints.reduce((sum, h) => sum + h.penalty, 0);
    const score = scoreM2(traits, actions, reasoning, hintPenalty);

    team.m2Submission = {
      actions,
      tokenSpend: score.tokenSpend,
      reasoning,
      submittedAt: new Date(),
      score,
    };

    this.persist("m2.submitted", { teamId, finalScore: score.finalScore });

    eventBus.publish("mission.submission.count", { mission: "m2" });
    eventBus.publish("leaderboard.updated", {});
    return { success: true, score };
  }

  // Finalists & Leaderboard Calculation
  getLeaderboard(includePii = false): any[] {
    const list = Array.from(this.teams.values()).map((t) => {
      const m1Score = t.m1Submission?.score.finalScore ?? 0;
      const m2Score = t.m2Submission?.score.finalScore ?? 0;
      const hintPenaltyTotal =
        t.m1Hints.reduce((sum, h) => sum + h.penalty, 0) +
        t.m2Hints.reduce((sum, h) => sum + h.penalty, 0);
      const judgeBonus = t.judgeBonus?.bonus ?? 0;
      const overrides = t.scoreOverrides.reduce((sum, o) => sum + o.delta, 0);

      const totalScore = m1Score + m2Score + judgeBonus + overrides;
      const m1SubmittedAt = t.m1Submission?.submittedAt ? new Date(t.m1Submission.submittedAt) : null;
      const m2SubmittedAt = t.m2Submission?.submittedAt ? new Date(t.m2Submission.submittedAt) : null;
      const latestSubmittedAt = m2SubmittedAt || m1SubmittedAt || null;

      const base: any = {
        id: t.id,
        name: t.name,
        code: t.code,
        status: t.status,
        m1Score,
        m2Score,
        judgeBonus,
        hintPenaltyTotal,
        totalScore,
        m1SubmittedAt,
        m2SubmittedAt,
        latestSubmittedAt,
        hasSubmittedM1: !!t.m1Submission,
        hasSubmittedM2: !!t.m2Submission,
      };

      if (includePii) {
        base.contactPhone = t.contactPhone;
        base.participants = t.participants;
      }

      return base;
    });

    list.sort((a, b) => {
      // 1. Total score (higher score ranks first)
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;

      // 2. TIE BREAKER: First / earlier submitted ones get higher rank!
      // In M2: team that submitted earlier wins the tie-break
      if (a.m2SubmittedAt && b.m2SubmittedAt) {
        const diff = a.m2SubmittedAt.getTime() - b.m2SubmittedAt.getTime();
        if (diff !== 0) return diff;
      }
      if (a.m2SubmittedAt && !b.m2SubmittedAt) return -1;
      if (!a.m2SubmittedAt && b.m2SubmittedAt) return 1;

      // In M1 (or if M2 times identical): team that submitted M1 earlier wins
      if (a.m1SubmittedAt && b.m1SubmittedAt) {
        const diff = a.m1SubmittedAt.getTime() - b.m1SubmittedAt.getTime();
        if (diff !== 0) return diff;
      }
      if (a.m1SubmittedAt && !b.m1SubmittedAt) return -1;
      if (!a.m1SubmittedAt && b.m1SubmittedAt) return 1;

      // 3. Fewer hint penalties
      if (a.hintPenaltyTotal !== b.hintPenaltyTotal) return a.hintPenaltyTotal - b.hintPenaltyTotal;

      // 4. M2 breakdown score
      if (b.m2Score !== a.m2Score) return b.m2Score - a.m2Score;

      return 0;
    });

    return list.map((item, idx, arr) => {
      const prev = arr[idx - 1];
      const next = arr[idx + 1];
      const isTiedScore = !!(
        (prev && prev.totalScore === item.totalScore && item.totalScore > 0) ||
        (next && next.totalScore === item.totalScore && item.totalScore > 0)
      );
      const isTieBreakerWinner = !!(
        next &&
        next.totalScore === item.totalScore &&
        item.totalScore > 0
      );

      return {
        ...item,
        rank: idx + 1,
        isFinalist: idx < (this.event.config.maxFinalists || 3),
        isTiedScore,
        isTieBreakerWinner,
      };
    });
  }

  getFinalists(count = 3): any[] {
    const lb = this.getLeaderboard(false);
    return lb.slice(0, count);
  }

  awardJudgeBonus(teamId: string, judgeId: string, bonus: number, rubric: any): boolean {
    const team = this.teams.get(teamId);
    if (!team) return false;
    const clampedBonus = Math.min(5, Math.max(0, bonus));
    team.judgeBonus = {
      bonus: clampedBonus,
      judgeId,
      rubric,
      awardedAt: new Date(),
    };
    this.persist("judge.bonus.awarded", { teamId, bonus: clampedBonus });
    eventBus.publish("leaderboard.updated", {});
    return true;
  }

  overrideScore(teamId: string, adminId: string, delta: number, reason: string): boolean {
    const team = this.teams.get(teamId);
    if (!team || !reason.trim()) return false;
    team.scoreOverrides.push({
      delta,
      reason: reason.trim(),
      adminId,
      createdAt: new Date(),
    });
    this.persist("score.override.added", { teamId, delta, reason });
    eventBus.publish("leaderboard.updated", {});
    return true;
  }

  disqualifyTeam(teamId: string, adminId: string, reason: string): boolean {
    const team = this.teams.get(teamId);
    if (!team) return false;
    team.status = "disqualified";
    this.persist("team.disqualified", { teamId, reason });
    eventBus.publish("audit.event", {
      type: "team.disqualified",
      teamId,
      adminId,
      reason,
      at: new Date().toISOString(),
    });
    return true;
  }

  restoreTeam(teamId: string, adminId: string, reason: string): boolean {
    const team = this.teams.get(teamId);
    if (!team || team.status !== "disqualified") return false;
    team.status = "active";
    this.persist("team.restored", { teamId, reason });
    eventBus.publish("audit.event", {
      type: "team.restored",
      teamId,
      adminId,
      reason,
      at: new Date().toISOString(),
    });
    return true;
  }

  exportStateJson(): any {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      event: this.event,
      teams: Array.from(this.teams.values()),
    };
  }

  importStateJson(snapshot: any): boolean {
    if (!snapshot || !snapshot.event) return false;
    persistStateToDisk(snapshot);
    this.loadSnapshot();
    eventBus.publish("event.state.changed", {
      state: this.event.state,
      stateStartedAt: this.event.stateStartedAt,
      stateEndsAt: this.event.stateEndsAt,
    });
    eventBus.publish("leaderboard.updated", {});
    return true;
  }
}

// Global singleton event service (survives Next.js module reloads and route chunk evaluations)
const globalForEventStore = globalThis as unknown as {
  eventStore: EventStore | undefined;
};

if (globalForEventStore.eventStore && typeof (globalForEventStore.eventStore as any).resetEvent !== "function") {
  Object.setPrototypeOf(globalForEventStore.eventStore, EventStore.prototype);
}

export const eventStore = globalForEventStore.eventStore ?? new EventStore();
globalForEventStore.eventStore = eventStore;
