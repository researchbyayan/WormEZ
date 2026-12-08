---
name: gitnexus-area-cluster-89
description: "Skill for the Cluster_89 area of WormEZ. 8 symbols across 1 files."
---

# Cluster_89

8 symbols | 1 files | Cohesion: 96%

## When to Use

- Working with code in `src/`
- Understanding how WorkScrollbar, el, measure work
- Modifying cluster_89-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `src/WorkScrollbar.tsx` | WorkScrollbar, el, measure, near, onScroll (+3) |

## Entry Points

Start here when exploring this area:

- **`WorkScrollbar`** (Function) — `src/WorkScrollbar.tsx:6`
- **`el`** (Function) — `src/WorkScrollbar.tsx:13`
- **`measure`** (Function) — `src/WorkScrollbar.tsx:17`
- **`near`** (Function) — `src/WorkScrollbar.tsx:35`
- **`onScroll`** (Function) — `src/WorkScrollbar.tsx:36`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `WorkScrollbar` | Function | `src/WorkScrollbar.tsx` | 6 |
| `el` | Function | `src/WorkScrollbar.tsx` | 13 |
| `measure` | Function | `src/WorkScrollbar.tsx` | 17 |
| `near` | Function | `src/WorkScrollbar.tsx` | 35 |
| `onScroll` | Function | `src/WorkScrollbar.tsx` | 36 |
| `moveTo` | Function | `src/WorkScrollbar.tsx` | 43 |
| `toEnd` | Function | `src/WorkScrollbar.tsx` | 42 |
| `wake` | Function | `src/WorkScrollbar.tsx` | 14 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `WorkScrollbar → El` | intra_community | 3 |
| `WorkScrollbar → Wake` | intra_community | 3 |
| `OnScroll → El` | intra_community | 3 |

## How to Explore

1. `context({name: "WorkScrollbar"})` — see callers and callees
2. `query({search_query: "cluster_89"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
