/**
 * All marketplace times are in Asia/Karachi (PKT, UTC+05:00, no daylight saving).
 * Expiry instants are stored as timestamptz; these helpers format and bucket them in PKT.
 */
export const TZ = "Asia/Karachi";
const PKT_OFFSET_MIN = 5 * 60;
const HOUR = 3600_000;

export type ExpiryWindow = "tonight" | "12h" | "24h" | "36h";

export const WINDOWS: { key: ExpiryWindow; label: string; short: string }[] = [
  { key: "tonight", label: "Expiring tonight", short: "Tonight" },
  { key: "12h", label: "Within 12 hours", short: "12 hours" },
  { key: "24h", label: "Within 24 hours", short: "24 hours" },
  { key: "36h", label: "Within 36 hours", short: "36 hours" },
];

/** End of the current PKT calendar day, as a UTC Date. */
export function endOfTodayPKT(now = new Date()): Date {
  const pkt = new Date(now.getTime() + PKT_OFFSET_MIN * 60_000);
  const end = Date.UTC(pkt.getUTCFullYear(), pkt.getUTCMonth(), pkt.getUTCDate(), 23, 59, 59, 999);
  return new Date(end - PKT_OFFSET_MIN * 60_000);
}

/** Upper bound (exclusive lower bound is the previous window) for each window. */
export function windowBounds(w: ExpiryWindow, now = new Date()): { from: Date; to: Date } {
  const tonight = endOfTodayPKT(now);
  const h = (n: number) => new Date(now.getTime() + n * HOUR);
  const max = (a: Date, b: Date) => (a > b ? a : b);
  switch (w) {
    case "tonight": return { from: now, to: tonight };
    case "12h": return { from: tonight, to: max(tonight, h(12)) };
    case "24h": return { from: max(tonight, h(12)), to: max(tonight, h(24)) };
    case "36h": return { from: max(tonight, h(24)), to: max(tonight, h(36)) };
  }
}

export function windowOf(expiresAt: Date, now = new Date()): ExpiryWindow | null {
  if (expiresAt <= now) return null;
  for (const w of WINDOWS) {
    const { to } = windowBounds(w.key, now);
    if (expiresAt <= to) return w.key;
  }
  return "36h";
}

export function formatPKT(d: Date | string, opts: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }) {
  return new Intl.DateTimeFormat("en-PK", { timeZone: TZ, ...opts }).format(new Date(d));
}

export function formatTimePKT(d: Date | string) {
  return new Intl.DateTimeFormat("en-PK", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).format(new Date(d));
}

/** "Today 9:30 pm", "Tomorrow 8:00 am", or "Thu 4 Dec, 8:00 am" in PKT. */
export function relativeDayPKT(d: Date | string, now = new Date()) {
  const date = new Date(d);
  const dayKey = (x: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(x);
  const today = dayKey(now);
  const tomorrow = dayKey(new Date(now.getTime() + 24 * HOUR));
  const t = formatTimePKT(date);
  if (dayKey(date) === today) return `Today, ${t}`;
  if (dayKey(date) === tomorrow) return `Tomorrow, ${t}`;
  return new Intl.DateTimeFormat("en-PK", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(date);
}

/** Convert a <input type="datetime-local"> value (interpreted as PKT) to a Date. */
export function fromLocalPKT(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00+05:00`);
  return isNaN(d.getTime()) ? null : d;
}

/** Format a Date as a datetime-local value in PKT. */
export function toLocalPKT(d: Date | string): string {
  const pkt = new Date(new Date(d).getTime() + PKT_OFFSET_MIN * 60_000);
  return pkt.toISOString().slice(0, 16);
}

export function countdownParts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export function countdownLabel(ms: number) {
  if (ms <= 0) return "Expired";
  const { h, m } = countdownParts(ms);
  if (h >= 1) return `${h}h ${String(m).padStart(2, "0")}m`;
  return `${m}m`;
}

export function greetingPKT(now = new Date()) {
  const h = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", hour12: false }).format(now));
  return h < 5 ? "Working late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}
