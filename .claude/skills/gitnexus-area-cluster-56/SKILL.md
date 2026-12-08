---
name: gitnexus-area-cluster-56
description: "Skill for the Cluster_56 area of WormEZ. 5 symbols across 1 files."
---

# Cluster_56

5 symbols | 1 files | Cohesion: 80%

## When to Use

- Working with code in `native/`
- Understanding how new, external_contours, pt work
- Modifying cluster_56-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `native/anatomy-core/src/detect.rs` | new, external_contours, pt, min_area_rect, cross |

## Entry Points

Start here when exploring this area:

- **`new`** (Function) — `native/anatomy-core/src/detect.rs:8`
- **`external_contours`** (Function) — `native/anatomy-core/src/detect.rs:57`
- **`pt`** (Function) — `native/anatomy-core/src/detect.rs:73`
- **`min_area_rect`** (Function) — `native/anatomy-core/src/detect.rs:122`
- **`cross`** (Function) — `native/anatomy-core/src/detect.rs:128`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `new` | Function | `native/anatomy-core/src/detect.rs` | 8 |
| `external_contours` | Function | `native/anatomy-core/src/detect.rs` | 57 |
| `pt` | Function | `native/anatomy-core/src/detect.rs` | 73 |
| `min_area_rect` | Function | `native/anatomy-core/src/detect.rs` | 122 |
| `cross` | Function | `native/anatomy-core/src/detect.rs` | 128 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `Segment_run → Image` | cross_community | 5 |
| `Segment_run → Pt` | cross_community | 4 |
| `Min_area_rect → Image` | intra_community | 3 |

## How to Explore

1. `context({name: "new"})` — see callers and callees
2. `query({search_query: "cluster_56"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
