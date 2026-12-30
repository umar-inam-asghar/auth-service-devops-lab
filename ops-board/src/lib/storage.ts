import type { MtsSheet } from "./excel";

const MTS_KEY = "ops-board:mts-sheet:v1";
const EGYPT_KEY = "ops-board:egypttrade:v1";

export type EgyptItem = {
  id: string;
  title: string;
  owner: string;
  kind: "coordination" | "blocker" | "follow-up" | "ping";
  notes: string;
  done: boolean;
};

export type EgyptDay = {
  date: string;
  items: EgyptItem[];
};

export function loadMts(): MtsSheet | null {
  try {
    const raw = localStorage.getItem(MTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MtsSheet;
    if (!Array.isArray(parsed.headers) || !Array.isArray(parsed.rows)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveMts(sheet: MtsSheet | null): void {
  if (sheet == null) {
    localStorage.removeItem(MTS_KEY);
    return;
  }
  localStorage.setItem(MTS_KEY, JSON.stringify(sheet));
}

export function loadEgypt(date: string): EgyptDay {
  try {
    const raw = localStorage.getItem(EGYPT_KEY);
    if (!raw) return { date, items: [] };
    const all = JSON.parse(raw) as Record<string, EgyptItem[]>;
    return { date, items: Array.isArray(all[date]) ? all[date] : [] };
  } catch {
    return { date, items: [] };
  }
}

export function saveEgypt(day: EgyptDay): void {
  let all: Record<string, EgyptItem[]> = {};
  try {
    const raw = localStorage.getItem(EGYPT_KEY);
    if (raw) all = JSON.parse(raw) as Record<string, EgyptItem[]>;
  } catch {
    all = {};
  }
  all[day.date] = day.items;
  localStorage.setItem(EGYPT_KEY, JSON.stringify(all));
}

