import type { CellValue } from "./types.js";

/** Sparse rows may omit cells. Never mistake an inherited property for a response. */
export function readCell(row: Readonly<Record<string, CellValue>>, column: string): CellValue | undefined {
  return Object.hasOwn(row, column) ? row[column] : undefined;
}
