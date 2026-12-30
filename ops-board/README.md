# Ops board (frontend)

Three sections:

1. **Home** — what each area is for, with open-row counts
2. **MTS work** — upload an MTS tracking `.xlsx`, edit in the browser, download an updated workbook
3. **EgyptTrade** — daily coordination for today (Asia/Karachi), stored in `localStorage`

No server or database in this version. The Excel file stays the source of truth.

If your MTS sheet uses different headers, they are kept as the first row. A new blank table uses: ID, Task, Owner, Status, Due, Notes. Column remap can be added later.

## Local

```bash
cd ops-board
npm install
npm run dev
```

Open the URL Vite prints (usually http://127.0.0.1:5173).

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
