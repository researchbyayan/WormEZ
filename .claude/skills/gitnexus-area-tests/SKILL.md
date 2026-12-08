---
name: gitnexus-area-tests
description: "Skill for the Tests area of WormEZ. 29 symbols across 9 files."
---

# Tests

29 symbols | 9 files | Cohesion: 100%

## When to Use

- Working with code in `tests/`
- Understanding how ellipse, points, points work
- Modifying tests-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `tests/tracking.test.cjs` | ellipse, points, points, points, pt (+4) |
| `tests/fast-sections.test.cjs` | rows, rows, forward, row |
| `tests/browser.spec.cjs` | fixture, loadAndStart, reviewAll |
| `tests/detect-wasm-parity.cjs` | frames, r, run |
| `tests/acceleration.test.cjs` | Frame, clone |
| `tests/multiworm.test.cjs` | make, worm |
| `tests/new-features-five-clips.cjs` | check, write |
| `tests/parallel.test.cjs` | row, rows |
| `tests/workspace-state.browser.spec.cjs` | load, ready |

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `Frame` | Class | `tests/acceleration.test.cjs` | 9 |
| `ellipse` | Function | `tests/tracking.test.cjs` | 80 |
| `points` | Function | `tests/tracking.test.cjs` | 124 |
| `points` | Function | `tests/tracking.test.cjs` | 141 |
| `points` | Function | `tests/tracking.test.cjs` | 87 |
| `pt` | Function | `tests/tracking.test.cjs` | 4 |
| `rows` | Function | `tests/fast-sections.test.cjs` | 2 |
| `rows` | Function | `tests/fast-sections.test.cjs` | 3 |
| `forward` | Function | `tests/fast-sections.test.cjs` | 4 |
| `row` | Function | `tests/fast-sections.test.cjs` | 1 |
| `fixture` | Function | `tests/browser.spec.cjs` | 6 |
| `loadAndStart` | Function | `tests/browser.spec.cjs` | 5 |
| `reviewAll` | Function | `tests/browser.spec.cjs` | 4 |
| `frames` | Function | `tests/detect-wasm-parity.cjs` | 5 |
| `r` | Function | `tests/detect-wasm-parity.cjs` | 7 |
| `run` | Function | `tests/detect-wasm-parity.cjs` | 15 |
| `make` | Function | `tests/multiworm.test.cjs` | 34 |
| `worm` | Function | `tests/multiworm.test.cjs` | 4 |
| `check` | Function | `tests/new-features-five-clips.cjs` | 10 |
| `write` | Function | `tests/new-features-five-clips.cjs` | 5 |

## How to Explore

1. `context({name: "ellipse"})` — see callers and callees
2. `query({search_query: "tests"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
