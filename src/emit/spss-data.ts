import { readCell } from "../core/cell.js";
import { ContractValidationError, ERROR_CODES, finding } from "../core/errors.js";
import type { Dataset } from "../core/types.js";

const INLINE_RECORD_BYTE_LIMIT = 1024;

function spssName(name: string): string {
  return name.slice(0, 64);
}

function unsupported(path: string, message: string): never {
  throw new ContractValidationError([
    finding(ERROR_CODES.unsupported_inline_data, path, `${message} Use the original JSON or CSV for a separate reviewed import.`),
  ]);
}

function quoteData(value: string, path: string): string {
  // DATA LIST LIST has one case per physical record; never emit raw record
  // separators or control characters into the inline syntax.
  if (/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(value)) {
    unsupported(path, "SPSS inline data cannot contain record separators or control characters.");
  }
  if (value.includes('"')) {
    if (value.includes("'")) {
      unsupported(path, "SPSS inline data cannot safely encode both quote types in this exporter.");
    }
    return `'${value}'`;
  }
  return `"${value}"`;
}

export function emitSpssDataList(dataset: Dataset): string {
  const specs = dataset.columns.map((column) => {
    let text = column.role === "id" || column.role === "demographic";
    let width = 24;
    for (const row of dataset.rows) {
      const value = readCell(row, column.name);
      if (typeof value === "string") {
        text = true;
        // SPSS string widths are byte counts for UTF-8 input.
        width = Math.max(width, Buffer.byteLength(value, "utf8"));
      }
    }
    return text ? `${spssName(column.name)} (A${width})` : spssName(column.name);
  });
  const lines: string[] = [
    "* AgentBiz quant-research DATA LIST. Not executed SPSS output.",
    `DATA LIST LIST / ${specs.join(" ")}.`,
    "BEGIN DATA",
  ];
  for (const [rowIndex, row] of dataset.rows.entries()) {
    const cells = dataset.columns.map((column) => {
      const value = readCell(row, column.name);
      if (value === null || value === undefined) {
        return ".";
      }
      if (typeof value === "number") {
        return String(value);
      }
      return quoteData(value, `rows[${rowIndex}].${column.name}`);
    });
    const record = cells.join(" ");
    if (Buffer.byteLength(record, "utf8") > INLINE_RECORD_BYTE_LIMIT) {
      unsupported(`rows[${rowIndex}]`, "SPSS inline record exceeds 1024 UTF-8 bytes.");
    }
    lines.push(record);
  }
  lines.push("END DATA.");
  return `${lines.join("\n")}\n`;
}
