import { NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";
import { computeRemainingSeconds } from "@/lib/timer";

export const dynamic = "force-dynamic";

export async function GET() {
  const event = eventStore.getEvent();
  const remainingSeconds = computeRemainingSeconds(event.stateEndsAt, event.pausedAt);

  // Strictly PII-free leaderboard (no phone, no SAP IDs)
  const fullLeaderboard = eventStore.getLeaderboard(false);

  // Submissions progress metrics
  const m1SubmittedCount = fullLeaderboard.filter((t) => t.hasSubmittedM1).length;
  const m2SubmittedCount = fullLeaderboard.filter((t) => t.hasSubmittedM2).length;

  // Safe team summaries for display ticker and progress indicators
  const teamsSummary = fullLeaderboard.map((t) => ({
    id: t.id,
    name: t.name,
    code: t.code,
    status: t.status,
    hasSubmittedM1: t.hasSubmittedM1,
    hasSubmittedM2: t.hasSubmittedM2,
    totalScore: t.totalScore,
    rank: t.rank,
    m1SubmittedAt: t.m1SubmittedAt,
    m2SubmittedAt: t.m2SubmittedAt,
    isTiedScore: t.isTiedScore,
    isTieBreakerWinner: t.isTieBreakerWinner,
  }));

  // Top 5 or finalists depending on configuration
  const topTeams = fullLeaderboard.slice(0, 5).map((t) => ({
    rank: t.rank,
    id: t.id,
    name: t.name,
    code: t.code,
    totalScore: t.totalScore,
    m1Score: t.m1Score,
    m2Score: t.m2Score,
    judgeBonus: t.judgeBonus,
    m1SubmittedAt: t.m1SubmittedAt,
    m2SubmittedAt: t.m2SubmittedAt,
    isTiedScore: t.isTiedScore,
    isTieBreakerWinner: t.isTieBreakerWinner,
  }));

  const finalists = eventStore.getFinalists(3).map((f) => ({
    rank: f.rank,
    name: f.name,
    code: f.code,
    totalScore: f.totalScore,
    m1Score: f.m1Score,
    m2Score: f.m2Score,
    judgeBonus: f.judgeBonus,
  }));

  // Total planned duration in seconds for the active state
  let totalDurationSeconds = 0;
  if (event.stateStartedAt && event.stateEndsAt) {
    totalDurationSeconds = Math.max(
      0,
      Math.floor((new Date(event.stateEndsAt).getTime() - new Date(event.stateStartedAt).getTime()) / 1000)
    );
  }

  return NextResponse.json({
    event: {
      name: event.name,
      state: event.state,
      isPaused: event.state === "PAUSED",
      stateStartedAt: event.stateStartedAt,
      stateEndsAt: event.stateEndsAt,
      remainingSeconds,
      totalDurationSeconds,
      connectedTeamCount: fullLeaderboard.length,
      m1SubmittedCount,
      m2SubmittedCount,
    },
    teams: teamsSummary,
    topTeams,
    finalists,
  });
}
