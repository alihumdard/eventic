// Screen 34 helpers: types, offline store (manifest + queue) and feedback sounds.

export type ScanResult = "valid" | "verified" | "already_used" | "wrong_event" | "void" | "invalid";
export type ScanEvent = { id: number; title: string; category: string; poster_url: string | null; starts_at: string | null; ends_at: string | null; venue: string; cancelled?: boolean };
export type ScanStats = { tickets: number; checked_in: number; pending: number; void: number; scans: number; refused: number };
export type ScanTicket = {
  code: string;
  holder_name: string | null;
  category: string | null;
  seat_no: string | null;
  order: string | null;
  channel: string | null;
  status: string;
  checked_in_at: string | null;
  checked_in_by: string | null;
};
export type RecentScan = { id: number | string; result: ScanResult; holder: string | null; category: string | null; code: string | null; by: string | null; offline: boolean; scanned_at: string };
export type Outcome = { result: ScanResult; scanned_at: string; ticket: ScanTicket | null; offline?: boolean; raw: string };
export type Settings = { autoCheckIn: boolean; sound: boolean; details: boolean };

export const REFUSED: ScanResult[] = ["already_used", "wrong_event", "void", "invalid"];

/** Reads a scanned QR payload "EVT1.{code}.{sig}" or a typed 10-character code; null when neither. */
export function ticketCode(raw: string): string | null {
  const s = raw.trim();
  const m = /^EVT1\.([A-Z0-9]{10})\.[a-f0-9]{64}$/.exec(s);
  if (m) return m[1];
  const typed = s.replace(/[\s-]+/g, "").toUpperCase();
  return /^[A-Z0-9]{10}$/.test(typed) ? typed : null;
}

export async function sha256(text: string): Promise<string | null> {
  if (typeof crypto === "undefined" || !crypto.subtle) return null; // needs https (or localhost)
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---- Local storage ---------------------------------------------------------------------------------

type ManifestRow = [status: string, holder: string | null, category: string | null, seat: string | null];
export type Manifest = { generated_at: string; count: number; tickets: Record<string, ManifestRow> };
export type Queued = { code: string; scanned_at: string };

const K = {
  manifest: (e: number) => `eventic_scan_manifest_${e}`,
  queue: (e: number) => `eventic_scan_queue_${e}`,
  used: (e: number) => `eventic_scan_used_${e}`,
  settings: "eventic_scan_settings",
  device: "eventic_device_id",
};

function read<T>(key: string, fallback: T): T {
  try {
    const v = window.localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
const write = (key: string, v: unknown) => window.localStorage.setItem(key, JSON.stringify(v));

export const store = {
  manifest: (e: number) => read<Manifest | null>(K.manifest(e), null),
  saveManifest(e: number, generated_at: string, rows: [string, string, string | null, string | null, string | null][]) {
    const tickets: Record<string, ManifestRow> = {};
    for (const [hash, status, holder, category, seat] of rows) tickets[hash] = [status, holder, category, seat];
    write(K.manifest(e), { generated_at, count: rows.length, tickets });
    write(K.used(e), []); // the fresh list already has the server's statuses
  },
  queue: (e: number) => read<Queued[]>(K.queue(e), []),
  setQueue: (e: number, q: Queued[]) => write(K.queue(e), q),
  used: (e: number) => new Set(read<string[]>(K.used(e), [])),
  addUsed(e: number, hash: string) {
    const s = read<string[]>(K.used(e), []);
    s.push(hash);
    write(K.used(e), s);
  },
  settings: (): Settings => ({ autoCheckIn: true, sound: true, details: true, ...read<Partial<Settings>>(K.settings, {}) }),
  saveSettings: (s: Settings) => write(K.settings, s),
  device(): string {
    let id = window.localStorage.getItem(K.device);
    if (!id) {
      id = `web-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(K.device, id);
    }
    return id;
  },
};

/** Checks a code against the downloaded list when the API cannot be reached. */
export async function offlineCheck(eventId: number, raw: string): Promise<Outcome | null> {
  const manifest = store.manifest(eventId);
  if (!manifest) return null;
  const code = ticketCode(raw);
  const now = new Date().toISOString();
  const hash = code ? await sha256(code) : null;
  if (code && !hash) return null;
  const row = hash ? manifest.tickets[hash] : undefined;
  const ticket = (status: string): ScanTicket | null =>
    row ? { code: code!, holder_name: row[1], category: row[2], seat_no: row[3], order: null, channel: null, status, checked_in_at: null, checked_in_by: null } : null;
  let result: ScanResult;
  if (!row) result = "invalid";
  else if (row[0] === "void") result = "void";
  else if (row[0] === "used" || store.used(eventId).has(hash!)) result = "already_used";
  else result = "valid";
  if (result === "valid") store.addUsed(eventId, hash!);
  store.setQueue(eventId, [...store.queue(eventId), { code: raw, scanned_at: now }]);
  return { result, scanned_at: now, ticket: ticket(result === "valid" ? "used" : (row?.[0] ?? "valid")), offline: true, raw };
}

// ---- Feedback --------------------------------------------------------------------------------------

let ctx: AudioContext | null = null;
export function beep(ok: boolean) {
  try {
    ctx ??= new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = ok ? "sine" : "square";
    o.frequency.value = ok ? 880 : 220;
    g.gain.value = 0.08;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + (ok ? 0.15 : 0.45));
  } catch {
    /* no audio */
  }
  if ("vibrate" in navigator) navigator.vibrate(ok ? 80 : [120, 60, 120]);
}
