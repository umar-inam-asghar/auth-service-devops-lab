import type { ChecklistPeriod } from "./types";

export const DEFAULT_CHECKLISTS: Record<ChecklistPeriod, string[]> = {
  morning: [
    "Scan overnight Slack or Teams and paste anything that became work",
    "Review the calendar — capture follow-ups for today's meetings",
    "Hit Refresh pending today and work overdue items first",
    "Confirm Jira keys on tickets you own or will chase",
    "Name the three things that must move today",
  ],
  evening: [
    "Update status on everything you touched (open, waiting, or done)",
    "Paste meeting follow-ups before they disappear from chat",
    "Park unfinished work with a due date and an owner",
    "Review waiting items — nudge or close",
    "Write tomorrow's first action on the board",
  ],
};
