export const BOARD_TIMEZONE = "Asia/Karachi";

export function todayInBoardTz(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BOARD_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function formatBoardDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: BOARD_TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);
}

export function dateOnly(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value === "string") {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : null;
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return null;
}
