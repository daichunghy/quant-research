import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import type { Dataset, DatasetColumn, RecodeOperation } from "../src/core/types.js";
import { loadExample } from "./helpers.js";

const exec = promisify(execFile);
const fixture = "examples/service-quality-workflow";
const dataset = loadExample("service-quality-workflow/dataset.json") as Dataset;

async function runCase(columns: readonly DatasetColumn[], operation?: RecodeOperation) {
  const directory = await mkdtemp(join(tmpdir(), "quant-recode-indicator-"));
  try {
    const datasetPath = join(directory, "dataset.json");
    const planPath = join(directory, "plan.json");
    const row = {
      ...dataset.rows[0], id: "VN-01", channel: "Cửa hàng Hà Nội", REL3_QA: 6,
    };
    const snapshot = JSON.stringify({ ...dataset, columns, rowCount: 1, rows: [row] });
    await writeFile(datasetPath, snapshot);
    if (operation) {
      await writeFile(planPath, JSON.stringify({ schemaVersion: "agentbiz.recode.v1", operations: [operation] }));
    }
    try {
      return await exec(process.execPath, [
        "dist/cli.js", "recode", `${fixture}/instrument.json`, datasetPath,
        operation ? planPath : `${fixture}/recode.json`,
      ]);
    } finally {
      expect(await readFile(datasetPath, "utf8")).toBe(snapshot);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

describe("CLI recode indicator selection", () => {
  const reviewColumn = { name: "REL3_QA", role: "score", itemCode: "REL3" } as const;
  const duplicateColumn = { ...reviewColumn, role: "indicator" } as const;
  const operations = [
    { kind: "reverse-score", itemCode: "REL3", as: "REL3_R" },
    { kind: "construct-score", constructCode: "REL", as: "REL_MEAN" },
  ] as const;

  it("ignores a QA score column with a matching item code", async () => {
    const { stdout } = await runCase([reviewColumn, ...dataset.columns]);
    expect(JSON.parse(stdout).artifact.rows).toMatchObject([{
      id: "VN-01", channel: "Cửa hàng Hà Nội",
      REL3: 2, REL3_QA: 6, REL3_R: 6, REL_MEAN: 6,
    }]);
  });

  it.each(operations)("rejects duplicate indicators in a $kind operation", async (operation) => {
    await expect(runCase([duplicateColumn, ...dataset.columns], operation)).rejects.toMatchObject({
      code: 1,
      stdout: "",
      stderr: expect.stringContaining("Multiple indicator columns for REL3: REL3_QA, REL3."),
    });
  });

  it.each(operations)("does not use a QA score as the only input to $kind", async (operation) => {
    // Keep the raw value as metadata, but remove its mapping as a respondent's answer.
    const unbound = dataset.columns.map((column) =>
      column.name === "REL3" ? { name: column.name, role: "other" as const } : column);
    await expect(runCase([reviewColumn, ...unbound], operation)).rejects.toMatchObject({
      code: 1,
      stdout: "",
      stderr: expect.stringContaining("No indicator column mapped to item REL3."),
    });
  });
});
