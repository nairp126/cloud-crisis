import { NextRequest, NextResponse } from "next/server";
import { verifyAdminPassword, verifyJudgePassword, createRoleToken } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  try {
    const { password } = await req.json();

    if (!password) {
      return NextResponse.json({ error: "Password is required" }, { status: 400 });
    }

    let role: "admin" | "judge" | null = null;
    if (verifyAdminPassword(password)) {
      role = "admin";
    } else if (verifyJudgePassword(password)) {
      role = "judge";
    }

    if (!role) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const token = createRoleToken(role);
    const response = NextResponse.json({ success: true, role, token });

    response.cookies.set("cc_auth_token", token, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 12, // 12 hours
      path: "/",
    });

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Authentication failed" }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("cc_auth_token");
  return response;
}
