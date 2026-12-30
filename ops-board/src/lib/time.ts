export const BOARD_TZ = "Asia/Karachi";

export function todayIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BOARD_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function todayLabel(now = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: BOARD_TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);
}
