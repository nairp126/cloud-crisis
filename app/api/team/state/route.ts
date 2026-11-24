import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";
import { computeRemainingSeconds } from "@/lib/timer";
import { getTeamToken } from "@/lib/team-auth";

export async function GET(req: NextRequest) {
  try {
    const token = getTeamToken(req);

    if (!token) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const team = eventStore.getTeamByToken(token);
    if (!team) {
      return NextResponse.json({ authenticated: false, error: "Session expired or invalid" }, { status: 401 });
    }

    const event = eventStore.getEvent();
    const remainingSeconds = computeRemainingSeconds(event.stateEndsAt, event.pausedAt);

    return NextResponse.json({
      authenticated: true,
      event: {
        id: event.id,
        name: event.name,
        state: event.state,
        stateStartedAt: event.stateStartedAt,
        stateEndsAt: event.stateEndsAt,
        isPaused: event.state === "PAUSED",
        remainingSeconds,
        serverTime: new Date().toISOString(),
      },
      team: {
        id: team.id,
        name: team.name,
        code: team.code,
        status: team.status,
        rosterLocked: team.rosterLocked,
        participants: team.participants,
        // Game progress
        m1Draft: team.m1Draft || null,
        m1DraftRevision: team.m1DraftRevision,
        hasSubmittedM1: !!team.m1Submission,
        m1Submission: team.m1Submission
          ? {
              submittedAt: team.m1Submission.submittedAt,
              finalScore: team.m1Submission.score.finalScore,
            }
          : null,
        m1Hints: team.m1Hints.map((h) => ({ key: h.key, penalty: h.penalty })),
        hasSubmittedM2: !!team.m2Submission,
        m2Submission: team.m2Submission
          ? {
              submittedAt: team.m2Submission.submittedAt,
              tokenSpend: team.m2Submission.tokenSpend,
              finalScore: team.m2Submission.score.finalScore,
            }
          : null,
        m2Hints: team.m2Hints.map((h) => ({ key: h.key, penalty: h.penalty })),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to get state" }, { status: 500 });
  }
}
