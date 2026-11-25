import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";
import { verifyRoleToken, getRoleToken } from "@/lib/admin-auth";
import { EventState } from "@/db/schema";

export async function GET(req: NextRequest) {
  const token = getRoleToken(req);
  const role = verifyRoleToken(token || "");
  if (role !== "admin") {
    return NextResponse.json({ error: "Unauthorized. Admin privileges required." }, { status: 403 });
  }

  const event = eventStore.getEvent();
  return NextResponse.json({ event });
}

export async function POST(req: NextRequest) {
  const token = getRoleToken(req);
  const role = verifyRoleToken(token || "");
  if (role !== "admin") {
    return NextResponse.json({ error: "Unauthorized. Admin privileges required." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { action, nextState, durationMinutes, additionalMinutes } = body;

    if (action === "transition") {
      if (!nextState) {
        return NextResponse.json({ error: "nextState is required for transition" }, { status: 400 });
      }
      const result = eventStore.setEventState(nextState as EventState, durationMinutes);
      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      return NextResponse.json({ success: true, event: eventStore.getEvent() });
    }

    if (action === "pause") {
      const paused = eventStore.pauseEvent();
      if (!paused) return NextResponse.json({ error: "Cannot pause event in current state" }, { status: 400 });
      return NextResponse.json({ success: true, event: eventStore.getEvent() });
    }

    if (action === "resume") {
      const resumed = eventStore.resumeEvent();
      if (!resumed) return NextResponse.json({ error: "Cannot resume event" }, { status: 400 });
      return NextResponse.json({ success: true, event: eventStore.getEvent() });
    }

    if (action === "extend" || action === "adjust_timer") {
      const delta = typeof additionalMinutes === "number" ? additionalMinutes : body.deltaMinutes;
      if (typeof delta !== "number" || isNaN(delta)) {
        return NextResponse.json({ error: "Valid deltaMinutes or additionalMinutes number is required" }, { status: 400 });
      }
      const res = eventStore.adjustTimer(delta);
      if (!res.success) return NextResponse.json({ error: "Cannot adjust timer for current state" }, { status: 400 });
      return NextResponse.json({ success: true, event: eventStore.getEvent() });
    }

    if (action === "set_timer") {
      const minutes = body.minutes;
      if (typeof minutes !== "number" || isNaN(minutes) || minutes <= 0) {
        return NextResponse.json({ error: "Valid positive minutes number is required" }, { status: 400 });
      }
      const res = eventStore.setRemainingTime(minutes);
      return NextResponse.json({ success: true, event: eventStore.getEvent() });
    }

    if (action === "reset") {
      const clearTeams = !!body.clearTeams;
      eventStore.resetEvent(clearTeams);
      return NextResponse.json({ success: true, message: clearTeams ? "Event and teams reset to start" : "Event reset to REGISTRATION (rosters preserved)", event: eventStore.getEvent() });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to update event state" }, { status: 500 });
  }
}
