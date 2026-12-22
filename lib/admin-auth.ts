import { cookies } from "next/headers";
import crypto from "crypto";

// Built-in fallbacks are for local development only. In production a role stays
// locked until its secret is set, because these values are public.
function secretFor(role: "admin" | "judge"): string | null {
  const name = role === "admin" ? "ADMIN_SECRET" : "JUDGE_SECRET";
  const value = process.env[name];
  if (value) return value;
  if (process.env.NODE_ENV === "production") {
    console.error(`[auth] ${name} is not set; ${role} sign-in is disabled.`);
    return null;
  }
  return `cloud-crisis-${role}-secret-2026`;
}

export type Role = "admin" | "judge" | null;

export function verifyAdminPassword(password: string): boolean {
  return password === secretFor("admin");
}

export function verifyJudgePassword(password: string): boolean {
  return password === secretFor("judge");
}

export function createRoleToken(role: "admin" | "judge"): string {
  const secret = secretFor(role);
  if (!secret) throw new Error(`No secret configured for ${role}`);
  const timestamp = Date.now().toString();
  const signature = crypto.createHmac("sha256", secret).update(`${role}:${timestamp}`).digest("hex");
  return `${role}:${timestamp}:${signature}`;
}

export function verifyRoleToken(token: string): Role {
  if (!token) return null;
  const parts = token.split(":");
  if (parts.length !== 3) return null;
  const [role, timestamp, signature] = parts;

  if (role !== "admin" && role !== "judge") return null;

  const secret = secretFor(role);
  if (!secret) return null;
  const expectedSignature = crypto.createHmac("sha256", secret).update(`${role}:${timestamp}`).digest("hex");

  const sigBuf = Buffer.from(signature, "utf-8");
  const expBuf = Buffer.from(expectedSignature, "utf-8");

  if (sigBuf.length !== expBuf.length) {
    return null;
  }

  if (crypto.timingSafeEqual(sigBuf, expBuf)) {
    return role as Role;
  }
  return null;
}

/**
 * Extract role token from either request cookie or Authorization header
 */
export function getRoleToken(req: { cookies: { get: (name: string) => { value: string } | undefined }; headers: { get: (name: string) => string | null } }): string | undefined {
  const cookieVal = req.cookies.get("cc_auth_token")?.value;
  if (cookieVal) return cookieVal;

  const authHeader = req.headers.get("authorization");
  if (authHeader) {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match) return match[1].trim();
  }

  return undefined;
}

export async function getCurrentRole(): Promise<Role> {
  const cookieStore = cookies();
  const token = cookieStore.get("cc_auth_token")?.value;
  if (!token) return null;
  return verifyRoleToken(token);
}
