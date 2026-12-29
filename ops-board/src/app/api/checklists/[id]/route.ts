import { errorJson, json, requireViewer } from "../../../../lib/auth";
import { sql } from "../../../../lib/db";
import { mapChecklist } from "../../../../lib/map";
import { todayInBoardTz } from "../../../../lib/time";
import { parseLabel } from "../../../../lib/validate";

export const dynamic = "force-dynamic";

type ChecklistRow = {
  id: string;
  period: string;
  label: string;
  sort_order: number;
  checked_on: unknown;
};

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  const { id } = await context.params;
  const today = todayInBoardTz();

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

  const existing = await sql<ChecklistRow>(
    `select id, period, label, sort_order, checked_on
     from checklist_items where id = $1 and viewer_sub = $2 and stage = $3`,
    [id, identity.sub, identity.stage],
  );
  if (existing.length === 0) return errorJson("not found", 404);
  const current = existing[0];

  const label = input.label === undefined ? current.label : parseLabel(input.label);
  if (!label) return errorJson("label is required", 400);

  let checkedOn = current.checked_on;
  if (typeof input.checked === "boolean") {
    checkedOn = input.checked ? today : null;
  }

  const rows = await sql<ChecklistRow>(
    `update checklist_items
     set label = $1, checked_on = $2::date
     where id = $3 and viewer_sub = $4 and stage = $5
     returning id, period, label, sort_order, checked_on`,
    [label, checkedOn, id, identity.sub, identity.stage],
  );
  return json({ item: mapChecklist(rows[0], today) });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  const { id } = await context.params;
  const rows = await sql<{ id: string }>(
    `delete from checklist_items where id = $1 and viewer_sub = $2 and stage = $3 returning id`,
    [id, identity.sub, identity.stage],
  );
  if (rows.length === 0) return errorJson("not found", 404);
  return json({ ok: true });
}
