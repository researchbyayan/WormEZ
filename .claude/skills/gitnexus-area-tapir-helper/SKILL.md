---
name: gitnexus-area-tapir-helper
description: "Skill for the Tapir-helper area of WormEZ. 16 symbols across 4 files."
---

# Tapir-helper

16 symbols | 4 files | Cohesion: 90%

## When to Use

- Working with code in `tapir-helper/`
- Understanding how predict, status, model_dir work
- Modifying tapir-helper-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `tapir-helper/server.py` | get_model, predict, allowed, do_GET, do_POST (+1) |
| `tapir-helper/petri_detector.py` | fit_rim, predict, segmentation_config, segmentation_labels, status |
| `tapir-helper/larva_detector.py` | _get, predict, status |
| `tapir-helper/model_paths.py` | model_dir, weight |

## Entry Points

Start here when exploring this area:

- **`predict`** (Function) — `tapir-helper/larva_detector.py:28`
- **`status`** (Function) — `tapir-helper/larva_detector.py:9`
- **`model_dir`** (Function) — `tapir-helper/model_paths.py:6`
- **`weight`** (Function) — `tapir-helper/model_paths.py:10`
- **`get_model`** (Function) — `tapir-helper/server.py:34`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `predict` | Function | `tapir-helper/larva_detector.py` | 28 |
| `status` | Function | `tapir-helper/larva_detector.py` | 9 |
| `model_dir` | Function | `tapir-helper/model_paths.py` | 6 |
| `weight` | Function | `tapir-helper/model_paths.py` | 10 |
| `get_model` | Function | `tapir-helper/server.py` | 34 |
| `predict` | Function | `tapir-helper/server.py` | 47 |
| `fit_rim` | Function | `tapir-helper/petri_detector.py` | 61 |
| `predict` | Function | `tapir-helper/petri_detector.py` | 41 |
| `segmentation_config` | Function | `tapir-helper/petri_detector.py` | 17 |
| `segmentation_labels` | Function | `tapir-helper/petri_detector.py` | 74 |
| `status` | Function | `tapir-helper/petri_detector.py` | 32 |
| `allowed` | Method | `tapir-helper/server.py` | 81 |
| `do_GET` | Method | `tapir-helper/server.py` | 97 |
| `do_POST` | Method | `tapir-helper/server.py` | 120 |
| `json` | Method | `tapir-helper/server.py` | 88 |
| `_get` | Function | `tapir-helper/larva_detector.py` | 19 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `Do_POST → Model_dir` | intra_community | 5 |
| `Do_POST → Segmentation_config` | cross_community | 4 |
| `Do_POST → Fit_rim` | cross_community | 3 |
| `Do_GET → Segmentation_config` | cross_community | 3 |

## How to Explore

1. `context({name: "predict"})` — see callers and callees
2. `query({search_query: "tapir-helper"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
