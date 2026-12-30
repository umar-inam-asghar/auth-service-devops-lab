import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as XLSX from "xlsx";
import { parseWorkbook, sheetToWorkbookBuffer } from "../src/lib/excel.ts";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", ".tmp");
mkdirSync(dir, { recursive: true });
const inputPath = join(dir, "sample-mts.xlsx");
const exportPath = join(dir, "exported-mts.xlsx");

const source = [
  ["ID", "Task", "Owner", "Status", "Due", "Notes"],
  ["MTS-1", "Confirm cut-off", "Umar", "Open", "2026-12-30", "Cairo ops"],
  ["MTS-2", "SWIFT status", "Sara", "Done", "2026-12-29", ""],
];
const made = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(made, XLSX.utils.aoa_to_sheet(source), "Tracking");
writeFileSync(inputPath, Buffer.from(XLSX.write(made, { type: "array", bookType: "xlsx" })));

function toArrayBuffer(buf) {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

const parsed = parseWorkbook(toArrayBuffer(readFileSync(inputPath)), "sample-mts.xlsx");
if (parsed.sheetName !== "Tracking") throw new Error("sheet name");
if (parsed.headers[1] !== "Task") throw new Error("headers");
if (parsed.rows.length !== 2) throw new Error("row count");

parsed.rows[0][3] = "Waiting";
writeFileSync(exportPath, sheetToWorkbookBuffer(parsed));

const again = parseWorkbook(toArrayBuffer(readFileSync(exportPath)), "exported-mts.xlsx");
if (again.rows[0][3] !== "Waiting") throw new Error("export did not keep edit");
if (again.rows[1][0] !== "MTS-2") throw new Error("second row lost");

console.log("excel upload/edit/export ok");
console.log("  input ", inputPath);
console.log("  export", exportPath);
