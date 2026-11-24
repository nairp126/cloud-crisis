import fs from "fs";
import path from "path";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const STATE_FILE = path.join(DATA_DIR, "cloud-crisis-state.json");
const TMP_FILE = path.join(DATA_DIR, "cloud-crisis-state.json.tmp");
const WAL_FILE = path.join(DATA_DIR, "cloud-crisis-wal.jsonl");

export interface SerializedState {
  version: number;
  savedAt: string;
  event: any;
  teams: any[];
}

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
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
    fs.writeFileSync(TMP_FILE, data, "utf-8");
    fs.renameSync(TMP_FILE, STATE_FILE);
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
    if (!fs.existsSync(STATE_FILE)) {
      return null;
    }
    const content = fs.readFileSync(STATE_FILE, "utf-8");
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
    const entry = JSON.stringify({
      timestamp: new Date().toISOString(),
      type,
      payload,
    }) + "\n";
    fs.appendFileSync(WAL_FILE, entry, "utf-8");
  } catch (err) {
    console.error("[Persistence] Error appending WAL entry:", err);
  }
}
