# Ops desk

Private personal ops board for capturing work from group chat, meetings, and SQL or ticket paragraphs. It is not a Jira clone.

Sign-in is Grok Build (private app). There is no homemade login.

## Daily use

- **Capture:** paste from Cursor or chat. First line becomes the title; a `PROJ-123` key is picked up when present.
- **Refresh pending today:** due today or overdue, and not done. Dates use **Asia/Karachi**.
- **Morning / evening checklists:** seeded with default steps. Edit, add, or remove any row. Checks reset each Karachi calendar day; the list itself persists.

Types: ticket, reminder, query, meeting follow-up. Status: open, waiting, done.

## Local

```bash
npm install
npm run dev
```

Local identity is simulated. Data lives in `.pglite/` until you publish (Postgres is provisioned then).
