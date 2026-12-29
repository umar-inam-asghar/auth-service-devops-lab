create table if not exists items (
  id text primary key,
  viewer_sub text not null,
  stage text not null default 'production',
  title text not null,
  body text not null default '',
  item_type text not null,
  due_date date,
  owner_name text not null default '',
  jira_key text,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint items_type_check check (item_type in ('ticket', 'reminder', 'query', 'meeting_followup')),
  constraint items_status_check check (status in ('open', 'waiting', 'done'))
);

create index if not exists items_viewer_stage_status
  on items (viewer_sub, stage, status, due_date);

create table if not exists checklist_items (
  id text primary key,
  viewer_sub text not null,
  stage text not null default 'production',
  period text not null,
  label text not null,
  sort_order integer not null,
  checked_on date,
  created_at timestamptz not null default now(),
  constraint checklist_period_check check (period in ('morning', 'evening'))
);

create index if not exists checklist_viewer_period
  on checklist_items (viewer_sub, stage, period, sort_order);
