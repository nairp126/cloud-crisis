import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, deviceLabel } = body;

    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "Team code is required" }, { status: 400 });
    }

    const joinResult = eventStore.joinTeam(code, deviceLabel);
    if (!joinResult) {
      return NextResponse.json(
        { error: "Invalid team code or team is not active" },
        { status: 404 }
      );
    }

    const { team, sessionToken } = joinResult;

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

    response.cookies.set("cc_team_token", sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24,
      path: "/",
    });

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Failed to join team" }, { status: 500 });
  }
}
