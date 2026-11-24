import { EventState, eventStates } from "@/db/schema";

export interface StateDurationConfig {
  MISSION_1_MINUTES: number;
  M1_LOCKED_MINUTES: number;
  INCIDENT_MINUTES: number;
  MISSION_2_MINUTES: number;
  M2_LOCKED_MINUTES: number;
  FINALS_MINUTES: number;
}

export const DEFAULT_STATE_DURATIONS: StateDurationConfig = {
  MISSION_1_MINUTES: 13,
  M1_LOCKED_MINUTES: 3,
  INCIDENT_MINUTES: 2,
  MISSION_2_MINUTES: 10,
  M2_LOCKED_MINUTES: 4,
  FINALS_MINUTES: 5,
};

// Allowed standard forward transitions
export const ALLOWED_TRANSITIONS: Record<EventState, EventState[]> = {
  REGISTRATION: ["LOBBY", "PAUSED", "DEGRADED"],
  LOBBY: ["MISSION_1", "REGISTRATION", "PAUSED", "DEGRADED"],
  MISSION_1: ["M1_LOCKED", "PAUSED", "DEGRADED"],
  M1_LOCKED: ["INCIDENT", "MISSION_1", "PAUSED", "DEGRADED"],
  INCIDENT: ["MISSION_2", "PAUSED", "DEGRADED"],
  MISSION_2: ["M2_LOCKED", "PAUSED", "DEGRADED"],
  M2_LOCKED: ["FINALS", "RESULTS", "PAUSED", "DEGRADED"],
  FINALS: ["RESULTS", "M2_LOCKED", "PAUSED", "DEGRADED"],
  RESULTS: ["REGISTRATION", "LOBBY", "FINALS", "PAUSED", "DEGRADED"],
  PAUSED: [
    "REGISTRATION",
    "LOBBY",
    "MISSION_1",
    "M1_LOCKED",
    "INCIDENT",
    "MISSION_2",
    "M2_LOCKED",
    "FINALS",
    "RESULTS",
    "DEGRADED",
  ],
  DEGRADED: [
    "REGISTRATION",
    "LOBBY",
    "MISSION_1",
    "M1_LOCKED",
    "INCIDENT",
    "MISSION_2",
    "M2_LOCKED",
    "FINALS",
    "RESULTS",
  ],
};

export function canTransition(currentState: EventState, nextState: EventState): boolean {
  if (currentState === nextState) return true;
  const allowed = ALLOWED_TRANSITIONS[currentState];
  return allowed ? allowed.includes(nextState) : false;
}

export function getDefaultDurationMinutes(state: EventState, config = DEFAULT_STATE_DURATIONS): number | null {
  switch (state) {
    case "MISSION_1":
      return config.MISSION_1_MINUTES;
    case "M1_LOCKED":
      return config.M1_LOCKED_MINUTES;
    case "INCIDENT":
      return config.INCIDENT_MINUTES;
    case "MISSION_2":
      return config.MISSION_2_MINUTES;
    case "M2_LOCKED":
      return config.M2_LOCKED_MINUTES;
    case "FINALS":
      return config.FINALS_MINUTES;
    default:
      return null;
  }
}
