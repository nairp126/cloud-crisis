import fs from "fs";
import path from "path";

export interface SerializedState {
  version: number;
  savedAt: string;
  event: any;
  teams: any[];
}

export function getDataDir(): string {
  return process.env.DATA_DIR || path.join(process.cwd(), "data");
}

export function getStateFile(): string {
  return path.join(getDataDir(), "cloud-crisis-state.json");
}

export function getTmpFile(): string {
  return path.join(getDataDir(), "cloud-crisis-state.json.tmp");
}

export function getWalFile(): string {
  return path.join(getDataDir(), "cloud-crisis-wal.jsonl");
}

function ensureDataDir(): void {
  try {
    const dir = getDataDir();
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  } catch (err) {
    console.error("[Persistence] Failed to create data directory:", err);
  }
}

/**
 * Atomically writes state to disk (atomic write-and-rename prevents partial writes)
 */
export function persistStateToDisk(state: SerializedState): boolean {
  try {
    ensureDataDir();
    const data = JSON.stringify(state, null, 2);
    const tmp = getTmpFile();
    const target = getStateFile();
    fs.writeFileSync(tmp, data, "utf-8");
    fs.renameSync(tmp, target);
    return true;
  } catch (err) {
    console.error("[Persistence] Error saving state snapshot:", err);
    return false;
  }
}

/**
 * Loads state snapshot from disk
 */
export function loadStateFromDisk(): SerializedState | null {
  try {
    const stateFile = getStateFile();
    if (!fs.existsSync(stateFile)) {
      return null;
    }
    const content = fs.readFileSync(stateFile, "utf-8");
    const parsed = JSON.parse(content);
    return parsed as SerializedState;
  } catch (err) {
    console.error("[Persistence] Error reading state snapshot:", err);
    return null;
  }
}

/**
 * Appends a WAL entry for every mutating event
 */
export function appendWalEntry(type: string, payload: any): void {
  try {
    ensureDataDir();
    const entry =
      JSON.stringify({
        timestamp: new Date().toISOString(),
        type,
        payload,
      }) + "\n";
    fs.appendFileSync(getWalFile(), entry, "utf-8");
  } catch (err) {
    console.error("[Persistence] Error appending WAL entry:", err);
  }
}
