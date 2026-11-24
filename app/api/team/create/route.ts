import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, contactPhone, participants } = body;

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return NextResponse.json({ error: "Team name must be at least 2 characters" }, { status: 400 });
    }

    if (!contactPhone || typeof contactPhone !== "string" || contactPhone.trim().length < 5) {
      return NextResponse.json({ error: "A valid contact phone number is required" }, { status: 400 });
    }

    if (!Array.isArray(participants) || participants.length === 0) {
      return NextResponse.json({ error: "At least one participant is required" }, { status: 400 });
    }

    if (participants.length > 5) {
      return NextResponse.json({ error: "Maximum 5 members per team" }, { status: 400 });
    }

    const { team, sessionToken } = eventStore.createTeam({
      name,
      contactPhone,
      participants,
    });

    const response = NextResponse.json({
      success: true,
      sessionToken,
      team: {
        id: team.id,
        name: team.name,
        code: team.code,
        contactPhone: team.contactPhone,
        participants: team.participants,
      },
    });

    // Set secure session cookie
    response.cookies.set("cc_team_token", sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24, // 24 hours
      path: "/",
    });

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to create team" }, { status: 500 });
  }
}
