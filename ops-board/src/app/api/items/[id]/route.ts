import { errorJson, json, requireViewer } from "../../../../lib/auth";
import { sql } from "../../../../lib/db";
import { mapItem } from "../../../../lib/map";
import { dateOnly } from "../../../../lib/time";
import {
  parseBody,
  parseDueDate,
  parseJiraKey,
  parseOwner,
  parseStatus,
  parseTitle,
  parseType,
} from "../../../../lib/validate";

export const dynamic = "force-dynamic";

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

const ITEM_SELECT = `id, title, body, item_type, due_date, owner_name, jira_key, status, created_at, updated_at`;

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  const { id } = await context.params;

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

  const existing = await sql<ItemRow>(
    `select ${ITEM_SELECT} from items where id = $1 and viewer_sub = $2 and stage = $3`,
    [id, identity.sub, identity.stage],
  );
  if (existing.length === 0) return errorJson("not found", 404);
  const current = existing[0];

  const title = input.title === undefined ? current.title : parseTitle(input.title);
  const type = input.type === undefined ? current.item_type : parseType(input.type);
  const status = input.status === undefined ? current.status : parseStatus(input.status);
  const dueDate =
    input.dueDate === undefined ? dateOnly(current.due_date) : parseDueDate(input.dueDate);
  const jiraKey =
    input.jiraKey === undefined ? current.jira_key : parseJiraKey(input.jiraKey);
  const owner = input.owner === undefined ? current.owner_name : parseOwner(input.owner);
  const itemBody = input.body === undefined ? current.body : parseBody(input.body);

  if (!title) return errorJson("title is required", 400);
  if (!type) return errorJson("type is required", 400);
  if (!status) return errorJson("status is required", 400);
  if (dueDate === undefined) return errorJson("due date must be YYYY-MM-DD", 400);
  if (jiraKey === undefined) return errorJson("jira key looks invalid", 400);

  const rows = await sql<ItemRow>(
    `update items
     set title = $1,
         body = $2,
         item_type = $3,
         due_date = $4::date,
         owner_name = $5,
         jira_key = $6,
         status = $7,
         updated_at = now()
     where id = $8 and viewer_sub = $9 and stage = $10
     returning ${ITEM_SELECT}`,
    [
      title,
      itemBody,
      type,
      dueDate,
      owner,
      jiraKey,
      status,
      id,
      identity.sub,
      identity.stage,
    ],
  );
  if (rows.length === 0) return errorJson("not found", 404);
  return json({ item: mapItem(rows[0]) });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;
  const { id } = await context.params;
  const rows = await sql<{ id: string }>(
    `delete from items where id = $1 and viewer_sub = $2 and stage = $3 returning id`,
    [id, identity.sub, identity.stage],
  );
  if (rows.length === 0) return errorJson("not found", 404);
  return json({ ok: true });
}
