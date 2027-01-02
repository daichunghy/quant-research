import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const script = join(root, "scripts", "research-workflow.mjs");

describe("workflow-readiness bundled workflow", () => {
  it("replays the mixed-scale PLS demonstration without altering responses", async () => {
    const first = await mkdtemp(join(tmpdir(), "qr-readiness-"));
    const second = await mkdtemp(join(tmpdir(), "qr-readiness-"));
    const sourcePath = join(root, "examples", "workflow-readiness-dataset.json");
    const source = await readFile(sourcePath, "utf8");
    const dataset = JSON.parse(source);
    try {
      for (const directory of [first, second]) {
        const result = spawnSync(process.execPath, [script, "--workflow", "workflow-readiness", "--out", directory], {
          cwd: root,
          encoding: "utf8",
        });
        expect(result.status, result.stderr || result.stdout).toBe(0);
        expect(result.stdout).toContain("workflow: workflow-readiness (demonstration)");
        expect(result.stdout).toContain("statistical engine executed: false");
      }

      const names = (await readdir(first)).sort();
      expect((await readdir(second)).sort()).toEqual(names);
      for (const name of names) {
        expect(await readFile(join(first, name))).toEqual(await readFile(join(second, name)));
      }

      const summary = JSON.parse(await readFile(join(first, "workflow-summary.json"), "utf8"));
      expect(summary.provenance).toBe("demonstration");
      expect(summary.steps.map((step: { status: string }) => step.status)).toEqual([
        "compiled", "compiled", "compiled", "audited", "compiled", "compiled",
      ]);
      expect(summary.invariants).toEqual({
        rawRows: 4, auditedRows: 4, recodedRows: 4, rawColumns: 18, recodedColumns: 26,
        rowsPreserved: true, rawColumnsPreserved: true, statisticalEngineExecuted: false,
      });
      expect(Object.keys(summary.emitters)).toEqual(["codebook", "dictionary-csv", "dataset-csv", "spss-data", "smartpls"]);

      const audit = JSON.parse(await readFile(join(first, "dataset-audit.json"), "utf8"));
      expect(audit.receipt.counts).toMatchObject({ straightLineRows: 1, missingCells: 1 });
      expect(audit.artifact.dataset.rows).toEqual(dataset.rows);
      const recode = JSON.parse(await readFile(join(first, "recode.json"), "utf8"));
      for (const [index, row] of dataset.rows.entries()) {
        expect(recode.artifact.rows[index]).toMatchObject(row);
      }
      expect(recode.artifact.rows[1]).toMatchObject({ WC3_R: 6, DC2_R: 4, SR3_R: 6, CI4_R: 4 });
      expect(recode.artifact.rows[2].DC2_R).toBeNull();
      expect(recode.artifact.rows[0].STRAIGHT).toBe(1);
      const smartpls = JSON.parse(await readFile(join(first, "smartpls.json"), "utf8"));
      expect(smartpls.indicators).toHaveLength(16);
      expect(smartpls.indicators.filter((indicator: { mode: string }) => indicator.mode === "B"))
        .toEqual([1, 2, 3, 4, 5].map((n) => ({ construct: "SR", indicator: `SR${n}`, mode: "B" })));
      expect(smartpls.inner).toHaveLength(5);
      expect(smartpls.note).toContain("No estimator was executed.");
      expect(await readFile(sourcePath, "utf8")).toBe(source);
      expect(names).not.toContain("lavaan.R");
      expect(names).not.toContain("amos.json");
      expect(names).not.toContain("spss.sps");
    } finally {
      await Promise.all([rm(first, { recursive: true, force: true }), rm(second, { recursive: true, force: true })]);
    }
  });
});
