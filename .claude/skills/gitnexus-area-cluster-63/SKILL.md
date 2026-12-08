---
name: gitnexus-area-cluster-63
description: "Skill for the Cluster_63 area of WormEZ. 7 symbols across 3 files."
---

# Cluster_63

7 symbols | 3 files | Cohesion: 86%

## When to Use

- Working with code in `native/`
- Understanding how warm, run, warm work
- Modifying cluster_63-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `native/model-post/src/onnx.rs` | open, open_inner, run, runtime_ready, warm |
| `native/model-post/src/larva.rs` | warm |
| `native/model-post/src/tapir.rs` | track |

## Entry Points

Start here when exploring this area:

- **`warm`** (Function) — `native/model-post/src/larva.rs:26`
- **`run`** (Function) — `native/model-post/src/onnx.rs:41`
- **`warm`** (Function) — `native/model-post/src/onnx.rs:37`
- **`track`** (Function) — `native/model-post/src/tapir.rs:14`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `warm` | Function | `native/model-post/src/larva.rs` | 26 |
| `run` | Function | `native/model-post/src/onnx.rs` | 41 |
| `warm` | Function | `native/model-post/src/onnx.rs` | 37 |
| `track` | Function | `native/model-post/src/tapir.rs` | 14 |
| `open` | Function | `native/model-post/src/onnx.rs` | 20 |
| `open_inner` | Function | `native/model-post/src/onnx.rs` | 27 |
| `runtime_ready` | Function | `native/model-post/src/onnx.rs` | 12 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `Warm → Open_inner` | intra_community | 5 |
| `Warm → Runtime_ready` | intra_community | 5 |
| `Detect → Open_inner` | cross_community | 4 |
| `Detect → Runtime_ready` | cross_community | 4 |
| `Detect → Open_inner` | cross_community | 4 |
| `Detect → Runtime_ready` | cross_community | 4 |

## How to Explore

1. `context({name: "warm"})` — see callers and callees
2. `query({search_query: "cluster_63"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
