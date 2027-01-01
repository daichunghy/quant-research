# Boundary versus the other Github folders

| Folder | Product | Job | This package |
| --- | --- | --- | --- |
| `Desktop/Github` | PatchGate | Review-readiness before a maintainer spends time | No overlap |
| `Desktop/Github 2` | contribkit | Preflight before a PR is *opened* | No overlap |
| `Desktop/Github 3` | OpenSheet-AI | Spreadsheet plan / policy / receipt | Adjacent, not a fork |
| `Desktop/Github 4` | `@agentbiz/quant-research` | Quantitative *domain* contract | This repo |

OpenSheet-AI `compileScaleBank` / `compileGapMap` write workbook ranges. They do not validate reverse keys, emit SPSS, or bind SEM paths. OpenSheet’s product spec forbids implementing SEM in the spreadsheet core.

Github 4 never emits `opensheet.plan.v1`. It never imports `opensheet-ai` or ExcelJS.

Grant flagships stay assigned:

- Codex for OSS → PatchGate
- Claude for OSS → contribkit
- Github 4 is **not** submitted on those forms in this phase

### SPSS inline data boundary

The `emit-spss-data` exporter generates text, not an executed SPSS analysis.
It retains one case per physical line, uses UTF-8 byte widths for string
fields (at least 24), and chooses the other quote delimiter for a string
containing one quote type. It refuses cells with record/control separators
or both quote types and records exceeding 1024 UTF-8 bytes, rather than
rewriting the original response or emitting a broken inline case. Use the
original JSON or CSV for a separate reviewed import when inline data cannot
represent the input. These restrictions follow the IBM references for
[freefield data](https://www.ibm.com/docs/en/spss-statistics/31.0.0?topic=vldlc-freefield-data-data-list-command),
[string formats](https://www.ibm.com/docs/en/spss-statistics/32.0.0?topic=command-string-formats-data-list),
and [inline data records](https://www.ibm.com/docs/en/spss-statistics/32.0.0?topic=data-overview-begin-end-command).
No SPSS engine is invoked by the repository tests.
