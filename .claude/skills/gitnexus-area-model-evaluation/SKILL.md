---
name: gitnexus-area-model-evaluation
description: "Skill for the Model-evaluation area of WormEZ. 19 symbols across 8 files."
---

# Model-evaluation

19 symbols | 8 files | Cohesion: 100%

## When to Use

- Working with code in `tests/`
- Understanding how approved_points, build, main work
- Modifying model-evaluation-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `tests/model-evaluation/make_sleap_trial.py` | approved_points, build, main |
| `tests/model-evaluation/build_review_set.py` | main, proposal, select_frames |
| `tests/model-evaluation/nanotrack_pilot.py` | accepted, bbox_from_anatomy, pilot_clip |
| `tests/model-evaluation/test_make_sleap_trial.py` | test_approved_set_requires_every_valid_landmark, test_incomplete_proposals_cannot_become_reviewed_training_data |
| `tests/model-evaluation/score_models.py` | main, score |
| `tests/model-evaluation/test_score_models.py` | test_rejects_unreviewed_proposals, test_scores_held_out_errors_and_false_selections |
| `tests/model-evaluation/export_coco.py` | export, main |
| `tests/model-evaluation/sleap_to_predictions.py` | convert, main |

## Entry Points

Start here when exploring this area:

- **`approved_points`** (Function) — `tests/model-evaluation/make_sleap_trial.py:14`
- **`build`** (Function) — `tests/model-evaluation/make_sleap_trial.py:40`
- **`main`** (Function) — `tests/model-evaluation/make_sleap_trial.py:93`
- **`main`** (Function) — `tests/model-evaluation/score_models.py:52`
- **`score`** (Function) — `tests/model-evaluation/score_models.py:12`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `approved_points` | Function | `tests/model-evaluation/make_sleap_trial.py` | 14 |
| `build` | Function | `tests/model-evaluation/make_sleap_trial.py` | 40 |
| `main` | Function | `tests/model-evaluation/make_sleap_trial.py` | 93 |
| `main` | Function | `tests/model-evaluation/score_models.py` | 52 |
| `score` | Function | `tests/model-evaluation/score_models.py` | 12 |
| `main` | Function | `tests/model-evaluation/build_review_set.py` | 46 |
| `proposal` | Function | `tests/model-evaluation/build_review_set.py` | 17 |
| `select_frames` | Function | `tests/model-evaluation/build_review_set.py` | 30 |
| `accepted` | Function | `tests/model-evaluation/nanotrack_pilot.py` | 25 |
| `bbox_from_anatomy` | Function | `tests/model-evaluation/nanotrack_pilot.py` | 29 |
| `pilot_clip` | Function | `tests/model-evaluation/nanotrack_pilot.py` | 41 |
| `export` | Function | `tests/model-evaluation/export_coco.py` | 7 |
| `main` | Function | `tests/model-evaluation/export_coco.py` | 42 |
| `convert` | Function | `tests/model-evaluation/sleap_to_predictions.py` | 11 |
| `main` | Function | `tests/model-evaluation/sleap_to_predictions.py` | 35 |
| `test_approved_set_requires_every_valid_landmark` | Method | `tests/model-evaluation/test_make_sleap_trial.py` | 16 |
| `test_incomplete_proposals_cannot_become_reviewed_training_data` | Method | `tests/model-evaluation/test_make_sleap_trial.py` | 12 |
| `test_rejects_unreviewed_proposals` | Method | `tests/model-evaluation/test_score_models.py` | 19 |
| `test_scores_held_out_errors_and_false_selections` | Method | `tests/model-evaluation/test_score_models.py` | 11 |

## How to Explore

1. `context({name: "approved_points"})` — see callers and callees
2. `query({search_query: "model-evaluation"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
