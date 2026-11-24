import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";
import { getTeamToken } from "@/lib/team-auth";
import { deriveTraits } from "@/lib/scoring/traits";
import { generateM2Payload } from "@/lib/scoring/m2-payload";

export async function GET(req: NextRequest) {
  try {
    const token = getTeamToken(req);
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const team = eventStore.getTeamByToken(token);
    if (!team) return NextResponse.json({ error: "Session invalid" }, { status: 401 });

    const event = eventStore.getEvent();
    if (event.state !== "INCIDENT" && event.state !== "MISSION_2" && event.state !== "M2_LOCKED" && event.state !== "FINALS" && event.state !== "RESULTS") {
      return NextResponse.json({ error: "Incident briefing is not currently active" }, { status: 403 });
    }

    if (!team.m2Payload) {
      const traits = team.m1Submission
        ? team.m1Submission.score.traits
        : deriveTraits(team.m1Draft || { nodes: [], edges: [] });
      team.m2Payload = generateM2Payload(traits);
    }

    return NextResponse.json({
      success: true,
      payload: team.m2Payload,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to get incident payload" }, { status: 500 });
  }
}
