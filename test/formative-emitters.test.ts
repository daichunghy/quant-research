import { describe, expect, it } from "vitest";
import { parseQuantBundle } from "../src/bundle.js";
import { runCli } from "../src/cli.js";
import { emitAmosSpec, emitLavaanSyntax, emitSmartPlsMap, emitSpssSyntax } from "../src/emit/index.js";
import { executeTool } from "../src/tools/execute.js";
import { loadExample } from "./helpers.js";

const input = () => loadExample("workflow-readiness-bundle.json");

describe("mixed reflective/formative emission", () => {
  it("keeps labels and reverse recodes but skips alpha for formative indicators", () => {
    const bundle = parseQuantBundle(input());
    const before = JSON.stringify(bundle);
    const spss = emitSpssSyntax(bundle);
    expect(spss).toContain("RECODE SR3 ");
    expect(spss).toContain("VARIABLE LABELS SR3_R");
    expect(spss).toContain("Skipped RELIABILITY for formative construct SR");
    expect(spss.match(/^RELIABILITY$/gm)).toHaveLength(3);
    expect(spss).not.toMatch(/\/VARIABLES=.*\bSR[1-5]/);
    expect(spss).toContain("/VARIABLES=WC1 WC2 WC3_R WC4");
    expect(spss).toBe(emitSpssSyntax(bundle));
    expect(JSON.stringify(bundle)).toBe(before);
  });

  it.each([
    ["lavaan", emitLavaanSyntax],
    ["amos", emitAmosSpec],
  ] as const)("rejects an unsupported formative spec in %s and the agent tool", (format, emit) => {
    const bundle = parseQuantBundle(input());
    expect(() => emit(bundle)).toThrow(/formative construct SR/i);
    expect(executeTool("emit_measurement_spec", { bundle: input(), format })).toMatchObject({
      ok: false,
      details: [{ code: "unsupported_formative_emission", severity: "error", path: "constructs.SR" }],
    });
  });

  it.each(["lavaan", "amos"])("does not write partial %s CLI output", async (format) => {
    let out = "";
    await expect(runCli(["emit-" + format, "examples/workflow-readiness-bundle.json"], {
      stdout: { write(chunk: string) { out += chunk; return true; } },
      stderr: { write() { return true; } },
    })).rejects.toThrow(/formative construct SR/i);
    expect(out).toBe("");
  });

  it("retains five Mode B indicators and all paths in the SmartPLS emitter", () => {
    const bundle = parseQuantBundle(input());
    const map = emitSmartPlsMap(bundle);
    expect(map.indicators.filter((indicator) => indicator.mode === "B")).toEqual(
      ["SR1", "SR2", "SR3", "SR4", "SR5"].map((indicator) => ({ construct: "SR", indicator, mode: "B" })),
    );
    expect(map.inner).toHaveLength(5);
    expect(map).toEqual(emitSmartPlsMap(bundle));
  });
});
