---
name: gitnexus-area-cluster-85
description: "Skill for the Cluster_85 area of WormEZ. 20 symbols across 5 files."
---

# Cluster_85

20 symbols | 5 files | Cohesion: 89%

## When to Use

- Working with code in `src/`
- Understanding how AiModelsSection, App, BiologyScreensaver work
- Modifying cluster_85-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `src/App.tsx` | AboutSection, App, StagePreview, WindowSettings, Wordmark (+5) |
| `src/BiologyScreensaver.tsx` | BiologyScreensaver, unsubscribe, bridge |
| `src/useDialogFocus.ts` | useDialogFocus, controls, key |
| `src/AiModels.tsx` | AiModelsSection, bridge |
| `src/UpdateCard.tsx` | UpdateCard, bridge |

## Entry Points

Start here when exploring this area:

- **`AiModelsSection`** (Function) — `src/AiModels.tsx:15`
- **`App`** (Function) — `src/App.tsx:99`
- **`BiologyScreensaver`** (Function) — `src/BiologyScreensaver.tsx:8`
- **`unsubscribe`** (Function) — `src/BiologyScreensaver.tsx:32`
- **`UpdateCard`** (Function) — `src/UpdateCard.tsx:5`

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `AiModelsSection` | Function | `src/AiModels.tsx` | 15 |
| `App` | Function | `src/App.tsx` | 99 |
| `BiologyScreensaver` | Function | `src/BiologyScreensaver.tsx` | 8 |
| `unsubscribe` | Function | `src/BiologyScreensaver.tsx` | 32 |
| `UpdateCard` | Function | `src/UpdateCard.tsx` | 5 |
| `useDialogFocus` | Function | `src/useDialogFocus.ts` | 1 |
| `controls` | Function | `src/useDialogFocus.ts` | 5 |
| `key` | Function | `src/useDialogFocus.ts` | 7 |
| `bridge` | Function | `src/AiModels.tsx` | 8 |
| `AboutSection` | Function | `src/App.tsx` | 62 |
| `StagePreview` | Function | `src/App.tsx` | 85 |
| `WindowSettings` | Function | `src/App.tsx` | 188 |
| `Wordmark` | Function | `src/App.tsx` | 58 |
| `WorkspaceGlass` | Function | `src/App.tsx` | 36 |
| `align` | Function | `src/App.tsx` | 49 |
| `preference` | Function | `src/App.tsx` | 33 |
| `savePreference` | Function | `src/App.tsx` | 34 |
| `statusPhrase` | Function | `src/App.tsx` | 15 |
| `bridge` | Function | `src/BiologyScreensaver.tsx` | 7 |
| `bridge` | Function | `src/UpdateCard.tsx` | 4 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `App → Controls` | intra_community | 3 |

## How to Explore

1. `context({name: "AiModelsSection"})` — see callers and callees
2. `query({search_query: "cluster_85"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
