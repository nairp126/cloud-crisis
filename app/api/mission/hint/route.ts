import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";
import { getTeamToken } from "@/lib/team-auth";

const HINT_DEFINITIONS: Record<string, { mission: "m1" | "m2"; penalty: number; text: string }> = {
  "m1-hint-1": {
    mission: "m1",
    penalty: 2,
    text: "Think about where uploaded images and static content should live rather than keeping them on raw compute instances.",
  },
  "m1-hint-2": {
    mission: "m1",
    penalty: 3,
    text: "What managed service helps distribute incoming user requests evenly across multiple backend instances when traffic spikes?",
  },
  "m1-hint-3": {
    mission: "m1",
    penalty: 4,
    text: "How will your operations team know what is failing in production? Observability requires active metrics and logging.",
  },
  "m2-hint-1": {
    mission: "m2",
    penalty: 2,
    text: "Review the evidence panel closely: which specific tier (compute, CDN, or database) is closest to 100% saturation?",
  },
  "m2-hint-2": {
    mission: "m2",
    penalty: 3,
    text: "You cannot buy everything with 10 Cloud Tokens. Prioritize the highest-severity failure first.",
  },
  "m2-hint-3": {
    mission: "m2",
    penalty: 4,
    text: "Static content caching and application compute do not always need the same fix.",
  },
};

// Sequential prerequisite map: hintKey -> required prior hint key (or null if first in sequence)
const HINT_PREREQUISITES: Record<string, string | null> = {
  "m1-hint-1": null,
  "m1-hint-2": "m1-hint-1",
  "m1-hint-3": "m1-hint-2",
  "m2-hint-1": null,
  "m2-hint-2": "m2-hint-1",
  "m2-hint-3": "m2-hint-2",
};

export async function POST(req: NextRequest) {
  try {
    const token = getTeamToken(req);
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const team = eventStore.getTeamByToken(token);
    if (!team) return NextResponse.json({ error: "Session invalid" }, { status: 401 });

    const body = await req.json();
    const { hintKey } = body;

    const def = HINT_DEFINITIONS[hintKey];
    if (!def) {
      return NextResponse.json({ error: "Unknown hint key" }, { status: 400 });
    }

    // Sequential unlock enforcement
    const prerequisite = HINT_PREREQUISITES[hintKey];
    if (prerequisite !== null && prerequisite !== undefined) {
      const usedHints = def.mission === "m1" ? team.m1Hints : team.m2Hints;
      const prerequisiteUsed = usedHints.some((h) => h.key === prerequisite);
      if (!prerequisiteUsed) {
        // Extract the prerequisite hint number for a human-readable message
        const prereqNumber = prerequisite.split("-hint-")[1];
        const missionPrefix = def.mission === "m1" ? "m1" : "m2";
        return NextResponse.json(
          { error: `Unlock hint ${prereqNumber} first` },
          { status: 400 }
        );
      }
    }

    const applied = eventStore.requestHint(team.id, def.mission, hintKey, def.penalty);
    if (!applied) {
      return NextResponse.json({ error: "Cannot request hint after submission or in current state" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      hint: {
        key: hintKey,
        penalty: def.penalty,
        text: def.text,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to request hint" }, { status: 500 });
  }
}
