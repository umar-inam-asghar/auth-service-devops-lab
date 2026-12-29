import type { ItemType } from "./types";

const JIRA_RE = /\b[A-Z][A-Z0-9_]+-\d+\b/;

export function parsePastedWork(text: string): {
  title: string;
  body: string;
  jiraKey: string;
  type: ItemType;
} {
  const trimmed = text.replace(/^\uFEFF/, "").trim();
  const lines = trimmed.split(/\r?\n/);
  const title = (lines[0] ?? "").trim().slice(0, 200);
  const body = lines.slice(1).join("\n").trim();
  const jira = trimmed.match(JIRA_RE)?.[0] ?? "";
  const lower = trimmed.toLowerCase();
  let type: ItemType = "ticket";
  if (/\b(select|from|where|join|group by|explain)\b/i.test(trimmed) || lower.includes("sql")) {
    type = "query";
  } else if (
    lower.includes("follow up") ||
    lower.includes("follow-up") ||
    lower.includes("action item") ||
    lower.includes("meeting")
  ) {
    type = "meeting_followup";
  } else if (lower.includes("remind") || lower.includes("don't forget") || lower.includes("dont forget")) {
    type = "reminder";
  }
  return { title, body, jiraKey: jira, type };
}
