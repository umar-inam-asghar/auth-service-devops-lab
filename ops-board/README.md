# Ops board (frontend)

Three sections:

1. **Home** — what each area is for, with open-row counts
2. **MTS work** — upload an MTS tracking `.xlsx`, edit in the browser, download an updated workbook
3. **EgyptTrade** — daily coordination for today (Asia/Karachi), stored in `localStorage`

No server or database in this version. The Excel file stays the source of truth.

If your MTS sheet uses different headers, they are kept as the first row. A new blank table uses: ID, Task, Owner, Status, Due, Notes. Column remap can be added later.

## Local

Do **not** open http://localhost:43123 — that was the old Next.js preview and returns `ERR_EMPTY_RESPONSE`.

```bash
cd ops-board
npm install
npm run dev
```

Then open **http://localhost:5173/** (binds `0.0.0.0:5173`).

```bash
npm run test:excel   # sample .xlsx round-trip: upload parse → edit → export
npm run build
npm run preview
```

### MTS upload / export

1. Open **MTS work**
2. Upload `.xlsx`
3. Edit cells, add/remove rows
4. **Download .xlsx** and open it in Excel — edits should be there

## Vercel Hobby

1. Push this repo to GitHub
2. [Import the project](https://vercel.com/new) on Vercel
3. Root directory: `ops-board`
4. Framework: Vite (build `npm run build`, output `dist`)
5. Deploy

`vercel.json` rewrites all routes to `index.html` for the Home / MTS / EgyptTrade tabs.
