---
name: gitnexus-area-gitnexus-src
description: "Skill for the Gitnexus-src area of WormEZ. 276 symbols across 4 files."
---

# Gitnexus-src

276 symbols | 4 files | Cohesion: 64%

## When to Use

- Working with code in `gitnexus-src/`
- Understanding how $, acceptProposalBoundary, acceptReviewAnchor work
- Modifying gitnexus-src-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `gitnexus-src/WormEZ.html.js` | $, acceptProposalBoundary, acceptReviewAnchor, addScalePoint, advance (+267) |
| `tests/browser.spec.cjs` | start, open |
| `tests/static-server.cjs` | server |
| `tests/parallel.test.cjs` | anchors |

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `$` | Function | `gitnexus-src/WormEZ.html.js` | 658 |
| `acceptProposalBoundary` | Function | `gitnexus-src/WormEZ.html.js` | 2397 |
| `acceptReviewAnchor` | Function | `gitnexus-src/WormEZ.html.js` | 2398 |
| `addScalePoint` | Function | `gitnexus-src/WormEZ.html.js` | 1350 |
| `advance` | Function | `gitnexus-src/WormEZ.html.js` | 2256 |
| `areaEstimate` | Function | `gitnexus-src/WormEZ.html.js` | 767 |
| `areaFrameChanged` | Function | `gitnexus-src/WormEZ.html.js` | 741 |
| `areaMeasurement` | Function | `gitnexus-src/WormEZ.html.js` | 765 |
| `areaReadout` | Function | `gitnexus-src/WormEZ.html.js` | 718 |
| `fmt` | Function | `gitnexus-src/WormEZ.html.js` | 722 |
| `armLiveTimer` | Function | `gitnexus-src/WormEZ.html.js` | 912 |
| `cancelPendingAnchor` | Function | `gitnexus-src/WormEZ.html.js` | 1049 |
| `cancelTracking` | Function | `gitnexus-src/WormEZ.html.js` | 2203 |
| `clearCalib` | Function | `gitnexus-src/WormEZ.html.js` | 1260 |
| `configurePlaybackSpeed` | Function | `gitnexus-src/WormEZ.html.js` | 2231 |
| `confirmPendingAnchor` | Function | `gitnexus-src/WormEZ.html.js` | 1056 |
| `correctAnchor` | Function | `gitnexus-src/WormEZ.html.js` | 3100 |
| `disableExports` | Function | `gitnexus-src/WormEZ.html.js` | 3283 |
| `doReset` | Function | `gitnexus-src/WormEZ.html.js` | 2078 |
| `drawAreaChart` | Function | `gitnexus-src/WormEZ.html.js` | 725 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `DeleteAnchor → Unavailable` | cross_community | 10 |
| `RecoverWithTapir → Unavailable` | cross_community | 9 |
| `StartSelectedAnchorEdit → Unavailable` | cross_community | 9 |
| `DiscoverMultipleWorms → $` | cross_community | 8 |
| `RecoverWithTapir → AnchorLabel` | cross_community | 8 |
| `RecoverWithTapir → AnchorTime` | cross_community | 8 |
| `RecoverWithTapir → $` | cross_community | 8 |
| `StartSelectedAnchorEdit → AnchorLabel` | cross_community | 8 |
| `StartSelectedAnchorEdit → AnchorTime` | cross_community | 8 |
| `StartSelectedAnchorEdit → $` | cross_community | 8 |

## How to Explore

1. `context({name: "$"})` — see callers and callees
2. `query({search_query: "gitnexus-src"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
