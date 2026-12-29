import type { VerifiedIdentity } from "../../cursor/identity";
import { sql } from "./db";
import { DEFAULT_CHECKLISTS } from "./defaults";
import { mapChecklist } from "./map";
import { todayInBoardTz } from "./time";
import type { ChecklistItem } from "./types";

type ChecklistRow = {
  id: string;
  period: string;
  label: string;
  sort_order: number;
  checked_on: unknown;
};

export async function listChecklists(identity: VerifiedIdentity): Promise<ChecklistItem[]> {
  const today = todayInBoardTz();
  const existing = await sql<ChecklistRow>(
    `select id, period, label, sort_order, checked_on
     from checklist_items
     where viewer_sub = $1 and stage = $2
     order by case period when 'morning' then 0 else 1 end, sort_order, created_at`,
    [identity.sub, identity.stage],
  );
  if (existing.length > 0) {
    return existing.map((row) => mapChecklist(row, today));
  }

  const seeded: ChecklistRow[] = [];
  for (const period of ["morning", "evening"] as const) {
    for (const [index, label] of DEFAULT_CHECKLISTS[period].entries()) {
      const id = crypto.randomUUID();
      await sql(
        `insert into checklist_items (id, viewer_sub, stage, period, label, sort_order)
         values ($1, $2, $3, $4, $5, $6)`,
        [id, identity.sub, identity.stage, period, label, index],
      );
      seeded.push({
        id,
        period,
        label,
        sort_order: index,
        checked_on: null,
      });
    }
  }
  return seeded.map((row) => mapChecklist(row, today));
}
