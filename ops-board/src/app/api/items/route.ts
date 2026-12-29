import { errorJson, json, requireViewer } from "../../../lib/auth";
import { sql } from "../../../lib/db";
import { mapItem } from "../../../lib/map";
import { todayInBoardTz } from "../../../lib/time";
import { MAX_ITEMS } from "../../../lib/types";
import {
  parseBody,
  parseDueDate,
  parseJiraKey,
  parseOwner,
  parseStatus,
  parseTitle,
  parseType,
} from "../../../lib/validate";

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

export async function GET(request: Request) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;

  const url = new URL(request.url);
  const view = url.searchParams.get("view") === "pending_today" ? "pending_today" : "all";
  const status = url.searchParams.get("status");

  let rows: ItemRow[];
  if (view === "pending_today") {
    const today = todayInBoardTz();
    rows = await sql<ItemRow>(
      `select ${ITEM_SELECT}
       from items
       where viewer_sub = $1 and stage = $2
         and status <> 'done'
         and due_date is not null
         and due_date <= $3::date
       order by due_date asc, created_at asc`,
      [identity.sub, identity.stage, today],
    );
  } else if (status === "open" || status === "waiting" || status === "done") {
    rows = await sql<ItemRow>(
      `select ${ITEM_SELECT}
       from items
       where viewer_sub = $1 and stage = $2 and status = $3
       order by due_date nulls last, created_at desc`,
      [identity.sub, identity.stage, status],
    );
  } else {
    rows = await sql<ItemRow>(
      `select ${ITEM_SELECT}
       from items
       where viewer_sub = $1 and stage = $2
       order by
         case status when 'open' then 0 when 'waiting' then 1 else 2 end,
         due_date nulls last,
         created_at desc`,
      [identity.sub, identity.stage],
    );
  }

  return json({ view, today: todayInBoardTz(), items: rows.map(mapItem) });
}

export async function POST(request: Request) {
  const identity = await requireViewer(request);
  if (identity instanceof Response) return identity;

  const [{ count }] = await sql<{ count: string }>(
    `select count(*)::text as count from items where viewer_sub = $1 and stage = $2`,
    [identity.sub, identity.stage],
  );
  if (Number(count) >= MAX_ITEMS) {
    return errorJson("item limit reached", 400);
  }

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
  const title = parseTitle(input.title);
  const type = parseType(input.type);
  const status = parseStatus(input.status) ?? "open";
  const dueDate = parseDueDate(input.dueDate ?? null);
  const jiraKey = parseJiraKey(input.jiraKey ?? null);
  if (!title) return errorJson("title is required", 400);
  if (!type) return errorJson("type is required", 400);
  if (dueDate === undefined) return errorJson("due date must be YYYY-MM-DD", 400);
  if (jiraKey === undefined) return errorJson("jira key looks invalid", 400);

  const id = crypto.randomUUID();
  const rows = await sql<ItemRow>(
    `insert into items (
       id, viewer_sub, stage, title, body, item_type, due_date, owner_name, jira_key, status
     ) values ($1, $2, $3, $4, $5, $6, $7::date, $8, $9, $10)
     returning ${ITEM_SELECT}`,
    [
      id,
      identity.sub,
      identity.stage,
      title,
      parseBody(input.body),
      type,
      dueDate,
      parseOwner(input.owner) || (identity.kind === "person" ? identity.name : ""),
      jiraKey,
      status,
    ],
  );
  return json({ item: mapItem(rows[0]) }, 201);
}
