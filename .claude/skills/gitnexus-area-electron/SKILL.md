---
name: gitnexus-area-electron
description: "Skill for the Electron area of WormEZ. 45 symbols across 8 files."
---

# Electron

45 symbols | 8 files | Cohesion: 96%

## When to Use

- Working with code in `electron/`
- Understanding how exists, larvaDetect, modelPath work
- Modifying electron-related functionality

## Key Files

| File | Symbols |
|------|---------|
| `electron/main.js` | createWindow, isTrueMaximized, readWindowPrefs, trueMaximize, trueRestore (+10) |
| `electron/ai-models.cjs` | exists, larvaDetect, modelPath, need, packStatus (+9) |
| `electron/video-edit-service.cjs` | register, encode, validateWindowsPlayback, owner |
| `electron/release-info.cjs` | newer, parseVersion, selectUpdate, updates |
| `electron/updater.cjs` | check, lastShown, downloadDmg, download |
| `electron/resource-capacity.cjs` | value, resource-capacity |
| `electron/video-edits.cjs` | plan |
| `tests/video-edits.test.cjs` | f |

## Key Symbols

| Symbol | Type | File | Line |
|--------|------|------|------|
| `exists` | Function | `electron/ai-models.cjs` | 15 |
| `larvaDetect` | Function | `electron/ai-models.cjs` | 61 |
| `modelPath` | Function | `electron/ai-models.cjs` | 30 |
| `need` | Function | `electron/ai-models.cjs` | 55 |
| `packStatus` | Function | `electron/ai-models.cjs` | 81 |
| `petriDetect` | Function | `electron/ai-models.cjs` | 68 |
| `postBinary` | Function | `electron/ai-models.cjs` | 19 |
| `postCall` | Function | `electron/ai-models.cjs` | 43 |
| `fail` | Function | `electron/ai-models.cjs` | 49 |
| `removeOldDownload` | Function | `electron/ai-models.cjs` | 85 |
| `runtimeLib` | Function | `electron/ai-models.cjs` | 25 |
| `status` | Function | `electron/ai-models.cjs` | 34 |
| `tapirTrack` | Function | `electron/ai-models.cjs` | 74 |
| `warm` | Function | `electron/ai-models.cjs` | 59 |
| `createWindow` | Function | `electron/main.js` | 26 |
| `isTrueMaximized` | Function | `electron/main.js` | 22 |
| `readWindowPrefs` | Function | `electron/main.js` | 19 |
| `trueMaximize` | Function | `electron/main.js` | 23 |
| `trueRestore` | Function | `electron/main.js` | 24 |
| `windowPrefsPath` | Function | `electron/main.js` | 18 |

## Execution Flows

| Flow | Type | Steps |
|------|------|-------|
| `RecoveryReady → RecoveryDir` | intra_community | 3 |

## How to Explore

1. `context({name: "exists"})` — see callers and callees
2. `query({search_query: "electron"})` — find related execution flows
3. Read key files listed above for implementation details
4. `explain({target: "<file or symbol>"})` — persisted taint findings (source→sink data flows), when indexed with `--pdg`
