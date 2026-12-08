---
name: gitnexus-area-cluster-61
description: "Skill for the Cluster_61 area of WormEZ. 9 symbols across 1 files."
---

# Cluster_61

9 symbols | 1 files | Cohesion: 96%

## When to Use

- Working with code in `native/`
- Understanding how fit_mask work
- Modifying cluster_61-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `native/model-post/src/dish.rs` | fit_mask, axis_angle, circle_axes, cropped_dish_is_rejected, dish_stopping_just_short_of_the_edge_is_cropped (+4) |

## Entry Points

Start here when exploring this area:

- **`fit_mask`** (Function) — `native/model-post/src/dish.rs:66`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `fit_mask` | Function | `native/model-post/src/dish.rs` | 66 |
| `axis_angle` | Function | `native/model-post/src/dish.rs` | 208 |
| `circle_axes` | Function | `native/model-post/src/dish.rs` | 202 |
| `cropped_dish_is_rejected` | Function | `native/model-post/src/dish.rs` | 213 |
| `dish_stopping_just_short_of_the_edge_is_cropped` | Function | `native/model-post/src/dish.rs` | 218 |
| `ellipse_mask` | Function | `native/model-post/src/dish.rs` | 183 |
| `fits_rotated_ellipse_in_source_pixels` | Function | `native/model-post/src/dish.rs` | 192 |
| `small_blob_is_rejected` | Function | `native/model-post/src/dish.rs` | 224 |
| `square_is_not_a_dish` | Function | `native/model-post/src/dish.rs` | 229 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `Wrong_length → Dish` | cross_community | 4 |
| `Wrong_length → Ellipse` | cross_community | 4 |
| `Wrong_length → Response` | cross_community | 4 |
| `Detect → Dish` | cross_community | 4 |
| `Detect → Ellipse` | cross_community | 4 |
| `Detect → Response` | cross_community | 4 |
| `Axis_angle → Dish` | intra_community | 3 |
| `Axis_angle → Ellipse` | intra_community | 3 |
| `Axis_angle → Response` | intra_community | 3 |
| `Circle_axes → Dish` | intra_community | 3 |

## How to Explore

1. `context({name: "fit_mask"})` — see callers and callees
2. `query({search_query: "cluster_61"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
