import {
  BODY_MAX,
  ITEM_STATUSES,
  ITEM_TYPES,
  JIRA_MAX,
  LABEL_MAX,
  OWNER_MAX,
  TITLE_MAX,
  type ItemStatus,
  type ItemType,
} from "./types";

const JIRA_RE = /^[A-Z][A-Z0-9_]+-\d+$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function trimTo(value: unknown, max: number): string {
  return asString(value).trim().slice(0, max);
}

export function parseType(value: unknown): ItemType | null {
  const raw = asString(value);
  return ITEM_TYPES.includes(raw as ItemType) ? (raw as ItemType) : null;
}

export function parseStatus(value: unknown): ItemStatus | null {
  const raw = asString(value);
  return ITEM_STATUSES.includes(raw as ItemStatus) ? (raw as ItemStatus) : null;
}

export function parseDueDate(value: unknown): string | null | undefined {
  if (value === null || value === "") return null;
  if (value === undefined) return undefined;
  const raw = asString(value).trim();
  if (!DATE_RE.test(raw)) return undefined;
  return raw;
}

export function parseJiraKey(value: unknown): string | null | undefined {
  if (value === null || value === "") return null;
  if (value === undefined) return undefined;
  const raw = asString(value).trim().slice(0, JIRA_MAX);
  if (raw === "") return null;
  if (!JIRA_RE.test(raw)) return undefined;
  return raw.toUpperCase();
}

export function parseTitle(value: unknown): string | null {
  const title = trimTo(value, TITLE_MAX);
  return title === "" ? null : title;
}

export function parseBody(value: unknown): string {
  return asString(value).slice(0, BODY_MAX);
}

export function parseOwner(value: unknown): string {
  return trimTo(value, OWNER_MAX);
}

export function parseLabel(value: unknown): string | null {
  const label = trimTo(value, LABEL_MAX);
  return label === "" ? null : label;
}
