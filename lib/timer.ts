export interface TimerState {
  state: string;
  stateStartedAt: string | null;
  stateEndsAt: string | null;
  isPaused: boolean;
  remainingSeconds: number;
  serverTime: string;
}

export function computeRemainingSeconds(
  stateEndsAt: Date | string | null,
  pausedAt: Date | string | null,
  now = new Date()
): number {
  if (!stateEndsAt) return 0;
  
  const end = typeof stateEndsAt === "string" ? new Date(stateEndsAt) : stateEndsAt;
  
  if (pausedAt) {
    const pauseTime = typeof pausedAt === "string" ? new Date(pausedAt) : pausedAt;
    const diffMs = end.getTime() - pauseTime.getTime();
    return Math.max(0, Math.floor(diffMs / 1000));
  }

  const diffMs = end.getTime() - now.getTime();
  return Math.max(0, Math.floor(diffMs / 1000));
}

export function isMissionActive(
  state: string,
  expectedState: "MISSION_1" | "MISSION_2",
  stateEndsAt: Date | string | null,
  pausedAt: Date | string | null,
  gracePeriodSeconds = 5 // Allow small network transit grace period
): boolean {
  if (state !== expectedState) return false;
  if (pausedAt) return false; // In paused mode, submissions are blocked
  if (!stateEndsAt) return false;

  const remaining = computeRemainingSeconds(stateEndsAt, null);
  return remaining + gracePeriodSeconds > 0;
}
