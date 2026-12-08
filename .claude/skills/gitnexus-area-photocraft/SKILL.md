---
name: gitnexus-area-photocraft
description: "Skill for the Photocraft area of WormEZ. 94 symbols across 4 files."
---

# Photocraft

94 symbols | 4 files | Cohesion: 83%

## When to Use

- Working with code in `references/`
- Understanding how new, combine_region, from_bytes work
- Modifying photocraft-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `references/photocraft/selection.rs` | new, combine_region, from_bytes, nonempty, prev_u8 (+46) |
| `references/photocraft/marquee.rs` | new, ellipse_surface, at, span, inside (+19) |
| `references/photocraft/lasso.rs` | clip_segment, polygon_area, clamp, polygon_edge_tiles, at (+10) |
| `references/photocraft/combine_mask.rs` | build, combine_band, gray8, gray8_bytes |

## Entry Points

Start here when exploring this area:

- **`new`** (Function) — `references/photocraft/selection.rs:1108`
- **`combine_region`** (Function) — `references/photocraft/selection.rs:469`
- **`from_bytes`** (Function) — `references/photocraft/selection.rs:482`
- **`nonempty`** (Function) — `references/photocraft/selection.rs:490`
- **`prev_u8`** (Function) — `references/photocraft/selection.rs:476`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `new` | Function | `references/photocraft/selection.rs` | 1108 |
| `combine_region` | Function | `references/photocraft/selection.rs` | 469 |
| `from_bytes` | Function | `references/photocraft/selection.rs` | 482 |
| `nonempty` | Function | `references/photocraft/selection.rs` | 490 |
| `prev_u8` | Function | `references/photocraft/selection.rs` | 476 |
| `polygon` | Function | `references/photocraft/selection.rs` | 893 |
| `polygon_window` | Function | `references/photocraft/selection.rs` | 900 |
| `sample_y` | Function | `references/photocraft/selection.rs` | 910 |
| `rgba8_image` | Function | `references/photocraft/selection.rs` | 260 |
| `read` | Function | `references/photocraft/selection.rs` | 267 |
| `ellipse_surface` | Function | `references/photocraft/marquee.rs` | 177 |
| `at` | Function | `references/photocraft/marquee.rs` | 202 |
| `span` | Function | `references/photocraft/marquee.rs` | 187 |
| `clip_segment` | Function | `references/photocraft/lasso.rs` | 22 |
| `polygon_edge_tiles` | Function | `references/photocraft/lasso.rs` | 58 |
| `at` | Function | `references/photocraft/lasso.rs` | 68 |
| `hi` | Function | `references/photocraft/lasso.rs` | 75 |
| `lo` | Function | `references/photocraft/lasso.rs` | 74 |
| `polygon_surface` | Function | `references/photocraft/lasso.rs` | 98 |
| `crossings` | Function | `references/photocraft/lasso.rs` | 122 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `Combine → Build_nodes` | cross_community | 6 |
| `Combine → Node_count` | cross_community | 6 |
| `Combine → Reserve_nodes` | cross_community | 6 |
| `Combine_region → Build_nodes` | cross_community | 6 |
| `Combine_region → Node_count` | cross_community | 6 |
| `Combine_region → Reserve_nodes` | cross_community | 6 |
| `Rgba8_image → Build_nodes` | cross_community | 6 |
| `Rgba8_image → Node_count` | cross_community | 6 |
| `Rgba8_image → Reserve_nodes` | cross_community | 6 |
| `Marquee_matches_the_per_pixel_version → Inside` | cross_community | 5 |

## How to Explore

1. `context({name: "new"})` — see callers and callees
2. `query({search_query: "photocraft"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
