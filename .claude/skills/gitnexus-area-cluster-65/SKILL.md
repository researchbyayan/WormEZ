---
name: gitnexus-area-cluster-65
description: "Skill for the Cluster_65 area of WormEZ. 5 symbols across 1 files."
---

# Cluster_65

5 symbols | 1 files | Cohesion: 62%

## When to Use

- Working with code in `native/`
- Understanding how ambiguous_flag, bad_frame, motion_prior_beats_brush work
- Modifying cluster_65-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `native/model-post/src/rank.rs` | ambiguous_flag, bad_frame, motion_prior_beats_brush, req, top_confidence_without_context |

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `ambiguous_flag` | Function | `native/model-post/src/rank.rs` | 100 |
| `bad_frame` | Function | `native/model-post/src/rank.rs` | 101 |
| `motion_prior_beats_brush` | Function | `native/model-post/src/rank.rs` | 94 |
| `req` | Function | `native/model-post/src/rank.rs` | 89 |
| `top_confidence_without_context` | Function | `native/model-post/src/rank.rs` | 93 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `Ambiguous_flag → Context` | intra_community | 3 |
| `Ambiguous_flag → Request` | intra_community | 3 |
| `Ambiguous_flag → Finite` | cross_community | 3 |
| `Ambiguous_flag → Ranked` | cross_community | 3 |
| `Ambiguous_flag → Response` | cross_community | 3 |
| `Ignores_nan_and_low → Context` | cross_community | 3 |
| `Ignores_nan_and_low → Request` | cross_community | 3 |
| `Motion_prior_beats_brush → Context` | intra_community | 3 |
| `Motion_prior_beats_brush → Request` | intra_community | 3 |
| `Motion_prior_beats_brush → Finite` | cross_community | 3 |

## How to Explore

1. `context({name: "ambiguous_flag"})` — see callers and callees
2. `query({search_query: "cluster_65"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
