<!-- gitnexus:start -->
# GitNexus — Code Intelligence

This project is indexed by GitNexus as **WormEZ** (3853 symbols, 12671 relationships, 284 execution flows).

> Index stale? Run `node .gitnexus/run.cjs analyze --index-only` from the project root — it auto-selects an available runner. No `.gitnexus/run.cjs` yet? Bootstrap with `npx`, `bunx`, or `pnpm dlx` — e.g. `bunx gitnexus@latest analyze` (npm 11 npx crash; #1939).

## Always Do

- **MUST run impact before editing.** Use `impact({target: "symbolName", direction: "upstream"})` or `node .gitnexus/run.cjs impact "symbolName" --direction upstream --repo .`; report callers, processes, and risk. Never substitute grep for graph analysis.
- **MUST analyze graph changes before committing.** Use `detect_changes({scope: "all"})` (MCP) or `node .gitnexus/run.cjs detect-changes --scope all --repo .` (CLI fallback). `partial: true` or `truncated: true` is not a clean check — a zero means unseen, not unaffected; re-run it. For regression review: `detect_changes({scope: "compare", base_ref: "main"})` or `node .gitnexus/run.cjs detect-changes --scope compare --base-ref "main" --repo .`.
- MUST warn on HIGH/CRITICAL `risk` pre-edit; never use `riskSharedAxes` to waive a HIGH/CRITICAL `risk` warning. Compare File/symbol: MCP File omits axes; Graph-RAG expands File.
- **MUST treat `risk: UNKNOWN` as unresolved, not as low.** An empty caller set is not evidence the symbol is unused — it can also mean the callers are not resolvable by the index (plain-object property access, dynamic dispatch, cross-language calls). `impact` pairs `UNKNOWN` with a `riskNote` saying so. Confirm with a text search before treating the symbol as safe to change or delete; do not proceed on the strength of a zero.
- **MUST use `query({search_query: "concept"})` for concepts/flows, `context({name: "symbolName"})` for a named symbol, or `impact` for blast radius, on read-only callers, dependencies, imports, or execution flow.** Graph first; text search only for empty/`UNKNOWN`/literals.
- For security review, `explain({target: "fileOrSymbol"})` lists taint findings (source→sink flows; needs `analyze --pdg`).

## Never Do

- NEVER edit a function, class, or method before MCP/CLI impact analysis.
- NEVER ignore HIGH or CRITICAL risk warnings from impact analysis, and never read `UNKNOWN` as an all-clear — it means the walk could not answer, which is the one verdict that requires confirming by other means.
- NEVER rename symbols with find-and-replace — use `rename` which understands the call graph.
- NEVER commit before MCP/CLI graph change analysis.

## Resources

| Resource | Use for |
| --- | --- |
| `gitnexus://repo/WormEZ/context` | Codebase overview, check index freshness |
| `gitnexus://repo/WormEZ/clusters` | All functional areas |
| `gitnexus://repo/WormEZ/processes` | All execution flows |
| `gitnexus://repo/WormEZ/process/{name}` | Step-by-step execution trace |

## CLI

| Task | Read this skill file |
| --- | --- |
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus-exploring/SKILL.md` |
| Blast radius / "What breaks if I change X?" | `.claude/skills/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?" | `.claude/skills/gitnexus-debugging/SKILL.md` |
| Rename / extract / split / refactor | `.claude/skills/gitnexus-refactoring/SKILL.md` |
| Tools, resources, schema reference | `.claude/skills/gitnexus-guide/SKILL.md` |
| Index, status, clean, wiki CLI commands | `.claude/skills/gitnexus-cli/SKILL.md` |
| Work in the Gitnexus-src area (276 symbols) | `.claude/skills/gitnexus-area-gitnexus-src/SKILL.md` |
| Work in the Photocraft area (94 symbols) | `.claude/skills/gitnexus-area-photocraft/SKILL.md` |
| Work in the Electron area (45 symbols) | `.claude/skills/gitnexus-area-electron/SKILL.md` |
| Work in the Tests area (29 symbols) | `.claude/skills/gitnexus-area-tests/SKILL.md` |
| Work in the Cluster_90 area (26 symbols) | `.claude/skills/gitnexus-area-cluster-90/SKILL.md` |
| Work in the Cluster_85 area (20 symbols) | `.claude/skills/gitnexus-area-cluster-85/SKILL.md` |
| Work in the Model-evaluation area (19 symbols) | `.claude/skills/gitnexus-area-model-evaluation/SKILL.md` |
| Work in the Tapir-helper area (16 symbols) | `.claude/skills/gitnexus-area-tapir-helper/SKILL.md` |
| Work in the Cluster_58 area (11 symbols) | `.claude/skills/gitnexus-area-cluster-58/SKILL.md` |
| Work in the Cluster_61 area (9 symbols) | `.claude/skills/gitnexus-area-cluster-61/SKILL.md` |
| Work in the Cluster_89 area (8 symbols) | `.claude/skills/gitnexus-area-cluster-89/SKILL.md` |
| Work in the Cluster_63 area (7 symbols) | `.claude/skills/gitnexus-area-cluster-63/SKILL.md` |
| Work in the Cluster_92 area (7 symbols) | `.claude/skills/gitnexus-area-cluster-92/SKILL.md` |
| Work in the Cluster_57 area (6 symbols) | `.claude/skills/gitnexus-area-cluster-57/SKILL.md` |
| Work in the Cluster_60 area (6 symbols) | `.claude/skills/gitnexus-area-cluster-60/SKILL.md` |
| Work in the Scripts area (6 symbols) | `.claude/skills/gitnexus-area-scripts/SKILL.md` |
| Work in the Cluster_56 area (5 symbols) | `.claude/skills/gitnexus-area-cluster-56/SKILL.md` |
| Work in the Cluster_65 area (5 symbols) | `.claude/skills/gitnexus-area-cluster-65/SKILL.md` |
| Work in the Cluster_62 area (4 symbols) | `.claude/skills/gitnexus-area-cluster-62/SKILL.md` |
| Work in the Cluster_64 area (4 symbols) | `.claude/skills/gitnexus-area-cluster-64/SKILL.md` |

<!-- gitnexus:end -->

## GitNexus in WormEZ

- Most of the app is inline `<script>` in `WormEZ.html`, which GitNexus cannot read. `scripts/gitnexus-index.cjs` copies that script to `gitnexus-src/WormEZ.html.js` (git-ignored, re-included by `.gitnexusignore`) with **the same line numbers**, then runs `gitnexus analyze`.
- Any result in `gitnexus-src/WormEZ.html.js` at line N is `WormEZ.html` line N. Always edit `WormEZ.html`, never the mirror.
- Re-index after changes: `node scripts/gitnexus-index.cjs` (add `--skills` to regenerate area skills). Do not run plain `gitnexus analyze`: it skips the mirror refresh, so the app's own code goes stale.
- `.gitnexusignore` leaves out built and vendored files (`dist-ui/`, `lib/`, ORT runtimes, models, test fixtures).
