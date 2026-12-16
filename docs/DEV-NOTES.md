# WormEZ Development Notes

Dated build notes, performance checks and work in progress, moved here from the README. Newest topics are toward the end.

## September 30 Pathway Repair

Build `1.2.0+20260930.pathway-repair` separates the timeline playhead from anchor
buttons and removes orange unavailable-boundary markers. Tracking now retries
centerline failures and avoids false skeleton breaks caused by diagonal
shortcuts. Unresolved tracking still appears as a gap; a continuous line is
shown only across accepted consecutive samples. See `tests/VALIDATION.md` for
recording-specific results and remaining reflection/occlusion limitations.
The rebuilt `.app` contains this repair; an older DMG may not.

## Staged-Analysis Performance Check (2026-11-08)

A 90-frame L4 interval (including its bounded retry, 192 pass steps) took 8.043 seconds with the former hidden preview repaint and duplicate worker buffer copy, versus 4.801 seconds with both removed. Coordinates/statuses were identical, coverage was 100%, and both used WebCodecs with no fallback. This is a short-window comparison, not a full-clip runtime guarantee. See `tests/analysis-profile.json`; reproduce using `node tests/profile-analysis.cjs VIDEO`, with `WORMEZ_PROFILE_BASELINE=1` for the former handoff. The profile separates aggregate reader wait from tracking/worker time; concurrent pass times overlap. No frames or verification checks were removed.

## Bounded Frame Pipeline

Analysis reads a moving region covering the existing local search and flow windows, with full-source frames at camera-motion checkpoints. The region grows when lock is lost and includes distant manual/hint positions. Coordinates, thresholds, and sampling remain unchanged. No processing box appears in the video. Independent passes may reuse immutable decoded frames from a 32 MiB cache; a clip/FPS/dimension change or decoder fallback invalidates it. Each reader prepares at most its next frame/decode block while tracking computes the current one. Local anchor edits still rerun only their bounded interval; TAPIR still requires its own Recover Gaps action.

The Electron preload can supply the fixed bundled tracking scripts to a local Blob worker, so file-page security restrictions do not silently force analysis onto the renderer thread. It accepts no file path and does not disable web security. Browser file pages retain the equivalent local processing fallback.

For a full-recording profile, run `WORMEZ_PROFILE_FRAMES=0 node tests/profile-analysis.cjs VIDEO`. Set `WORMEZ_NO_ACCEL=1` for full-frame delivery without the new shared cache/prefetch. The test runner serves assets on loopback, records pass/component timing and sampled browser-process RSS, and never calls TAPIR. RSS sums process resident sets and can count shared pages more than once; it is not a measurement of the separate Python helper.

Native Load Video now supplies the selected local file's bytes to MP4 indexing rather than unconditionally falling back to exact seeking. Electron file pages keep web security enabled. Active processing also temporarily disables background throttling; paused/idle windows regain the normal behavior. Worker messages omit unused preview anatomy while retaining complete original anatomy in final results.

The full L4 engine stress benchmark in `tests/frame-pipeline-profile.json` processed all 3,648 output frames, including endpoint re-discovery and 15 bounded retries (11,385 pass steps). It took 301.890s without the new pipeline and 169.478s with it (1.78×). All coordinates/statuses matched; accepted coverage remained 85.9923%. Pixel-buffer volume fell 92.73%. Sampled browser RSS peaked around 1.63 GiB optimized; this excludes the optional Python helper. The stress harness deliberately calls the engine before final-boundary approval to exercise recovery; normal UI Start still requires approval. This is a performance/equivalence check, not biological accuracy validation.

## Fast Anchor-Bounded Fitting

The default fitting path now runs independent forward sections between approved anchors, with up to four sections (eight on larger systems) queued across resource-bounded OpenCV workers. Four-logical-CPU machines can use up to three CV runtimes when available memory permits. Each worker loads the same bundled OpenCV file into independent memory; there is no duplicate framework installation. Suggested anchors are never silently approved to create more sections. With only start/end approved, there is one section.

Reverse checks target failed detections, physical-limit violations, and the last five frames of each section. A missed approved endpoint triggers a reverse check of its entire section. Overlapping section disagreement remains uncertain. Unavailable intervals are not bridged. Every source frame is visited by its forward section; only extra reverse work is reduced. This is a speed/verification tradeoff, not an accuracy-equivalent replacement for independent full two-pass verification.

Single-pass output has `status=tracked`, distinct from `verified` two-pass points and approved `manual` positions. Existing CSV status fields retain these distinctions; Excel adds a Tracking evidence sheet, PDFs identify a fast fit, and batch ZIPs include tracking-evidence.csv. `verified_distance` excludes links touching tracked points; total distance includes accepted tracked movement, never straight gap estimates. The full two-pass engine remains available internally for regression comparisons with `WORMEZ_FULL_VERIFICATION=true`.

Direct MP4 decoding, bounded caches, decode/compute overlap and throttled preview updates remain active. Rejected candidates skip skeleton fitting. Disposed readers release their canvas buffers immediately. Model recovery remains a separate user-triggered step for unresolved gaps; straight anchor-to-anchor estimates require another explicit action and remain excluded from measured totals. Position corrections refit only the interval bounded by neighboring approved anchors.

Performance checks and limitations are recorded in tests/fast-sections-benchmark.json. Small fixtures include worker startup overhead and do not establish a full-recording speed multiplier.

## Boundary Display and Local VLM Evaluation

White larva borders now use bounded source-coordinate smoothing and restricted subpixel edge alignment for display. Video, pathway chart and PDF share a bounded, symmetric display trajectory; unresolved intervals remain gaps. This does not change raw contours, measured area or movement exports. Improved biological area accuracy requires reviewed reference masks, not just smoother rendering.

Confirm Rim now confirms geometry even before a known diameter/area is entered. Point handles disappear after confirmation; the green border remains. Physical calibration remains unavailable until a valid measurement and acceptable dish geometry are provided.


## Referenced Screensaver
The active screensaver now rotates 50 more detailed, individually sourced facts, rather than the earlier basic collection (archived separately). A small source link appears once typing finishes. Typing runs at 75% of the earlier speed; completed text remains for 11 seconds. Facts remain local and sources open only when clicked. The idle trigger is still two minutes.

## Larva Specialist Preparation
`training/larva-mask/` contains 150 unreviewed crops from the five recordings, an offline mask reviewer, and a guarded U-Net/MobileNetV2 training script. Training has not started: visible-body masks must be reviewed first. Recording-level train/validation/test separation is defined in the manifest. See that folder's README for annotation and training steps.
