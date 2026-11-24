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

    if (action === "bulk_create") {
      const inputTeams = body.teams;
      if (!Array.isArray(inputTeams) || inputTeams.length === 0) {
        return NextResponse.json({ error: "teams array is required" }, { status: 400 });
      }

      const createdList = [];
      for (const t of inputTeams) {
        if (!t.name || !t.name.trim()) continue;
        const contactPhone = (t.contactPhone || "+91 0000000000").trim();
        const participants =
          Array.isArray(t.participants) && t.participants.length > 0
            ? t.participants
            : [{ name: "Team Captain", sapId: "TBD", year: "3", batch: "A", isContact: true }];

        const { team, sessionToken } = eventStore.createTeam({
          name: t.name.trim(),
          contactPhone,
          participants,
          creationMethod: "admin",
        });

        createdList.push({
          id: team.id,
          name: team.name,
          code: team.code,
          contactPhone: team.contactPhone,
          participants: team.participants,
          sessionToken,
        });
      }

      return NextResponse.json({
        success: true,
        message: `Successfully registered ${createdList.length} teams.`,
        teams: createdList,
      });
    }

    if (action === "quick_generate") {
      const count = Math.min(100, Math.max(1, parseInt(body.count, 10) || 10));
      const prefix = (body.prefix || "Team").trim();

      const createdList = [];
      for (let i = 1; i <= count; i++) {
        const teamName = `${prefix} ${i.toString().padStart(2, "0")}`;
        const { team, sessionToken } = eventStore.createTeam({
          name: teamName,
          contactPhone: "+91 0000000000",
          participants: [
            { name: "Participant 1", sapId: "TBD", year: "3", batch: "A", isContact: true },
          ],
          creationMethod: "admin",
        });

        createdList.push({
          id: team.id,
          name: team.name,
          code: team.code,
          sessionToken,
        });
      }

      return NextResponse.json({
        success: true,
        message: `Generated ${createdList.length} pre-created teams.`,
        teams: createdList,
      });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Operation failed" }, { status: 500 });
  }
}
