import * as XLSX from "xlsx";

export const GENERIC_HEADERS = ["ID", "Task", "Owner", "Status", "Due", "Notes"] as const;

export type MtsSheet = {
  fileName: string;
  sheetName: string;
  headers: string[];
  rows: string[][];
};

function cellText(value: unknown): string {
  if (value == null) return "";
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).trim();
}

function uniqueHeaders(raw: string[]): string[] {
  const seen = new Map<string, number>();
  return raw.map((name, index) => {
    const base = name || `Column ${index + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base} (${count + 1})`;
  });
}

export function emptySheet(fileName = "mts-tracking.xlsx"): MtsSheet {
  return {
    fileName,
    sheetName: "MTS",
    headers: [...GENERIC_HEADERS],
    rows: [],
  };
}

export function parseWorkbook(buffer: ArrayBuffer, fileName: string): MtsSheet {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = workbook.SheetNames[0] ?? "MTS";
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return emptySheet(fileName);

  const table = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    raw: false,
    blankrows: false,
  }) as unknown[][];

  if (table.length === 0) {
    return emptySheet(fileName);
  }

  const headerRow = table[0].map((cell) => cellText(cell));
  const hasAnyHeader = headerRow.some((cell) => cell !== "");
  const headers = uniqueHeaders(
    hasAnyHeader ? headerRow : GENERIC_HEADERS.map((h) => h),
  );
  const dataRows = (hasAnyHeader ? table.slice(1) : table).map((row) => {
    const cells = Array.isArray(row) ? row : [];
    return headers.map((_, i) => cellText(cells[i]));
  });

  return { fileName, sheetName, headers, rows: dataRows };
}

export function sheetToWorkbookBuffer(sheet: MtsSheet): Uint8Array {
  const aoa = [sheet.headers, ...sheet.rows];
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);
  const workbook = XLSX.utils.book_new();
  const name = sheet.sheetName.slice(0, 31) || "MTS";
  XLSX.utils.book_append_sheet(workbook, worksheet, name);
  return asBytes(XLSX.write(workbook, { type: "array", bookType: "xlsx" }));
}

function asBytes(out: unknown): Uint8Array {
  if (out instanceof ArrayBuffer) return new Uint8Array(out);
  if (ArrayBuffer.isView(out)) {
    return new Uint8Array(out.buffer, out.byteOffset, out.byteLength);
  }
  if (Array.isArray(out)) return Uint8Array.from(out as number[]);
  throw new Error("could not encode workbook");
}

export function downloadSheet(sheet: MtsSheet): void {
  const buffer = sheetToWorkbookBuffer(sheet);
  const copy = new ArrayBuffer(buffer.byteLength);
  new Uint8Array(copy).set(buffer);
  const blob = new Blob([copy], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = sheet.fileName.endsWith(".xlsx") ? sheet.fileName : `${sheet.fileName}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

export function openRowCount(rows: string[][], headers: string[]): number {
  const statusIndex = headers.findIndex((h) => h.toLowerCase() === "status");
  if (statusIndex < 0) {
    return rows.filter((row) => row.some((cell) => cell !== "")).length;
  }
  return rows.filter((row) => {
    const status = (row[statusIndex] ?? "").toLowerCase();
    const empty = row.every((cell) => cell === "");
    return !empty && status !== "done" && status !== "closed" && status !== "complete";
  }).length;
}
