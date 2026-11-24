import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";
import { getTeamToken } from "@/lib/team-auth";

export async function POST(req: NextRequest) {
  try {
    const token = getTeamToken(req);
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const team = eventStore.getTeamByToken(token);
    if (!team) return NextResponse.json({ error: "Session invalid" }, { status: 401 });

    const body = await req.json();
    const { actions, reasoning } = body;

    if (!Array.isArray(actions)) {
      return NextResponse.json({ error: "Actions array is required" }, { status: 400 });
    }

    if (!reasoning || typeof reasoning !== "string" || reasoning.trim().length < 10) {
      return NextResponse.json(
        { error: "Reasoning response is required (at least 10 characters explaining cause and mitigation)" },
        { status: 400 }
      );
    }

    if (reasoning.length > 500) {
      return NextResponse.json(
        { error: "Reasoning must be 500 characters or fewer" },
        { status: 400 }
      );
    }

    const result = eventStore.submitM2(team.id, actions, reasoning);
    if (!result.success) {
      return NextResponse.json({ error: result.error || "Submission failed" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: "Mission 2 response submitted successfully",
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to submit M2" }, { status: 500 });
  }
}
