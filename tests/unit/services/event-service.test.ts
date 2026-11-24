import { describe, it, expect, beforeEach } from "vitest";
import { eventStore } from "../../../lib/services/event-service";
import { verifyRoleToken, createRoleToken } from "../../../lib/admin-auth";
import { getGameRouteForState } from "../../../lib/client/api";

describe("Event Store & Service", () => {
  it("creates a team and returns session token", () => {
    const { team, sessionToken } = eventStore.createTeam({
      name: "Cloud Titans",
      contactPhone: "+91 9876543210",
      participants: [
        { name: "Alice", sapId: "SAP1001", year: "3", batch: "A", isContact: true },
        { name: "Bob", sapId: "SAP1002", year: "3", batch: "A" },
      ],
    });

    expect(team.name).toBe("Cloud Titans");
    expect(team.code).toBeDefined();
    expect(sessionToken).toBeDefined();

    // Verify lookup by token
    const fetched = eventStore.getTeamByToken(sessionToken);
    expect(fetched?.id).toBe(team.id);
  });

  it("joins a team using unique code", () => {
    const { team } = eventStore.createTeam({
      name: "Apex Builders",
      contactPhone: "+91 9999999999",
      participants: [{ name: "Charlie", sapId: "SAP1003", year: "2", batch: "B" }],
    });

    const joinResult = eventStore.joinTeam(team.code);
    expect(joinResult).not.toBeNull();
    expect(joinResult?.team.id).toBe(team.id);
  });

  it("enforces state transitions and timer computation", () => {
    const initial = eventStore.getEvent();
    expect(initial.state).toBe("REGISTRATION");

    // Transition to LOBBY
    const res1 = eventStore.setEventState("LOBBY");
    expect(res1.success).toBe(true);

    // Transition to MISSION_1
    const res2 = eventStore.setEventState("MISSION_1", 13);
    expect(res2.success).toBe(true);
    const m1Event = eventStore.getEvent();
    expect(m1Event.stateEndsAt).not.toBeNull();

    // Pause event
    const paused = eventStore.pauseEvent();
    expect(paused).toBe(true);
    expect(eventStore.getEvent().state).toBe("PAUSED");

    // Resume event
    const resumed = eventStore.resumeEvent();
    expect(resumed).toBe(true);
    expect(eventStore.getEvent().state).toBe("MISSION_1");
  });

  it("handles M1 submission and deterministic leaderboard ranking", () => {
    const { team } = eventStore.createTeam({
      name: "Delta Force",
      contactPhone: "+91 8888888888",
      participants: [{ name: "David", sapId: "SAP1004", year: "4", batch: "C" }],
    });

    // Request hint
    eventStore.requestHint(team.id, "m1", "hint-1", 2);

    // Submit M1
    const submitRes = eventStore.submitM1(team.id, {
      nodes: [
        { id: "1", data: { serviceId: "ec2", label: "EC2" } },
        { id: "2", data: { serviceId: "rds", label: "RDS" } },
      ],
      edges: [{ id: "e1", source: "1", target: "2" }],
    });

    expect(submitRes.success).toBe(true);
    expect(submitRes.score).toBeDefined();
    expect(submitRes.score?.hintPenalty).toBe(2);

    // Ensure M2 payload was deterministically pre-generated
    const updatedTeam = eventStore.getTeamById(team.id);
    expect(updatedTeam?.m2Payload).toBeDefined();

    // Test leaderboard without PII
    const lb = eventStore.getLeaderboard(false);
    expect(lb.length).toBeGreaterThan(0);
    const entry = lb.find((e) => e.id === team.id);
    expect(entry).toBeDefined();
    expect(entry.contactPhone).toBeUndefined(); // PII safe!
    expect(entry.participants).toBeUndefined(); // PII safe!
  });

  it("disqualifies and restores a team", () => {
    const { team } = eventStore.createTeam({
      name: "Rule Breakers",
      contactPhone: "+91 8888888888",
      participants: [{ name: "Dave", sapId: "SAP2001", year: "1", batch: "C" }],
    });

    const disq = eventStore.disqualifyTeam(team.id, "admin-1", "Unauthorized tool usage");
    expect(disq).toBe(true);
    expect(eventStore.getTeamById(team.id)?.status).toBe("disqualified");

    const rest = eventStore.restoreTeam(team.id, "admin-1", "False alarm");
    expect(rest).toBe(true);
    expect(eventStore.getTeamById(team.id)?.status).toBe("active");
  });

  it("safely rejects malformed role tokens without throwing timingSafeEqual errors", () => {
    expect(verifyRoleToken("")).toBeNull();
    expect(verifyRoleToken("invalid")).toBeNull();
    expect(verifyRoleToken("admin:123:short")).toBeNull();
    expect(verifyRoleToken("admin:123:not-a-valid-hex-length-signature")).toBeNull();

    // Valid token works
    const validAdmin = createRoleToken("admin");
    expect(verifyRoleToken(validAdmin)).toBe("admin");

    const validJudge = createRoleToken("judge");
    expect(verifyRoleToken(validJudge)).toBe("judge");
  });

  it("allows a team with unsubmitted M1 to receive adaptive incident and submit M2", () => {
    const { team } = eventStore.createTeam({
      name: "Late Registrants",
      contactPhone: "+91 7777777777",
      participants: [{ name: "Eve", sapId: "SAP999", year: "2", batch: "A" }],
    });

    // Event transitions to INCIDENT and MISSION_2
    eventStore.setEventState("M1_LOCKED");
    eventStore.setEventState("INCIDENT");

    const fetchedTeam = eventStore.getTeamById(team.id);
    expect(fetchedTeam?.m2Payload).toBeDefined();
    expect(fetchedTeam?.m2Payload?.evidence.length).toBeGreaterThan(0);

    // Team submits M2
    eventStore.setEventState("MISSION_2", 10);
    const m2Res = eventStore.submitM2(
      team.id,
      ["autoscale", "cdn"],
      "Mitigating critical compute and CDN bottleneck."
    );
    expect(m2Res.success).toBe(true);
    expect(m2Res.score?.finalScore).toBeGreaterThan(0);
  });

  it("maps game states to correct routes reliably", () => {
    expect(getGameRouteForState("LOBBY")).toBe("/lobby");
    expect(getGameRouteForState("MISSION_1", false)).toBe("/game/build");
    expect(getGameRouteForState("MISSION_1", true)).toBe("/game/locked");
    expect(getGameRouteForState("M1_LOCKED")).toBe("/game/locked");
    expect(getGameRouteForState("INCIDENT")).toBe("/game/incident");
    expect(getGameRouteForState("MISSION_2", false, false)).toBe("/game/break");
    expect(getGameRouteForState("MISSION_2", false, true)).toBe("/game/finals");
    expect(getGameRouteForState("M2_LOCKED")).toBe("/game/finals");
    expect(getGameRouteForState("FINALS")).toBe("/game/finals");
    expect(getGameRouteForState("RESULTS")).toBe("/results");
  });
});
