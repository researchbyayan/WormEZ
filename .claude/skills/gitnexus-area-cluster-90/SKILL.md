---
name: gitnexus-area-cluster-90
description: "Skill for the Cluster_90 area of WormEZ. 26 symbols across 1 files."
---

# Cluster_90

26 symbols | 1 files | Cohesion: 94%

## When to Use

- Working with code in `src/`
- Understanding how WorkspaceChrome work
- Modifying cluster_90-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `src/WorkspaceChrome.tsx` | $, AnchorCheck, Btn, Disc, GapChoice (+21) |

## Entry Points

Start here when exploring this area:

- **`WorkspaceChrome`** (Function) — `src/WorkspaceChrome.tsx:288`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `WorkspaceChrome` | Function | `src/WorkspaceChrome.tsx` | 288 |
| `$` | Function | `src/WorkspaceChrome.tsx` | 13 |
| `AnchorCheck` | Function | `src/WorkspaceChrome.tsx` | 170 |
| `Btn` | Function | `src/WorkspaceChrome.tsx` | 46 |
| `Disc` | Function | `src/WorkspaceChrome.tsx` | 173 |
| `GapChoice` | Function | `src/WorkspaceChrome.tsx` | 183 |
| `Group` | Function | `src/WorkspaceChrome.tsx` | 74 |
| `PanelTabs` | Function | `src/WorkspaceChrome.tsx` | 246 |
| `has` | Function | `src/WorkspaceChrome.tsx` | 250 |
| `PreviewBar` | Function | `src/WorkspaceChrome.tsx` | 224 |
| `QuickTools` | Function | `src/WorkspaceChrome.tsx` | 191 |
| `q` | Function | `src/WorkspaceChrome.tsx` | 192 |
| `RunControls` | Function | `src/WorkspaceChrome.tsx` | 176 |
| `StatusBar` | Function | `src/WorkspaceChrome.tsx` | 254 |
| `TopBar` | Function | `src/WorkspaceChrome.tsx` | 91 |
| `num` | Function | `src/WorkspaceChrome.tsx` | 110 |
| `sel` | Function | `src/WorkspaceChrome.tsx` | 109 |
| `anchorMessage` | Function | `src/WorkspaceChrome.tsx` | 156 |
| `B` | Function | `src/WorkspaceChrome.tsx` | 157 |
| `click` | Function | `src/WorkspaceChrome.tsx` | 43 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `QuickTools → $` | intra_community | 5 |
| `WorkspaceChrome → HistApi` | cross_community | 5 |
| `WorkspaceChrome → EditSel` | cross_community | 5 |
| `WorkspaceChrome → Read` | cross_community | 5 |
| `WorkspaceChrome → $` | intra_community | 5 |
| `WorkspaceChrome → El` | intra_community | 4 |
| `TopBar → Cap` | cross_community | 3 |
| `WorkspaceChrome → Group` | intra_community | 3 |

## How to Explore

1. `context({name: "WorkspaceChrome"})` — see callers and callees
2. `query({search_query: "cluster_90"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
