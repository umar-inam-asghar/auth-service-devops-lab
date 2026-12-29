"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { parsePastedWork } from "../lib/paste";
import {
  STATUS_LABELS,
  TYPE_LABELS,
  type ChecklistItem,
  type ChecklistPeriod,
  type ItemStatus,
  type ItemType,
  type WorkItem,
} from "../lib/types";

type Me = {
  name: string;
  email: string;
  simulated: boolean;
  today: string;
  todayLabel: string;
  timezone: string;
};

type ListView = "pending_today" | "all" | "open" | "waiting" | "done";

const TYPE_OPTIONS: ItemType[] = ["ticket", "reminder", "query", "meeting_followup"];
const STATUS_OPTIONS: ItemStatus[] = ["open", "waiting", "done"];

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      accept: "application/json",
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

function emptyForm(): {
  paste: string;
  title: string;
  body: string;
  type: ItemType;
  dueDate: string;
  owner: string;
  jiraKey: string;
  status: ItemStatus;
} {
  return {
    paste: "",
    title: "",
    body: "",
    type: "ticket",
    dueDate: "",
    owner: "",
    jiraKey: "",
    status: "open",
  };
}

export function Board() {
  const [me, setMe] = useState<Me | null>(null);
  const [items, setItems] = useState<WorkItem[]>([]);
  const [checklists, setChecklists] = useState<ChecklistItem[]>([]);
  const [view, setView] = useState<ListView>("pending_today");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<WorkItem>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadChecklists = useCallback(async () => {
    const data = await api<{ items: ChecklistItem[] }>("/api/checklists");
    setChecklists(data.items);
  }, []);

  const loadItems = useCallback(async (nextView: ListView) => {
    const query =
      nextView === "pending_today"
        ? "view=pending_today"
        : nextView === "all"
          ? "view=all"
          : `status=${nextView}`;
    const data = await api<{ items: WorkItem[] }>(`/api/items?${query}`);
    setItems(data.items);
    return data.items;
  }, []);

  const loadAll = useCallback(async () => {
    setError(null);
    const [meData] = await Promise.all([
      api<Me>("/api/me"),
      loadChecklists(),
      loadItems(view),
    ]);
    setMe(meData);
  }, [loadChecklists, loadItems, view]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    loadAll()
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadAll]);

  function flash(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 4000);
  }

  async function refreshPendingToday() {
    setRefreshing(true);
    setError(null);
    setView("pending_today");
    try {
      const next = await loadItems("pending_today");
      flash(
        next.length === 0
          ? "Nothing pending today — no open or waiting items due today or overdue."
          : `${next.length} pending today (due today or overdue, not done).`,
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Refresh failed");
    } finally {
      setRefreshing(false);
    }
  }

  function applyPaste(text: string) {
    const parsed = parsePastedWork(text);
    setForm((prev) => ({
      ...prev,
      paste: text,
      title: parsed.title || prev.title,
      body: parsed.body,
      type: parsed.type,
      jiraKey: parsed.jiraKey || prev.jiraKey,
    }));
  }

  async function saveItem(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api("/api/items", {
        method: "POST",
        body: JSON.stringify({
          title: form.title || parsePastedWork(form.paste).title,
          body: form.body,
          type: form.type,
          dueDate: form.dueDate || null,
          owner: form.owner || me?.name || "",
          jiraKey: form.jiraKey || null,
          status: form.status,
        }),
      });
      setForm(emptyForm());
      await loadItems(view);
      flash("Item saved.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  }

  async function patchItem(id: string, patch: Record<string, unknown>) {
    setError(null);
    try {
      await api(`/api/items/${id}`, { method: "PATCH", body: JSON.stringify(patch) });
      setEditingId(null);
      await loadItems(view);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  }

  async function deleteItem(id: string) {
    if (!window.confirm("Remove this item from the board?")) return;
    try {
      await api(`/api/items/${id}`, { method: "DELETE" });
      await loadItems(view);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  const morning = useMemo(
    () => checklists.filter((item) => item.period === "morning"),
    [checklists],
  );
  const evening = useMemo(
    () => checklists.filter((item) => item.period === "evening"),
    [checklists],
  );

  return (
    <div className="shell">
      <header className="top">
        <div>
          <p className="eyebrow">Personal ops board</p>
          <h1>Ops desk</h1>
          <p className="lede">
            Capture work from group chat, meetings, and SQL or ticket paragraphs. Not a Jira
            clone — a desk for what you will actually do. Paste from Cursor or chat; nothing is
            scraped automatically.
          </p>
        </div>
        <div className="top-meta">
          <p className="date">{me?.todayLabel ?? "…"}</p>
          <p className="tz">{me?.timezone ?? "Asia/Karachi"}</p>
          <p className="who">
            {me?.name ?? "Loading"}
            {me?.simulated ? " · simulated local viewer" : ""}
          </p>
          <button
            type="button"
            className="btn primary"
            onClick={() => void refreshPendingToday()}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing…" : "Refresh pending today"}
          </button>
        </div>
      </header>

      {me?.simulated ? (
        <p className="banner">
          Local preview uses a simulated viewer. After publish, only your Grok Build sign-in
          opens this private board.
        </p>
      ) : null}
      {notice ? <p className="banner ok">{notice}</p> : null}
      {error ? <p className="banner bad">{error}</p> : null}

      {loading ? (
        <p className="muted">Loading board…</p>
      ) : (
        <>
          <section className="desk">
            <ChecklistColumn
              title="Morning"
              hint="Checks reset each calendar day (Asia/Karachi). Edit labels any time."
              period="morning"
              items={morning}
              onChange={loadChecklists}
              onError={setError}
            />
            <form className="capture" onSubmit={(event) => void saveItem(event)}>
              <div className="section-head">
                <h2>Capture</h2>
                <p>Paste from Cursor, chat, a meeting note, or a ticket/SQL paragraph.</p>
              </div>
              <label>
                Paste
                <textarea
                  rows={7}
                  value={form.paste}
                  placeholder={"AUTH-184 login timeout on staging\nNeed a query for failed attempts after 18:00 PKT…"}
                  onChange={(event) => applyPaste(event.target.value)}
                />
              </label>
              <div className="grid-2">
                <label>
                  Title
                  <input
                    value={form.title}
                    onChange={(event) => setForm({ ...form, title: event.target.value })}
                    required
                  />
                </label>
                <label>
                  Type
                  <select
                    value={form.type}
                    onChange={(event) =>
                      setForm({ ...form, type: event.target.value as ItemType })
                    }
                  >
                    {TYPE_OPTIONS.map((type) => (
                      <option key={type} value={type}>
                        {TYPE_LABELS[type]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Body
                <textarea
                  rows={4}
                  value={form.body}
                  onChange={(event) => setForm({ ...form, body: event.target.value })}
                />
              </label>
              <div className="grid-4">
                <label>
                  Due date
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
                  />
                </label>
                <label>
                  Owner
                  <input
                    value={form.owner}
                    placeholder={me?.name}
                    onChange={(event) => setForm({ ...form, owner: event.target.value })}
                  />
                </label>
                <label>
                  Jira key
                  <input
                    value={form.jiraKey}
                    placeholder="PROJ-123"
                    onChange={(event) => setForm({ ...form, jiraKey: event.target.value })}
                  />
                </label>
                <label>
                  Status
                  <select
                    value={form.status}
                    onChange={(event) =>
                      setForm({ ...form, status: event.target.value as ItemStatus })
                    }
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="actions">
                <button type="submit" className="btn primary" disabled={saving}>
                  {saving ? "Saving…" : "Save item"}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setForm(emptyForm())}
                >
                  Clear
                </button>
              </div>
            </form>
            <ChecklistColumn
              title="Evening"
              hint="Park unfinished work and capture follow-ups before you close the laptop."
              period="evening"
              items={evening}
              onChange={loadChecklists}
              onError={setError}
            />
          </section>

          <section className="work">
            <div className="section-head row">
              <div>
                <h2>
                  {view === "pending_today"
                    ? "Pending today"
                    : view === "all"
                      ? "All items"
                      : STATUS_LABELS[view]}
                </h2>
                <p>
                  {view === "pending_today"
                    ? "Due today or overdue, and not done."
                    : "Filter the board. Pending today is the working set."}
                </p>
              </div>
              <div className="tabs" role="tablist">
                {(
                  [
                    ["pending_today", "Pending today"],
                    ["open", "Open"],
                    ["waiting", "Waiting"],
                    ["done", "Done"],
                    ["all", "All"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={view === key ? "tab on" : "tab"}
                    onClick={() => setView(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {items.length === 0 ? (
              <p className="empty">
                {view === "pending_today"
                  ? "Clear. Nothing is due today or overdue."
                  : "No items in this view. Paste something into Capture."}
              </p>
            ) : (
              <ul className="items">
                {items.map((item) => {
                  const overdue =
                    item.dueDate !== null &&
                    me !== null &&
                    item.dueDate < me.today &&
                    item.status !== "done";
                  const dueToday = item.dueDate === me?.today && item.status !== "done";
                  const editing = editingId === item.id;
                  return (
                    <li key={item.id} className={`item status-${item.status}`}>
                      <div className="item-top">
                        <span className="type">{TYPE_LABELS[item.type]}</span>
                        {item.jiraKey ? <span className="jira">{item.jiraKey}</span> : null}
                        {item.dueDate ? (
                          <span className={overdue ? "due late" : dueToday ? "due today" : "due"}>
                            {overdue ? "Overdue " : dueToday ? "Due today " : "Due "}
                            {item.dueDate}
                          </span>
                        ) : (
                          <span className="due muted">No due date</span>
                        )}
                        <span className="owner">{item.owner || "Unassigned"}</span>
                      </div>
                      {editing ? (
                        <div className="edit">
                          <input
                            value={draft.title ?? item.title}
                            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                          />
                          <textarea
                            rows={4}
                            value={draft.body ?? item.body}
                            onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                          />
                          <div className="grid-4">
                            <select
                              value={draft.type ?? item.type}
                              onChange={(event) =>
                                setDraft({ ...draft, type: event.target.value as ItemType })
                              }
                            >
                              {TYPE_OPTIONS.map((type) => (
                                <option key={type} value={type}>
                                  {TYPE_LABELS[type]}
                                </option>
                              ))}
                            </select>
                            <input
                              type="date"
                              value={draft.dueDate === undefined ? (item.dueDate ?? "") : (draft.dueDate ?? "")}
                              onChange={(event) =>
                                setDraft({ ...draft, dueDate: event.target.value || null })
                              }
                            />
                            <input
                              value={draft.owner ?? item.owner}
                              onChange={(event) => setDraft({ ...draft, owner: event.target.value })}
                            />
                            <input
                              value={draft.jiraKey === undefined ? (item.jiraKey ?? "") : (draft.jiraKey ?? "")}
                              onChange={(event) =>
                                setDraft({ ...draft, jiraKey: event.target.value || null })
                              }
                            />
                          </div>
                          <div className="actions">
                            <button
                              type="button"
                              className="btn primary"
                              onClick={() =>
                                void patchItem(item.id, {
                                  title: draft.title ?? item.title,
                                  body: draft.body ?? item.body,
                                  type: draft.type ?? item.type,
                                  dueDate:
                                    draft.dueDate === undefined ? item.dueDate : draft.dueDate,
                                  owner: draft.owner ?? item.owner,
                                  jiraKey:
                                    draft.jiraKey === undefined ? item.jiraKey : draft.jiraKey,
                                })
                              }
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="btn"
                              onClick={() => {
                                setEditingId(null);
                                setDraft({});
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <h3>{item.title}</h3>
                          {item.body ? <p className="body">{item.body}</p> : null}
                        </>
                      )}
                      <div className="item-actions">
                        {STATUS_OPTIONS.map((status) => (
                          <button
                            key={status}
                            type="button"
                            className={item.status === status ? "chip on" : "chip"}
                            onClick={() => void patchItem(item.id, { status })}
                          >
                            {STATUS_LABELS[status]}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="chip"
                          onClick={() => {
                            setEditingId(item.id);
                            setDraft({});
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="chip danger"
                          onClick={() => void deleteItem(item.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function ChecklistColumn({
  title,
  hint,
  period,
  items,
  onChange,
  onError,
}: {
  title: string;
  hint: string;
  period: ChecklistPeriod;
  items: ChecklistItem[];
  onChange: () => Promise<void>;
  onError: (message: string | null) => void;
}) {
  const [adding, setAdding] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const done = items.filter((item) => item.checked).length;

  async function toggle(item: ChecklistItem) {
    try {
      await api(`/api/checklists/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ checked: !item.checked }),
      });
      await onChange();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Checklist update failed");
    }
  }

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!adding.trim()) return;
    try {
      await api("/api/checklists", {
        method: "POST",
        body: JSON.stringify({ period, label: adding.trim() }),
      });
      setAdding("");
      await onChange();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Could not add checklist item");
    }
  }

  async function saveLabel(id: string) {
    try {
      await api(`/api/checklists/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ label: editLabel }),
      });
      setEditingId(null);
      await onChange();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Could not edit item");
    }
  }

  async function remove(id: string) {
    try {
      await api(`/api/checklists/${id}`, { method: "DELETE" });
      await onChange();
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Could not remove item");
    }
  }

  return (
    <aside className="checklist">
      <div className="section-head">
        <h2>{title}</h2>
        <p>
          {done}/{items.length} today. {hint}
        </p>
      </div>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <label className={item.checked ? "checked" : ""}>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => void toggle(item)}
              />
              {editingId === item.id ? (
                <input
                  className="inline"
                  value={editLabel}
                  autoFocus
                  onChange={(event) => setEditLabel(event.target.value)}
                  onBlur={() => void saveLabel(item.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void saveLabel(item.id);
                    }
                    if (event.key === "Escape") setEditingId(null);
                  }}
                />
              ) : (
                <span>{item.label}</span>
              )}
            </label>
            <span className="row-tools">
              <button
                type="button"
                className="text-btn"
                onClick={() => {
                  setEditingId(item.id);
                  setEditLabel(item.label);
                }}
              >
                Edit
              </button>
              <button type="button" className="text-btn" onClick={() => void remove(item.id)}>
                Remove
              </button>
            </span>
          </li>
        ))}
      </ul>
      <form onSubmit={(event) => void add(event)} className="add">
        <input
          value={adding}
          placeholder="Add a step"
          onChange={(event) => setAdding(event.target.value)}
        />
        <button type="submit" className="btn">
          Add
        </button>
      </form>
    </aside>
  );
}
