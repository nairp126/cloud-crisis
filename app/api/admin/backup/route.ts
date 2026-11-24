import { NextRequest, NextResponse } from "next/server";
import { eventStore } from "@/lib/services/event-service";
import { verifyRoleToken, getRoleToken } from "@/lib/admin-auth";

/**
 * GET /api/admin/backup
 * Downloads complete state snapshot as a JSON file
 */
export async function GET(req: NextRequest) {
  const token = getRoleToken(req);
  const role = verifyRoleToken(token || "");
  if (role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const snapshot = eventStore.exportStateJson();
  const filename = `cloud-crisis-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;

  return new NextResponse(JSON.stringify(snapshot, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

/**
 * POST /api/admin/backup
 * Restores state from an uploaded JSON snapshot
 */
export async function POST(req: NextRequest) {
  const token = getRoleToken(req);
  const role = verifyRoleToken(token || "");
  if (role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const success = eventStore.importStateJson(body);
    if (!success) {
      return NextResponse.json({ error: "Invalid backup format" }, { status: 400 });
    }
    return NextResponse.json({ success: true, message: "State successfully restored" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to restore backup" }, { status: 500 });
  }
}
