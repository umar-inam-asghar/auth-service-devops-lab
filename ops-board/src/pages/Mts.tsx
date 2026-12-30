import { useEffect, useRef, useState } from "react";
import {
  downloadSheet,
  emptySheet,
  openRowCount,
  parseWorkbook,
  type MtsSheet,
} from "../lib/excel";
import { loadMts, saveMts } from "../lib/storage";

export function Mts() {
  const [sheet, setSheet] = useState<MtsSheet | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSheet(loadMts());
  }, []);

  function persist(next: MtsSheet | null) {
    setSheet(next);
    saveMts(next);
  }

  async function onFile(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setError("Upload an .xlsx file (Excel workbook).");
      return;
    }
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseWorkbook(buffer, file.name);
      persist(parsed);
      setNotice(
        `Loaded ${parsed.rows.length} rows from “${parsed.sheetName}”. First-row headers are used as-is. If your MTS columns differ later, we can add a remap step.`,
      );
    } catch {
      setError("Could not read that workbook.");
    }
  }

  function updateCell(rowIndex: number, colIndex: number, value: string) {
    if (!sheet) return;
    const rows = sheet.rows.map((row, i) =>
      i === rowIndex ? row.map((cell, j) => (j === colIndex ? value : cell)) : row,
    );
    persist({ ...sheet, rows });
  }

  function addRow() {
    const base = sheet ?? emptySheet();
    persist({
      ...base,
      rows: [...base.rows, base.headers.map(() => "")],
    });
  }

  function removeRow(rowIndex: number) {
    if (!sheet) return;
    persist({ ...sheet, rows: sheet.rows.filter((_, i) => i !== rowIndex) });
  }

  const open = sheet ? openRowCount(sheet.rows, sheet.headers) : 0;

  return (
    <section className="panel">
      <h2 style={{ textTransform: "uppercase", letterSpacing: "0.06em", fontSize: 15 }}>
        MTS work
      </h2>
      <p className="muted" style={{ marginTop: 8 }}>
        Upload your MTS tracking Excel. It is read in this browser only. Edit the table, then
        download an updated .xlsx — the sheet stays the source of truth.
      </p>
      <div className="row" style={{ marginTop: 16 }}>
        <label className="btn primary file">
          Upload .xlsx
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={(event) => void onFile(event.target.files?.[0])}
          />
        </label>
        <button type="button" className="btn" onClick={addRow}>
          Add row
        </button>
        <button
          type="button"
          className="btn"
          disabled={!sheet}
          onClick={() => sheet && downloadSheet(sheet)}
        >
          Download .xlsx
        </button>
        <button
          type="button"
          className="btn"
          disabled={!sheet}
          onClick={() => {
            persist(null);
            if (inputRef.current) inputRef.current.value = "";
            setNotice("Cleared the local copy. Your original file is unchanged.");
          }}
        >
          Clear local copy
        </button>
      </div>
      {notice ? <p className="banner">{notice}</p> : null}
      {error ? <p className="banner">{error}</p> : null}
      {!sheet ? (
        <p className="note">
          No sheet loaded. Upload an .xlsx, or add a row to start a generic tracker (ID, Task,
          Owner, Status, Due, Notes).
        </p>
      ) : (
        <>
          <p className="note">
            File: {sheet.fileName} · sheet: {sheet.sheetName} · {sheet.rows.length} rows · {open}{" "}
            open
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {sheet.headers.map((header) => (
                    <th key={header}>{header}</th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {sheet.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.map((cell, colIndex) => (
                      <td key={colIndex}>
                        <input
                          value={cell}
                          onChange={(event) =>
                            updateCell(rowIndex, colIndex, event.target.value)
                          }
                        />
                      </td>
                    ))}
                    <td>
                      <button type="button" className="btn" onClick={() => removeRow(rowIndex)}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
