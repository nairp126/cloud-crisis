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
    const { graph, revision } = body;

    if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
      return NextResponse.json({ error: "Invalid architecture graph" }, { status: 400 });
    }

    const saved = eventStore.saveM1Draft(team.id, graph, revision || team.m1DraftRevision + 1);
    return NextResponse.json({ success: saved });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to save draft" }, { status: 500 });
  }
}
