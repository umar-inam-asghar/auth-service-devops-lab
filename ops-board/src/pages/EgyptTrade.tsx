import { useEffect, useState, type FormEvent } from "react";
import { loadEgypt, saveEgypt, type EgyptItem } from "../lib/storage";
import { BOARD_TZ, todayIso, todayLabel } from "../lib/time";

const KINDS: EgyptItem["kind"][] = ["coordination", "blocker", "follow-up", "ping"];

function newItem(): EgyptItem {
  return {
    id: crypto.randomUUID(),
    title: "",
    owner: "",
    kind: "coordination",
    notes: "",
    done: false,
  };
}

export function EgyptTrade() {
  const date = todayIso();
  const [items, setItems] = useState<EgyptItem[]>([]);
  const [draft, setDraft] = useState<EgyptItem>(newItem);

  useEffect(() => {
    setItems(loadEgypt(date).items);
  }, [date]);

  function persist(next: EgyptItem[]) {
    setItems(next);
    saveEgypt({ date, items: next });
  }

  function add(event: FormEvent) {
    event.preventDefault();
    if (!draft.title.trim()) return;
    persist([{ ...draft, title: draft.title.trim() }, ...items]);
    setDraft(newItem());
  }

  function patch(id: string, change: Partial<EgyptItem>) {
    persist(items.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }

  const open = items.filter((item) => !item.done).length;

  return (
    <section className="panel">
      <h2 style={{ textTransform: "uppercase", letterSpacing: "0.06em", fontSize: 15 }}>
        EgyptTrade daily coordination
      </h2>
      <p className="muted" style={{ marginTop: 8 }}>
        {todayLabel()} · {BOARD_TZ}. Today’s pings, blockers, and follow-ups — not a Jira
        board. Stored in this browser for this date.
      </p>
      <p className="note">{open} open · {items.length} total today</p>

      <form className="stack" onSubmit={add} style={{ marginTop: 16 }}>
        <label>
          Item
          <input
            value={draft.title}
            placeholder="Confirm cut-off with Cairo ops"
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            required
          />
        </label>
        <div className="row">
          <label style={{ flex: 1 }}>
            Owner
            <input
              value={draft.owner}
              onChange={(event) => setDraft({ ...draft, owner: event.target.value })}
            />
          </label>
          <label style={{ flex: 1 }}>
            Kind
            <select
              value={draft.kind}
              onChange={(event) =>
                setDraft({ ...draft, kind: event.target.value as EgyptItem["kind"] })
              }
            >
              {KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {kind}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Notes
          <textarea
            rows={2}
            value={draft.notes}
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
          />
        </label>
        <div>
          <button type="submit" className="btn primary">
            Add to today
          </button>
        </div>
      </form>

      <ul className="items">
        {items.length === 0 ? (
          <li className="muted">Nothing on today’s board yet.</li>
        ) : (
          items.map((item) => (
            <li key={item.id} className={item.done ? "item done" : "item"}>
              <p className="kind">
                {item.kind}
                {item.owner ? ` · ${item.owner}` : ""}
              </p>
              <h3>{item.title}</h3>
              {item.notes ? <p className="muted">{item.notes}</p> : null}
              <div className="row" style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => patch(item.id, { done: !item.done })}
                >
                  {item.done ? "Reopen" : "Complete"}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => persist(items.filter((row) => row.id !== item.id))}
                >
                  Remove
                </button>
              </div>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
