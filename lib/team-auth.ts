import crypto from "crypto";

const PREFIXES = ["CLOUD", "CRISIS", "BUILD", "BREAK", "SCALE", "DEV", "OPS", "CORE", "APEX", "TITAN"];

/**
 * Generate a short, human-readable unique team code (e.g. CRISIS-482)
 */
export function generateTeamCode(): string {
  const prefix = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${prefix}-${num}`;
}

/**
 * Generate an opaque secure session token for the team's laptop
 */
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Hash a session token before storing in database
 */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Extract team token from either request cookie or Authorization header
 */
export function getTeamToken(req: { cookies: { get: (name: string) => { value: string } | undefined }; headers: { get: (name: string) => string | null } }): string | undefined {
  const cookieVal = req.cookies.get("cc_team_token")?.value;
  if (cookieVal) return cookieVal;

  const authHeader = req.headers.get("authorization");
  if (authHeader) {
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (match) return match[1].trim();
  }

  return undefined;
}
