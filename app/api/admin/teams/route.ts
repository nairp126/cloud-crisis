import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";
import { verifyRoleToken, getRoleToken } from "@/lib/admin-auth";

export async function GET(req: NextRequest) {
  const token = getRoleToken(req);
  const role = verifyRoleToken(token || "");
  if (role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  // Admin gets full details including contact phone & members
  const teams = eventStore.getLeaderboard(true);
  return NextResponse.json({ teams });
}

export async function POST(req: NextRequest) {
  const token = getRoleToken(req);
  const role = verifyRoleToken(token || "");
  if (role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { action, teamId, delta, reason } = body;

    if (action === "override_score") {
      if (!teamId || typeof delta !== "number" || !reason || !reason.trim()) {
        return NextResponse.json(
          { error: "teamId, delta, and a mandatory reason are required for score override" },
          { status: 400 }
        );
      }

      const applied = eventStore.overrideScore(teamId, "admin-user", delta, reason);
      if (!applied) {
        return NextResponse.json({ error: "Team not found or invalid override" }, { status: 400 });
      }

      return NextResponse.json({ success: true, message: "Score override recorded in audit log" });
    }

    if (action === "disqualify") {
      if (!teamId || !reason || !reason.trim()) {
        return NextResponse.json(
          { error: "teamId and a non-empty reason are required for disqualify" },
          { status: 400 }
        );
      }

      const applied = eventStore.disqualifyTeam(teamId, "admin-user", reason);
      if (!applied) {
        return NextResponse.json(
          { error: "Team not found or already disqualified" },
          { status: 400 }
        );
      }

      return NextResponse.json({ success: true, message: "Team disqualified" });
    }

    if (action === "restore") {
      if (!teamId || !reason || !reason.trim()) {
        return NextResponse.json(
          { error: "teamId and a non-empty reason are required for restore" },
          { status: 400 }
        );
      }

      const applied = eventStore.restoreTeam(teamId, "admin-user", reason);
      if (!applied) {
        return NextResponse.json(
          { error: "Team not found or not disqualified" },
          { status: 400 }
        );
      }

      return NextResponse.json({ success: true, message: "Team restored to active" });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Operation failed" }, { status: 500 });
  }
}
