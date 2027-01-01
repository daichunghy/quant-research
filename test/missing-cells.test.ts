import { describe, expect, it } from "vitest";
import { auditDataset, parseDataset } from "../src/dataset/index.js";
import { emitDatasetCsv, emitSpssDataList } from "../src/emit/index.js";
import { compileRecode } from "../src/recode/index.js";
import { tamInstrument } from "./helpers.js";

const input = {
  schemaVersion: "agentbiz.dataset.v1",
  columns: [
    { name: "toString", role: "id" },
    { name: "constructor", role: "indicator", itemCode: "PU3" },
    { name: "valueOf", role: "other" },
    { name: "PU1", role: "indicator", itemCode: "PU1" },
    { name: "PU2", role: "indicator", itemCode: "PU2" },
  ],
  rows: [
    { PU1: 3, PU2: 3 },
    { toString: "respondent", constructor: 3, valueOf: "text", PU1: 3, PU2: 3 },
    { toString: null, constructor: null, valueOf: null, PU1: 3, PU2: 3 },
  ],
  rowCount: 3,
};

describe("sparse dataset cells with valid Object.prototype column names", () => {
  it("treats omitted cells as missing, not inherited values", () => {
    const audited = auditDataset(input, tamInstrument());
    expect(audited.receipt.counts.missingCells).toBe(2);
    expect(audited.receipt.counts.straightLineRows).toBe(1);
    expect(audited.artifact.straightLineRowIndexes).toEqual([1]);
    expect(audited.artifact.duplicateIdValues).toEqual([]);
    expect(audited.artifact.dataset.rows).toEqual(input.rows);
  });

  it("recodes missing cells to null without changing source rows", () => {
    const dataset = parseDataset(input);
    const recoded = compileRecode({
      schemaVersion: "agentbiz.recode.v1",
      operations: [
        { kind: "reverse-score", itemCode: "PU3", as: "PU3_R" },
        { kind: "copy-as", from: "toString", as: "ID_COPY" },
        { kind: "missing-code", column: "valueOf", sentinels: ["NA"], as: "OTHER_COPY" },
        { kind: "construct-score", constructCode: "PU", as: "PU_MEAN" },
        { kind: "flag-straight-line", as: "STRAIGHT" },
      ],
    }, dataset, tamInstrument());

    expect(recoded.artifact.rows.map(row => row.PU3_R)).toEqual([null, 3, null]);
    expect(recoded.artifact.rows.map(row => row.ID_COPY)).toEqual([null, "respondent", null]);
    expect(recoded.artifact.rows.map(row => row.OTHER_COPY)).toEqual([null, "text", null]);
    expect(recoded.artifact.rows.map(row => row.PU_MEAN)).toEqual([3, 3, 3]);
    expect(recoded.artifact.rows.map(row => row.STRAIGHT)).toEqual([0, 1, 0]);
    expect(dataset.rows).toEqual(input.rows);
  });

  it("emits missing markers and preserves explicit column values", () => {
    const dataset = parseDataset(input);
    expect(emitDatasetCsv(dataset)).toBe(
      "toString,constructor,valueOf,PU1,PU2\n,,,3,3\nrespondent,3,text,3,3\n,,,3,3\n",
    );
    expect(emitSpssDataList(dataset)).toContain('BEGIN DATA\n. . . 3 3\n"respondent" 3 "text" 3 3\n. . . 3 3\nEND DATA.');
  });
});
