import { dateOnly } from "./time";
import type { ChecklistItem, ChecklistPeriod, ItemStatus, ItemType, WorkItem } from "./types";

type ItemRow = {
  id: string;
  title: string;
  body: string;
  item_type: string;
  due_date: unknown;
  owner_name: string;
  jira_key: string | null;
  status: string;
  created_at: unknown;
  updated_at: unknown;
};

type ChecklistRow = {
  id: string;
  period: string;
  label: string;
  sort_order: number;
  checked_on: unknown;
};

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

export function mapItem(row: ItemRow): WorkItem {
  return {
    id: row.id,
    title: row.title,
    body: row.body ?? "",
    type: row.item_type as ItemType,
    dueDate: dateOnly(row.due_date),
    owner: row.owner_name ?? "",
    jiraKey: row.jira_key || null,
    status: row.status as ItemStatus,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export function mapChecklist(row: ChecklistRow, today: string): ChecklistItem {
  return {
    id: row.id,
    period: row.period as ChecklistPeriod,
    label: row.label,
    sortOrder: row.sort_order,
    checked: dateOnly(row.checked_on) === today,
  };
}
