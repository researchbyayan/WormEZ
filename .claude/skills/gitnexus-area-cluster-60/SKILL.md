---
name: gitnexus-area-cluster-60
description: "Skill for the Cluster_60 area of WormEZ. 6 symbols across 2 files."
---

# Cluster_60

6 symbols | 2 files | Cohesion: 83%

## When to Use

- Working with code in `native/`
- Understanding how b64decode, fit, detect work
- Modifying cluster_60-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `native/model-post/src/dish.rs` | b64decode, val, fit, wrong_length |
| `native/model-post/src/dish_model.rs` | detect, luma |

## Entry Points

Start here when exploring this area:

- **`b64decode`** (Function) — `native/model-post/src/dish.rs:40`
- **`fit`** (Function) — `native/model-post/src/dish.rs:57`
- **`detect`** (Function) — `native/model-post/src/dish_model.rs:20`
- **`luma`** (Function) — `native/model-post/src/dish_model.rs:18`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `b64decode` | Function | `native/model-post/src/dish.rs` | 40 |
| `fit` | Function | `native/model-post/src/dish.rs` | 57 |
| `detect` | Function | `native/model-post/src/dish_model.rs` | 20 |
| `luma` | Function | `native/model-post/src/dish_model.rs` | 18 |
| `val` | Function | `native/model-post/src/dish.rs` | 41 |
| `wrong_length` | Function | `native/model-post/src/dish.rs` | 235 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `Wrong_length → Val` | intra_community | 4 |
| `Wrong_length → Dish` | cross_community | 4 |
| `Wrong_length → Ellipse` | cross_community | 4 |
| `Wrong_length → Response` | cross_community | 4 |
| `Detect → Open_inner` | cross_community | 4 |
| `Detect → Runtime_ready` | cross_community | 4 |
| `Detect → Val` | intra_community | 4 |
| `Detect → Dish` | cross_community | 4 |
| `Detect → Ellipse` | cross_community | 4 |
| `Detect → Response` | cross_community | 4 |

## How to Explore

1. `context({name: "b64decode"})` — see callers and callees
2. `query({search_query: "cluster_60"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
