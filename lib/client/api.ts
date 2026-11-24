/**
 * Client-side authenticated fetch wrapper.
 * Automatically injects the Authorization: Bearer <token> header from localStorage
 * alongside standard same-origin cookies for maximum session resilience across all browsers.
 */
export async function authFetch(url: string, init?: RequestInit): Promise<Response> {
  const isAdminOrJudge = url.includes("/admin") || url.includes("/judge");
  const token = typeof window !== "undefined"
    ? localStorage.getItem(isAdminOrJudge ? "cc_auth_token" : "cc_team_token")
    : null;

  const headers = new Headers(init?.headers || {});
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return fetch(url, {
    ...init,
    headers,
  });
}

export function saveTeamToken(token: string) {
  if (typeof window !== "undefined" && token) {
    localStorage.setItem("cc_team_token", token);
  }
}

export function getTeamToken(): string | null {
  if (typeof window !== "undefined") {
    return localStorage.getItem("cc_team_token");
  }
  return null;
}

export function clearTeamToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("cc_team_token");
  }
}

export function saveAdminToken(token: string) {
  if (typeof window !== "undefined" && token) {
    localStorage.setItem("cc_auth_token", token);
  }
}

export function getAdminToken(): string | null {
  if (typeof window !== "undefined") {
    return localStorage.getItem("cc_auth_token");
  }
  return null;
}

export function clearAdminToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("cc_auth_token");
  }
}

/**
 * Standard state-to-route mapper used across all game screens and reconnect recovery
 */
export function getGameRouteForState(
  state: string,
  hasSubmittedM1 = false,
  hasSubmittedM2 = false
): string {
  switch (state) {
    case "REGISTRATION":
    case "LOBBY":
      return "/lobby";
    case "MISSION_1":
      return hasSubmittedM1 ? "/game/locked" : "/game/build";
    case "M1_LOCKED":
      return "/game/locked";
    case "INCIDENT":
      return "/game/incident";
    case "MISSION_2":
      return hasSubmittedM2 ? "/game/finals" : "/game/break";
    case "M2_LOCKED":
    case "FINALS":
      return "/game/finals";
    case "RESULTS":
    case "AWARD_CEREMONY":
      return "/results";
    default:
      return "/lobby";
  }
}
