---
name: gitnexus-area-cluster-64
description: "Skill for the Cluster_64 area of WormEZ. 4 symbols across 1 files."
---

# Cluster_64

4 symbols | 1 files | Cohesion: 50%

## When to Use

- Working with code in `native/`
- Understanding how rank work
- Modifying cluster_64-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `native/model-post/src/rank.rs` | finite, rank, ignores_nan_and_low, rejects_huge_box |

## Entry Points

Start here when exploring this area:

- **`rank`** (Function) — `native/model-post/src/rank.rs:33`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `rank` | Function | `native/model-post/src/rank.rs` | 33 |
| `finite` | Function | `native/model-post/src/rank.rs` | 31 |
| `ignores_nan_and_low` | Function | `native/model-post/src/rank.rs` | 99 |
| `rejects_huge_box` | Function | `native/model-post/src/rank.rs` | 98 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `Detect → Finite` | cross_community | 3 |
| `Detect → Ranked` | cross_community | 3 |
| `Detect → Response` | cross_community | 3 |
| `Ambiguous_flag → Finite` | cross_community | 3 |
| `Ambiguous_flag → Ranked` | cross_community | 3 |
| `Ambiguous_flag → Response` | cross_community | 3 |
| `Ignores_nan_and_low → Context` | cross_community | 3 |
| `Ignores_nan_and_low → Request` | cross_community | 3 |
| `Ignores_nan_and_low → Finite` | intra_community | 3 |
| `Ignores_nan_and_low → Ranked` | intra_community | 3 |

## How to Explore

1. `context({name: "rank"})` — see callers and callees
2. `query({search_query: "cluster_64"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
