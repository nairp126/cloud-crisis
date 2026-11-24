import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import {
  persistStateToDisk,
  loadStateFromDisk,
  appendWalEntry,
  SerializedState,
  getWalFile,
} from "@/lib/services/persistence";
import { EventStore } from "@/lib/services/event-service";

const TEST_DATA_DIR = path.join(process.cwd(), "test-data");

describe("Durable Persistence & Zero Data Loss Recovery", () => {
  const originalDataDir = process.env.DATA_DIR;

  beforeEach(() => {
    process.env.DATA_DIR = TEST_DATA_DIR;
    if (fs.existsSync(TEST_DATA_DIR)) {
      fs.rmSync(TEST_DATA_DIR, { recursive: true, force: true });
    }
  });

  afterEach(() => {
    if (fs.existsSync(TEST_DATA_DIR)) {
      fs.rmSync(TEST_DATA_DIR, { recursive: true, force: true });
    }
    process.env.DATA_DIR = originalDataDir;
  });

  it("persists state to disk and loads it back accurately", () => {
    const mockState: SerializedState = {
      version: 1,
      savedAt: new Date().toISOString(),
      event: {
        id: "event-test-1",
        name: "Test Event",
        slug: "test-event",
        state: "MISSION_1",
        stateStartedAt: new Date().toISOString(),
        stateEndsAt: new Date(Date.now() + 600000).toISOString(),
        pausedAt: null,
        config: { maxFinalists: 3 },
        createdAt: new Date().toISOString(),
      },
      teams: [
        {
          id: "team-123",
          name: "Test Builders",
          code: "CRYSIS-999",
          contactPhone: "+91 9876543210",
          status: "active",
          creationMethod: "self",
          participants: [
            { name: "Alice", sapId: "SAP1", year: "3", batch: "A", isContact: true },
          ],
          createdAt: new Date().toISOString(),
          rosterLocked: true,
          sessions: [{ tokenHash: "hash-xyz", lastSeenAt: new Date().toISOString() }],
          m1DraftRevision: 1,
          m1Hints: [],
          m2Hints: [],
          scoreOverrides: [],
        },
      ],
    };

    const saved = persistStateToDisk(mockState);
    expect(saved).toBe(true);

    const loaded = loadStateFromDisk();
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(1);
    expect(loaded?.event.name).toBe("Test Event");
    expect(loaded?.teams.length).toBe(1);
    expect(loaded?.teams[0].code).toBe("CRYSIS-999");
  });

  it("appends atomic WAL audit entries without corruption", () => {
    appendWalEntry("team.created", { teamId: "t1", name: "Team 1" });
    appendWalEntry("phase.changed", { state: "MISSION_1" });
    appendWalEntry("m1.submitted", { teamId: "t1", score: 45 });

    const walFile = getWalFile();
    expect(fs.existsSync(walFile)).toBe(true);
    const content = fs.readFileSync(walFile, "utf-8");
    const lines = content.trim().split("\n");
    expect(lines.length).toBe(3);

    const entry1 = JSON.parse(lines[0]);
    expect(entry1.type).toBe("team.created");
    expect(entry1.payload.name).toBe("Team 1");

    const entry3 = JSON.parse(lines[2]);
    expect(entry3.type).toBe("m1.submitted");
    expect(entry3.payload.score).toBe(45);
  });

  it("simulates complete server crash and rehydrates state into a new EventStore instance", () => {
    // 1. First server session: setup state
    const server1 = new EventStore();
    const { team, sessionToken } = server1.createTeam({
      name: "Resilient Racers",
      contactPhone: "+91 8888888888",
      participants: [
        { name: "Dave", sapId: "SAP99", year: "4", batch: "B", isContact: true },
        { name: "Eve", sapId: "SAP100", year: "4", batch: "B" },
      ],
    });

    // Advance phases through state machine: REGISTRATION -> LOBBY -> MISSION_1
    server1.setEventState("LOBBY");
    const m1Res = server1.setEventState("MISSION_1", 13);
    expect(m1Res.success).toBe(true);

    // Submit M1 architecture
    const m1Sub = server1.submitM1(team.id, {
      nodes: [
        { id: "1", data: { serviceId: "ec2", label: "EC2" } },
        { id: "2", data: { serviceId: "s3", label: "S3" } },
        { id: "3", data: { serviceId: "rds", label: "RDS" } },
      ],
      edges: [
        { id: "e1", source: "1", target: "2" },
        { id: "e2", source: "1", target: "3" },
      ],
    });
    expect(m1Sub.success).toBe(true);

    // Advance phases: MISSION_1 -> M1_LOCKED -> INCIDENT -> MISSION_2
    server1.setEventState("M1_LOCKED");
    server1.setEventState("INCIDENT");
    const m2Res = server1.setEventState("MISSION_2", 10);
    expect(m2Res.success).toBe(true);

    const m2Sub = server1.submitM2(
      team.id,
      ["autoscale", "cdn", "monitoring"],
      "Mitigate database and compute bottleneck with auto-scaling and CDN caching."
    );
    expect(m2Sub.success).toBe(true);

    // Save snapshot to disk
    const exported = server1.exportStateJson();
    persistStateToDisk(exported);

    // 2. Simulate server restart: create completely new server instance (server2)
    const server2 = new EventStore();
    const imported = server2.importStateJson(loadStateFromDisk());
    expect(imported).toBe(true);

    // 3. Verify server2 has 100% data fidelity
    const restoredTeam = server2.getTeamById(team.id);
    expect(restoredTeam).not.toBeNull();
    expect(restoredTeam?.name).toBe("Resilient Racers");
    expect(restoredTeam?.code).toBe(team.code);
    expect(restoredTeam?.participants.length).toBe(2);

    // Session token lookup works across reboots
    const byToken = server2.getTeamByToken(sessionToken);
    expect(byToken?.id).toBe(team.id);

    // Submissions and scores intact
    expect(restoredTeam?.m1Submission).toBeDefined();
    expect(restoredTeam?.m1Submission?.score.finalScore).toBeGreaterThan(0);
    expect(restoredTeam?.m2Submission).toBeDefined();
    expect(restoredTeam?.m2Submission?.score.finalScore).toBeGreaterThan(0);

    // Event state is intact
    const event = server2.getEvent();
    expect(event.state).toBe("MISSION_2");
    expect(event.stateEndsAt).not.toBeNull();

    // Leaderboard calculation works
    const leaderboard = server2.getLeaderboard();
    expect(leaderboard.length).toBe(1);
    expect(leaderboard[0].id).toBe(team.id);
    expect(leaderboard[0].totalScore).toBeGreaterThan(0);
  });
});
