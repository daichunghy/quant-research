# @agentbiz/quant-research

Check a survey instrument and prepare the artifacts you need before analysis:
a codebook, a coverage report, a dataset audit, a recoded dataset, and
specifications for SPSS, lavaan, AMOS, or SmartPLS.

The CLI and TypeScript library take typed JSON. They check item codes, response
bounds and reverse keys. Audits report problems; recodes add columns without
overwriting the original responses. The package does not fit models, compute
statistics, write spreadsheets, or call a model provider.

## Install from npm

Use Node.js 20 or 22. In an empty directory, run the published alpha with the
bundled service-quality example. No source checkout, API key, or statistical
software is needed.

```bash
npm install --save-exact @agentbiz/quant-research@0.1.0-alpha.6
npx agentbiz-quant-workflow --workflow service-quality --out ./quant-output
```

Look for these lines in the output:

```text
rows preserved: raw 6, audited 6, recoded 6; raw columns preserved: true
statistical engine executed: false
```

Open `quant-output/workflow-summary.md` for the six step statuses and emitted
filenames. For example, the first row in `recode.json` keeps the original
`REL3` response of 2 and adds `REL3_R` with a value of 6. The sample items
are synthetic demonstrations, not published scales.

## Where to go next

| If you want to… | Start here |
| --- | --- |
| Read the output or try the TAM example | [First-use walkthrough](docs/first-use.md) |
| Adapt the workflow to your own instrument | [Example workflow descriptor](examples/service-quality-workflow/workflow.json) and [JSON Schemas](schemas/) |
| Inspect a four-factor example with mixed scales | [Workflow-readiness demonstration](docs/first-use.md#mixed-scale-pls-demonstration-from-source) |
| Call the library or connect an agent | [Library](#library) or [MCP and agent skill](#mcp-and-agent-skill) |
| Develop or reproduce the source | [Verify from source](#verify-from-source) and [Contributing](.github/CONTRIBUTING.md) |

See `npx agentbiz-quant --help` for individual CLI commands.

## Verify from source

Clone the published version to reproduce the quick start from source:

```bash
git clone --branch v0.1.0-alpha.6 https://github.com/daichunghy/quant-research.git
cd quant-research
npm ci
npm run verify
```

For development, clone the default branch instead and use the same npm
commands. See [release notes](CHANGELOG.md), [reproducibility](docs/REPRODUCIBILITY.md),
[citation](CITATION.cff), and [support](.github/SUPPORT.md).

## MCP and agent skill

After installing the package, run the stdio server with
`npx agentbiz-quant-mcp`. From a source checkout, run
`npm run build` and then `node dist/mcp.js`. This server expects
`Content-Length`-framed JSON-RPC on standard input and output. Use the
[TypeScript API](#library) if your client requires another framing format.

To add the agent skill, copy [its instructions](skills/quant-research/SKILL.md)
into your agent's skill directory. Set `AGENTBIZ_QUANT_RESEARCH_ROOT` to a
source checkout if you want the skill to use that checkout.

## Library

```ts
import {
  compileInstrument,
  compileTopicCard,
  compileMeasurement,
  emitLavaanSyntax,
} from "@agentbiz/quant-research";

const instrument = compileInstrument(instrumentJson);
const topicCard = compileTopicCard(topicCardJson, instrument.artifact.instrument);
const measurement = compileMeasurement(measurementJson, instrument.artifact.instrument, topicCard.artifact);

const syntax = emitLavaanSyntax({
  instrument: instrument.artifact.instrument,
  topicCard: topicCard.artifact,
  measurement: measurement.artifact,
});
```

Agent tool JSON Schemas live on `@agentbiz/quant-research/tools`. They describe functions. They do not call Vercel, OpenAI, or Anthropic.

## What v1 covers

| Contract | Job |
| --- | --- |
| `agentbiz.instrument.v1` | Scale bank with reverse flags, Likert bounds, demonstration vs cited provenance |
| `agentbiz.topic-card.v1` | Question, claim class, hypotheses bound to instrument codes |
| `agentbiz.gap-map.v1` | Coverage: covered / partial / missing / mismatch / unexpected |
| `agentbiz.dataset.v1` | Tabular snapshot audit: bounds, missing, duplicates, straight-lining (**report only**) |
| `agentbiz.recode.v1` | New columns only: reverse-score, missing sentinels, straight-line flag |
| `agentbiz.measurement.v1` | Declared CB-SEM / PLS-SEM / reliability spec |
| emitters | SPSS syntax, lavaan text, AMOS JSON paths, SmartPLS indicator map |

For mixed reflective/formative instruments, SPSS emission retains labels and
reverse recodes for all items but skips internal-consistency alpha syntax for
formative constructs. The lavaan and AMOS emitters reject formative
specifications rather than silently treating them as reflective factor
loadings; use the SmartPLS Mode B indicator map or a researcher-reviewed
formative specification. See [SmartPLS measurement assessment guidance](https://smartpls.com/documentation/functionalities/thresholds/)
and [lavaan model syntax](https://lavaan.ugent.be/tutorial/syntax1.html).

The TAM, service-quality and workflow-readiness example items are **demonstration items**. They are not published scales.

## Non-goals

- Cronbach’s alpha, AVE, HTMT, EFA, CFA, SEM, PLS, p-values, or bootstrap
- Deleting items or cases to chase a threshold
- `.xlsx` / Google Sheets writes (that is OpenSheet-AI)
- Model calls or a Claude/Codex plugin in this package
- Empty `@agentbiz/sales-crm` / `finance-hr` packages

The alpha is locally verified by `npm run verify`, including schema reconciliation, package-content checks, secret scanning, and CLI smoke tests. Local verification is not evidence of external users, registry adoption, ethical approval, or correctly specified research.

## Who this is for

- Survey researchers and students whose instruments go into SPSS, lavaan, AMOS,
  or SmartPLS and need bounds, reverse-keyed items, and coverage checked before
  analysis.
- Research assistants who maintain scale banks and codebooks across survey
  waves.
- Agent builders who need a typed contract layer under a research copilot.
- Not a fit if you want fit indices, estimation, or item deletion — see
  [Non-goals](#non-goals).

Agent-assisted changes follow the [verification map](docs/agent-verification-map.md) and [evaluation protocol](docs/agent-evaluation-protocol.md). Run `npm run agent-eval -- QR-01` for a manifest-backed local acceptance task.

The current local evidence is recorded in the [agent scaling checkpoint](docs/agent-scaling-checkpoint.md).

## License

Apache-2.0. See [LICENSE](LICENSE).
