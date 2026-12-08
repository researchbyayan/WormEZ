---
name: gitnexus-area-cluster-58
description: "Skill for the Cluster_58 area of WormEZ. 11 symbols across 1 files."
---

# Cluster_58

11 symbols | 1 files | Cohesion: 100%

## When to Use

- Working with code in `native/`
- Understanding how geometry, adjacent, at work
- Modifying cluster_58-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `native/anatomy-core/src/lib.rs` | dist, geometry, adjacent, at, search (+6) |

## Entry Points

Start here when exploring this area:

- **`geometry`** (Function) — `native/anatomy-core/src/lib.rs:23`
- **`adjacent`** (Function) — `native/anatomy-core/src/lib.rs:60`
- **`at`** (Function) — `native/anatomy-core/src/lib.rs:37`
- **`search`** (Function) — `native/anatomy-core/src/lib.rs:72`
- **`to_point`** (Function) — `native/anatomy-core/src/lib.rs:33`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `geometry` | Function | `native/anatomy-core/src/lib.rs` | 23 |
| `adjacent` | Function | `native/anatomy-core/src/lib.rs` | 60 |
| `at` | Function | `native/anatomy-core/src/lib.rs` | 37 |
| `search` | Function | `native/anatomy-core/src/lib.rs` | 72 |
| `to_point` | Function | `native/anatomy-core/src/lib.rs` | 33 |
| `geometry_run` | Function | `native/anatomy-core/src/lib.rs` | 113 |
| `inside` | Function | `native/anatomy-core/src/lib.rs` | 11 |
| `dist` | Function | `native/anatomy-core/src/lib.rs` | 9 |
| `ellipse` | Function | `native/anatomy-core/src/lib.rs` | 159 |
| `ellipse_length` | Function | `native/anatomy-core/src/lib.rs` | 161 |
| `nan_rejected` | Function | `native/anatomy-core/src/lib.rs` | 162 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `Geometry_run → P` | intra_community | 4 |
| `Ellipse_length → P` | intra_community | 4 |
| `Geometry_run → Dist` | intra_community | 3 |
| `Geometry_run → Inside` | intra_community | 3 |
| `Ellipse_length → Dist` | intra_community | 3 |
| `Ellipse_length → Inside` | intra_community | 3 |

## How to Explore

1. `context({name: "geometry"})` — see callers and callees
2. `query({search_query: "cluster_58"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
