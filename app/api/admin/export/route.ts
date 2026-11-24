import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";
import { verifyRoleToken, getRoleToken } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  const token = getRoleToken(req);
  const role = verifyRoleToken(token || "");
  if (role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const teams = eventStore.getAllTeams();
  const leaderboard = eventStore.getLeaderboard(true);
  const rankMap = new Map(leaderboard.map((l) => [l.id, l.rank]));

  // Build CSV content
  const headers = [
    "Rank",
    "Team Name",
    "Team Code",
    "Status",
    "Contact Phone",
    "Member Names",
    "Member SAP IDs",
    "M1 Score",
    "M1 Hints Penalty",
    "M2 Score",
    "M2 Hints Penalty",
    "Judge Bonus",
    "Score Overrides",
    "Final Total Score",
    "M1 Submitted At",
    "M2 Submitted At",
  ];

  const rows = teams.map((team) => {
    const rank = rankMap.get(team.id) || "-";
    const memberNames = team.participants.map((p) => p.name).join(" | ");
    const memberSaps = team.participants.map((p) => p.sapId).join(" | ");
    const m1Score = team.m1Submission?.score.finalScore ?? 0;
    const m1HintsPenalty = team.m1Hints.reduce((sum, h) => sum + h.penalty, 0);
    const m2Score = team.m2Submission?.score.finalScore ?? 0;
    const m2HintsPenalty = team.m2Hints.reduce((sum, h) => sum + h.penalty, 0);
    const judgeBonus = team.judgeBonus?.bonus ?? 0;
    const overrides = team.scoreOverrides.reduce((sum, o) => sum + o.delta, 0);
    const total = m1Score + m2Score + judgeBonus + overrides;

    return [
      rank,
      `"${team.name.replace(/"/g, '""')}"`,
      team.code,
      team.status,
      `"${team.contactPhone}"`,
      `"${memberNames.replace(/"/g, '""')}"`,
      `"${memberSaps.replace(/"/g, '""')}"`,
      m1Score,
      m1HintsPenalty,
      m2Score,
      m2HintsPenalty,
      judgeBonus,
      overrides,
      total,
      team.m1Submission?.submittedAt ? new Date(team.m1Submission.submittedAt).toISOString() : "",
      team.m2Submission?.submittedAt ? new Date(team.m2Submission.submittedAt).toISOString() : "",
    ].join(",");
  });

  const csv = [headers.join(","), ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cloud_crisis_results_${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
