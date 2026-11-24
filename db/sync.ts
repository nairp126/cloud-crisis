import { db } from "./index";
import { events, teams, participants, m1Submissions, m2Submissions } from "./schema";
import { eq } from "drizzle-orm";

let isDbAvailable: boolean | null = null;

export async function checkDbConnection(): Promise<boolean> {
  const url = process.env.DATABASE_URL;
  if (!url || url.includes("user:password@host")) {
    return false;
  }
  return true;
}

/**
 * Asynchronously syncs state to Postgres when DATABASE_URL is configured
 */
export async function syncStateToPostgres(eventData: any, teamRecords: any[]): Promise<void> {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes("user:password@host")) {
    return;
  }

  try {
    // 1. Upsert Event
    await db
      .insert(events)
      .values({
        id: eventData.id,
        name: eventData.name,
        slug: eventData.slug,
        state: eventData.state,
        previousState: eventData.previousState || null,
        stateStartedAt: eventData.stateStartedAt ? new Date(eventData.stateStartedAt) : null,
        stateEndsAt: eventData.stateEndsAt ? new Date(eventData.stateEndsAt) : null,
        pausedAt: eventData.pausedAt ? new Date(eventData.pausedAt) : null,
        configJson: eventData.config || {},
      })
      .onConflictDoUpdate({
        target: events.id,
        set: {
          state: eventData.state,
          previousState: eventData.previousState || null,
          stateStartedAt: eventData.stateStartedAt ? new Date(eventData.stateStartedAt) : null,
          stateEndsAt: eventData.stateEndsAt ? new Date(eventData.stateEndsAt) : null,
          pausedAt: eventData.pausedAt ? new Date(eventData.pausedAt) : null,
          configJson: eventData.config || {},
        },
      });

    // 2. Sync Teams
    for (const team of teamRecords) {
      await db
        .insert(teams)
        .values({
          id: team.id,
          eventId: eventData.id,
          name: team.name,
          code: team.code,
          creationMethod: team.creationMethod || "self",
          status: team.status,
          contactPhone: team.contactPhone,
          rosterLockedAt: team.rosterLocked ? new Date() : null,
        })
        .onConflictDoUpdate({
          target: teams.id,
          set: {
            name: team.name,
            status: team.status,
            contactPhone: team.contactPhone,
            rosterLockedAt: team.rosterLocked ? new Date() : null,
          },
        });
    }
  } catch (err) {
    // Non-blocking warning so database sync never interrupts live memory operations
    console.warn("[Postgres Sync] Background database write failed (local WAL protected):", (err as any)?.message || err);
  }
}
