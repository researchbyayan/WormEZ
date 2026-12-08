---
name: gitnexus-area-cluster-92
description: "Skill for the Cluster_92 area of WormEZ. 7 symbols across 1 files."
---

# Cluster_92

7 symbols | 1 files | Cohesion: 80%

## When to Use

- Working with code in `src/`
- Understanding how EB, edit, editSel work
- Modifying cluster_92-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `src/WorkspaceChrome.tsx` | EB, edit, editSel, read, snapshot (+2) |

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `EB` | Function | `src/WorkspaceChrome.tsx` | 108 |
| `edit` | Function | `src/WorkspaceChrome.tsx` | 107 |
| `editSel` | Function | `src/WorkspaceChrome.tsx` | 20 |
| `read` | Function | `src/WorkspaceChrome.tsx` | 14 |
| `snapshot` | Function | `src/WorkspaceChrome.tsx` | 31 |
| `useLegacy` | Function | `src/WorkspaceChrome.tsx` | 38 |
| `tick` | Function | `src/WorkspaceChrome.tsx` | 40 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `WorkspaceChrome → EditSel` | cross_community | 5 |
| `WorkspaceChrome → Read` | cross_community | 5 |

## How to Explore

1. `context({name: "EB"})` — see callers and callees
2. `query({search_query: "cluster_92"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
