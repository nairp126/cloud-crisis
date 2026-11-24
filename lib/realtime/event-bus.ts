export type RealtimeEventType =
  | "event.state.changed"
  | "event.timer.changed"
  | "team.presence.changed"
  | "mission.submission.count"
  | "leaderboard.updated"
  | "incident.ready"
  | "finalists.updated"
  | "results.revealed"
  | "audit.event";

export interface RealtimeMessage {
  type: RealtimeEventType;
  payload: any;
  timestamp: string;
}

export interface RealtimeAdapter {
  publish(event: RealtimeEventType, payload: any): Promise<void>;
  subscribe(callback: (msg: RealtimeMessage) => void): () => void;
}

// In-memory bus for local/single-node development + extensible for WebSockets / Redis
class InMemoryEventBus implements RealtimeAdapter {
  private listeners: Set<(msg: RealtimeMessage) => void> = new Set();

  async publish(event: RealtimeEventType, payload: any): Promise<void> {
    const message: RealtimeMessage = {
      type: event,
      payload,
      timestamp: new Date().toISOString(),
    };
    this.listeners.forEach((listener) => {
      try {
        listener(message);
      } catch (err) {
        console.error("Event listener error:", err);
      }
    });
  }

  subscribe(callback: (msg: RealtimeMessage) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }
}

const globalForEventBus = globalThis as unknown as {
  eventBus: RealtimeAdapter | undefined;
};

export const eventBus: RealtimeAdapter = globalForEventBus.eventBus ?? new InMemoryEventBus();
globalForEventBus.eventBus = eventBus;
