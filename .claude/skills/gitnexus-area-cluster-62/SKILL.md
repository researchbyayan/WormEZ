---
name: gitnexus-area-cluster-62
description: "Skill for the Cluster_62 area of WormEZ. 4 symbols across 1 files."
---

# Cluster_62

4 symbols | 1 files | Cohesion: 75%

## When to Use

- Working with code in `native/`
- Understanding how detect, postprocess, preprocess work
- Modifying cluster_62-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `native/model-post/src/larva.rs` | detect, postprocess, preprocess, postprocess_scales_and_filters |

## Entry Points

Start here when exploring this area:

- **`detect`** (Function) — `native/model-post/src/larva.rs:52`
- **`postprocess`** (Function) — `native/model-post/src/larva.rs:40`
- **`preprocess`** (Function) — `native/model-post/src/larva.rs:29`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `detect` | Function | `native/model-post/src/larva.rs` | 52 |
| `postprocess` | Function | `native/model-post/src/larva.rs` | 40 |
| `preprocess` | Function | `native/model-post/src/larva.rs` | 29 |
| `postprocess_scales_and_filters` | Function | `native/model-post/src/larva.rs` | 77 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `Detect → Open_inner` | cross_community | 4 |
| `Detect → Runtime_ready` | cross_community | 4 |
| `Detect → Det` | intra_community | 3 |
| `Detect → Finite` | cross_community | 3 |
| `Detect → Ranked` | cross_community | 3 |
| `Detect → Response` | cross_community | 3 |

## How to Explore

1. `context({name: "detect"})` — see callers and callees
2. `query({search_query: "cluster_62"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
