export const ITEM_TYPES = ["ticket", "reminder", "query", "meeting_followup"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const ITEM_STATUSES = ["open", "waiting", "done"] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const CHECKLIST_PERIODS = ["morning", "evening"] as const;
export type ChecklistPeriod = (typeof CHECKLIST_PERIODS)[number];

export type WorkItem = {
  id: string;
  title: string;
  body: string;
  type: ItemType;
  dueDate: string | null;
  owner: string;
  jiraKey: string | null;
  status: ItemStatus;
  createdAt: string;
  updatedAt: string;
};

export type ChecklistItem = {
  id: string;
  period: ChecklistPeriod;
  label: string;
  sortOrder: number;
  checked: boolean;
};

export const TYPE_LABELS: Record<ItemType, string> = {
  ticket: "Ticket",
  reminder: "Reminder",
  query: "Query",
  meeting_followup: "Meeting follow-up",
};

export const STATUS_LABELS: Record<ItemStatus, string> = {
  open: "Open",
  waiting: "Waiting",
  done: "Done",
};

export const MAX_ITEMS = 2000;
export const MAX_CHECKLIST = 80;
export const TITLE_MAX = 200;
export const BODY_MAX = 20000;
export const OWNER_MAX = 120;
export const JIRA_MAX = 32;
export const LABEL_MAX = 200;
