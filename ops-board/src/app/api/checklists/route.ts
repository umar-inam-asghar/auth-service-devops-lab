import { errorJson, json, requireViewer } from "../../../lib/auth";
import { listChecklists } from "../../../lib/checklists";
import { sql } from "../../../lib/db";
import { mapChecklist } from "../../../lib/map";
import { todayInBoardTz } from "../../../lib/time";
import { CHECKLIST_PERIODS, MAX_CHECKLIST } from "../../../lib/types";
import { parseLabel } from "../../../lib/validate";

export const dynamic = "force-dynamic";

type ChecklistRow = {
  id: string;
  period: string;
  label: string;
  sort_order: number;
  checked_on: unknown;
};

export async function GET(request: Request) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  const items = await listChecklists(identity);
  return json({ today: todayInBoardTz(), items });
}

export async function POST(request: Request) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorJson("invalid json", 400);
  }
  if (body === null || typeof body !== "object") {
    return errorJson("invalid json", 400);
  }
  const input = body as Record<string, unknown>;
  const period = typeof input.period === "string" ? input.period : "";
  if (!CHECKLIST_PERIODS.includes(period as (typeof CHECKLIST_PERIODS)[number])) {
    return errorJson("period must be morning or evening", 400);
  }
  const label = parseLabel(input.label);
  if (!label) return errorJson("label is required", 400);

  const [{ count }] = await sql<{ count: string }>(
    `select count(*)::text as count from checklist_items where viewer_sub = $1 and stage = $2`,
    [identity.sub, identity.stage],
  );
  if (Number(count) >= MAX_CHECKLIST) {
    return errorJson("checklist limit reached", 400);
  }

  const [{ max }] = await sql<{ max: number | null }>(
    `select max(sort_order) as max from checklist_items
     where viewer_sub = $1 and stage = $2 and period = $3`,
    [identity.sub, identity.stage, period],
  );
  const id = crypto.randomUUID();
  const sortOrder = (max ?? -1) + 1;
  const rows = await sql<ChecklistRow>(
    `insert into checklist_items (id, viewer_sub, stage, period, label, sort_order)
     values ($1, $2, $3, $4, $5, $6)
     returning id, period, label, sort_order, checked_on`,
    [id, identity.sub, identity.stage, period, label, sortOrder],
  );
  return json({ item: mapChecklist(rows[0], todayInBoardTz()) }, 201);
}
