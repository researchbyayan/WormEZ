---
name: gitnexus-area-scripts
description: "Skill for the Scripts area of WormEZ. 6 symbols across 1 files."
---

# Scripts

6 symbols | 1 files | Cohesion: 100%

## When to Use

- Working with code in `scripts/`
- Understanding how download, extractWheel, fetchModels work
- Modifying scripts-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `scripts/fetch-models.cjs` | download, extractWheel, fetchModels, fetchRuntime, sha (+1) |

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `download` | Function | `scripts/fetch-models.cjs` | 24 |
| `extractWheel` | Function | `scripts/fetch-models.cjs` | 40 |
| `fetchModels` | Function | `scripts/fetch-models.cjs` | 32 |
| `fetchRuntime` | Function | `scripts/fetch-models.cjs` | 47 |
| `sha` | Function | `scripts/fetch-models.cjs` | 23 |
| `wheelUrl` | Function | `scripts/fetch-models.cjs` | 28 |

## How to Explore

1. `context({name: "download"})` — see callers and callees
2. `query({search_query: "scripts"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
