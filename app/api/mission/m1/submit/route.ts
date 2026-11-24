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
    const { graph } = body;

    if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
      return NextResponse.json({ error: "Invalid architecture graph" }, { status: 400 });
    }

    const result = eventStore.submitM1(team.id, graph);
    if (!result.success) {
      return NextResponse.json({ error: result.error || "Submission failed" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: "Mission 1 architecture submitted successfully",
      // Score details kept internal/locked until configured reveal per PRD
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to submit M1" }, { status: 500 });
  }
}
