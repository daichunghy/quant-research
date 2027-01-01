import { describe, expect, it } from "vitest";
import { parseDataset } from "../src/dataset/index.js";
import { emitSpssDataList } from "../src/emit/spss-data.js";

const dataset = (...values: string[]) => parseDataset({
  schemaVersion: "agentbiz.dataset.v1",
  columns: [{ name: "answer", role: "other" }],
  rowCount: values.length,
  rows: values.map(answer => ({ answer })),
});

describe("SPSS inline DATA LIST record boundaries", () => {
  it.each(["\n", "\r", "\r\n", "\t", "\u0000", "\u0085", "\u2028", "\u2029"])(
    "rejects record or control separators in a cell: %j", (separator) => {
      const input = dataset("before", "first" + separator + "second");
      expect(() => emitSpssDataList(input)).toThrow(/rows\[1\]\.answer.*control/);
    },
  );
  it("preserves double quotes by choosing a single-quoted field", () => {
    expect(emitSpssDataList(dataset('A "quoted" answer'))).toContain("\n'A \"quoted\" answer'\n");
    expect(emitSpssDataList(dataset("it's fine"))).toContain('\n"it\'s fine"\n');
  });
  it("rejects a value with both quote types rather than rewriting the answer", () => {
    expect(() => emitSpssDataList(dataset('it\'s "quoted"'))).toThrow(/rows\[0\]\.answer.*quote/);
  });
  it("sizes string fields in UTF-8 bytes without changing values", () => {
    const answer = "Việt Nam ".repeat(4);
    const data = dataset(answer);
    const original = JSON.stringify(data);
    const output = emitSpssDataList(data);
    expect(output).toContain(`answer (A${Buffer.byteLength(answer)})`);
    expect(output).toContain(`\n"${answer}"\n`);
    expect(JSON.stringify(data)).toEqual(original);
  });
  it("rejects an inline case greater than 1024 UTF-8 bytes", () => {
    expect(() => emitSpssDataList(dataset("é".repeat(512)))).toThrow(/rows\[0\].*1024/);
    expect(emitSpssDataList(dataset("é".repeat(511)))).toContain("END DATA.");
  });
});
