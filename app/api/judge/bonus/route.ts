import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";
import { verifyRoleToken, getRoleToken } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  const token = getRoleToken(req);
  const role = verifyRoleToken(token || "");
  if (role !== "judge" && role !== "admin") {
    return NextResponse.json({ error: "Unauthorized. Judge or Admin role required." }, { status: 403 });
  }

  // Get finalists and their submission packets
  const finalists = eventStore.getFinalists(3).map((f) => {
    const team = eventStore.getTeamById(f.id);
    return {
      ...f,
      m1Graph: team?.m1Submission?.graph || null,
      m1ScoreBreakdown: team?.m1Submission?.score || null,
      m2Payload: team?.m2Payload || null,
      m2Submission: team?.m2Submission || null,
      currentBonus: team?.judgeBonus?.bonus || 0,
    };
  });

  return NextResponse.json({ finalists });
}

export async function POST(req: NextRequest) {
  const token = getRoleToken(req);
  const role = verifyRoleToken(token || "");
  if (role !== "judge" && role !== "admin") {
    return NextResponse.json({ error: "Unauthorized. Judge or Admin role required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { teamId, bonus, rubric } = body;

    if (!teamId || typeof bonus !== "number" || bonus < 0 || bonus > 5) {
      return NextResponse.json({ error: "Valid teamId and bonus between 0 and 5 required" }, { status: 400 });
    }

    // Verify team is among the finalists
    const finalists = eventStore.getFinalists(3);
    const isFinalist = finalists.some((f) => f.id === teamId);
    if (!isFinalist) {
      return NextResponse.json({ error: "Bonus can only be awarded to validated finalists" }, { status: 403 });
    }

    const awarded = eventStore.awardJudgeBonus(teamId, role, bonus, rubric || {});
    if (!awarded) {
      return NextResponse.json({ error: "Failed to award bonus" }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: `Awarded ${bonus} bonus points to team` });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to award bonus" }, { status: 500 });
  }
}
