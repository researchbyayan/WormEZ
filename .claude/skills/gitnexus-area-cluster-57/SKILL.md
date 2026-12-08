---
name: gitnexus-area-cluster-57
description: "Skill for the Cluster_57 area of WormEZ. 6 symbols across 2 files."
---

# Cluster_57

6 symbols | 2 files | Cohesion: 83%

## When to Use

- Working with code in `native/`
- Understanding how contour_area, mask, moments work
- Modifying cluster_57-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `native/anatomy-core/src/detect.rs` | contour_area, mask, moments, otsu, segment |
| `native/anatomy-core/src/lib.rs` | segment_run |

## Entry Points

Start here when exploring this area:

- **`contour_area`** (Function) — `native/anatomy-core/src/detect.rs:98`
- **`mask`** (Function) — `native/anatomy-core/src/detect.rs:39`
- **`moments`** (Function) — `native/anatomy-core/src/detect.rs:106`
- **`otsu`** (Function) — `native/anatomy-core/src/detect.rs:19`
- **`segment`** (Function) — `native/anatomy-core/src/detect.rs:156`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `contour_area` | Function | `native/anatomy-core/src/detect.rs` | 98 |
| `mask` | Function | `native/anatomy-core/src/detect.rs` | 39 |
| `moments` | Function | `native/anatomy-core/src/detect.rs` | 106 |
| `otsu` | Function | `native/anatomy-core/src/detect.rs` | 19 |
| `segment` | Function | `native/anatomy-core/src/detect.rs` | 156 |
| `segment_run` | Function | `native/anatomy-core/src/lib.rs` | 144 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `Segment_run → Image` | cross_community | 5 |
| `Segment_run → Pt` | cross_community | 4 |
| `Segment_run → Mask` | intra_community | 3 |
| `Segment_run → Otsu` | intra_community | 3 |

## How to Explore

1. `context({name: "contour_area"})` — see callers and callees
2. `query({search_query: "cluster_57"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
