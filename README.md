<p align="center"><img src="lib/wormez-mark.svg" alt="" width="96"></p>

<h1 align="center">WormEZ</h1>

<p align="center"><b>Larval Movement Tracking from Video.</b></p>

<p align="center">
  <a href="https://github.com/researchbyayan/WormEZ/releases/latest">Download</a> &nbsp;·&nbsp;
  <a href="#what-it-does">Features</a> &nbsp;·&nbsp;
  <a href="#workflow">Get Started</a> &nbsp;·&nbsp;
  <a href="docs/DEV-NOTES.md">Dev Notes</a>
</p>

<p align="center">
  <a href="https://github.com/researchbyayan/WormEZ/releases/latest"><img src="assets/readme/readme-get-macos.svg" width="166" height="30" alt="Download for macOS"></a>
  &nbsp;
  <a href="https://github.com/researchbyayan/WormEZ/releases/latest"><img src="assets/readme/readme-get-windows.svg" width="184" height="30" alt="Download for Windows"></a>
</p>

<p align="center">
  <a href="https://github.com/researchbyayan/WormEZ/releases/latest"><img src="https://img.shields.io/github/v/release/researchbyayan/WormEZ?label=release&color=0071e3" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-0071e3" alt="Platforms: macOS, Windows">
  <a href="https://github.com/researchbyayan/WormEZ/actions/workflows/windows-release.yml"><img src="https://img.shields.io/github/actions/workflow/status/researchbyayan/WormEZ/windows-release.yml?label=build" alt="Build status"></a>
  <br>
  <img src="https://img.shields.io/badge/opencv.js-bundled-5c3ee8?logo=opencv&logoColor=white" alt="OpenCV.js bundled">
  <img src="https://img.shields.io/badge/electron-31-47848f?logo=electron&logoColor=white" alt="Electron 31">
  <img src="https://img.shields.io/badge/node-20%2B-5fa04e?logo=nodedotjs&logoColor=white" alt="Node 20+">
</p>

## Download

> **WormEZ 1.4.1 is out.** Tracking runs entirely on your computer: no uploads, no telemetry and no internet connection. [Read the release notes](https://github.com/researchbyayan/WormEZ/releases/tag/v1.4.1).

| Platform | Installer | Requirement | Direct download |
| :--- | :--- | :--- | :--- |
| **Mac, Apple silicon** | Native arm64 DMG | M1 or later | [Download DMG](https://github.com/researchbyayan/WormEZ/releases/download/v1.4.1/WormEZ-1.4.1-mac-arm64.dmg) |
| **Mac, Intel** | Native x64 DMG | Intel Mac | [Download DMG](https://github.com/researchbyayan/WormEZ/releases/download/v1.4.1/WormEZ-1.4.1-mac-x64.dmg) |
| **Windows** | x64 setup EXE | Windows 10 or 11 | [Download setup](https://github.com/researchbyayan/WormEZ/releases/download/v1.4.1/WormEZ-1.4.1-win-x64.exe) |

The builds are unsigned, so macOS may ask you to Control-click the app and choose **Open** the first time.

## What It Does

| Give WormEZ... | It gives you... |
| :--- | :--- |
| **A video of a larva** | A verified path with head, body center and tail marked on every frame it can confirm. |
| **A Petri dish in frame** | Automatic rim detection, so distances and speeds come out in real units. |
| **A few anchor clicks** | Faster, checked tracking between the points you approve, with gaps flagged rather than guessed. |
| **Your corrections** | Edit head, center or tail on any frame; only the affected stretch is refitted. |
| **A finished run** | Points CSV, Excel with charts, and a PDF summary. |

<details>
<summary>How WormEZ Runs Under the Hood</summary>
<br>

Double-click **Launch WormEZ.command** for the complete local analysis workflow.
The app analyzes one or more
bright or dark larvae locally with bundled OpenCV.js. It uses no external AI API, uploads,
telemetry, or runtime internet connection. The optional `electron/` wrapper remains
available. Node and Playwright are development tools, not app requirements.

The launcher and the Electron app start a local TAPIR helper (when its runtime is installed) and a sizeable Python runtime. Opening
**WormEZ.html** directly in a browser, with `lib/` and `dist-ui/` alongside it,
runs only the original tracker because the browser cannot start that helper.
After OpenCV finishes, **Recover Gaps** explicitly starts TAPIR only on bounded unresolved intervals. Its
suggestions guide a new search; WormEZ still requires its existing contour,
motion, forward/backward, and anatomy checks before accepting a frame. See
`tapir-helper/README.md` for limits and provenance. LocoTrack-S was also
compared locally but is not part of the app.

The on-screen verified trajectory uses a display-only symmetric local fit over
up to five neighboring frames on each side to reduce jitter without causal lag.
It preserves gap boundaries, manual anchors, endpoints and clear turns;
measurements and exports still use the existing track. A 125-frame H/C/T review
set, NanoTrack pilot, and isolated SLEAP CPU probe are in
`tests/model-evaluation/README.md`. No additional model was enabled or
bundled: SLEAP produced no accepted test detections in the unreviewed probe,
and the proposed H/C/T points still need independent review before a valid
accuracy comparison.

</details>

## Workflow

The development Electron window uses a compact left rail for **Videos → Setup → Analyze → Results**. The rail shows the current stage; actions stay
beside the video. **Settings** at the bottom of the rail contains System/Light/Dark
appearance, a glass-surface switch, and the existing attention-sound preference.
These preferences are saved locally. The glass material applies to workspace
controls and panels, not to source video pixels or measurements.

Multiworm controls and manual worm discovery are hidden pending model-assisted worm counting. Single-worm analysis and video-folder batching remain available; batching refers to separate recordings, not multiple animals in one container.

1. Enter the recording's frame rate (default 30 fps), then **Load Video**. A quick
   scan proposes editable anchors. Purple placeholders (system anchors) appear on the frame timeline.
   An in-video review card opens each sampled frame in order; confirm the anchor,
   adjust it by clicking the larva, mark the frame unavailable, or use Back/Next.
   Approved proposals fill in purple; anchors you place or correct are green. Unaccepted proposals never count as verified
   movement or constrain the full tracker. Analysis remains disabled until anchors
   on the first and last visible larva frames are approved. Absent leading or
   trailing frames are marked unavailable instead of bridged.
   **Fix anchor** temporarily opens the complete source frame and shows the rejected
   proposal as a faint reference, allowing a larva elsewhere in the dish to be
   selected. The prior Follow/zoom view returns after the corrected click.
2. Press **Start analysis** when ready. Approved anchor intervals run in parallel with targeted reverse checks. Movement measurements and results appear automatically when tracking completes; there is no separate Calculate measurements action. A translucent
   progress screen stays within the video area and shows estimated time remaining;
   **View video** keeps analysis
   running while revealing the video. **Pause tracking** preserves active sections;
   **Stop** cancels. **Reset** clears setup/results and rewinds. An optional sound
   requests attention after Start when corrections are needed.
3. Use **Fit frame**, **Auto-Zoom** (follow the larva), or **Pathway** (fit the
   measured route). The zoom slider shows absolute magnification from 100–1600%
   in every mode. A small overview locates the zoom within the full frame.
   Zoom changes presentation, never measurement coordinates.
4. **Blue H = head, red C = body center, green T = tail.** The pathway, distance,
   speed, and turns use the centerline's arc-length midpoint. Filled dots are
   automatic estimates, squares mark manual corrections, and hollow question marks
   indicate unidentified endpoints. Missing center geometry is an unresolved gap.
5. Review buttons group uncertain center intervals and unidentified head/tail
   intervals separately. Errors remain in the issues panel until dismissed. If
   identity is ambiguous, click the larva's center and press **Start analysis**.
6. Use **Edit head**, **Edit center**, or **Edit tail**, then click in the main
   video. The smaller image is a preview. The aiming cursor follows the landmark
   colour: blue head, red center, green tail; anchor placement is green. A head
   proposal can be approved or swapped. Edits repeat both checks
   between neighbouring anchors. Add, move, or delete anchors as needed.
7. Export **Points CSV**, **Excel**, or **PDF**. Every sampled time, including
   stationary periods, is retained. Unverified frames stay labelled. After OpenCV finishes, click **Recover Gaps** to try the local motion model. If it cannot resolve an interval, click **Connect Remaining Gaps** to show straight-line endpoint estimates separately;
   intermediate frames are still unverified.

### Automatic Area Estimates and Changes

**Area change** appears automatically in Results, with approximate current and mean
larval area, the observed range, and earlier/recent gains. The chart and readout use
the same selected squared physical unit once a known reference is calibrated;
otherwise they use pixels squared. A selected region without a known measurement
does not establish a physical scale.

Verified outlines are aligned to their body center and direction before their
footprints are compared. Teal **1** is earlier gained area still visible; amber **2**
is newly occupied area since the preceding reliable frame. Regions disappear when
the body no longer occupies them. Each continuous segment gets a fresh baseline;
uncertain or missing outlines leave gaps. Calculation runs in short batches after
results are ready, retains scalar samples, and is reused while scrubbing or changing
units. Raw contours, movement metrics, and existing exports are unchanged. This is
an approximate two-dimensional projected area, not body volume.

Video **Play/Pause**, the visible playback-speed selector, frame stepping, and
scrubbing are separate from analysis. Playback speed never changes the analysis fps.
They are available while analysis is idle or paused. **Undo/Redo** retains 20 edits
per clip, including corrections, calibration, settings, and Reset; replacing the
clip clears history. Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z work outside editable inputs.

Dense automatic verification anchors stay off the video so the red trajectory
remains readable. Setup proposals use purple outline ticks; approved proposals are filled purple and
anchors you placed or corrected are green. Motion-model (TAPIR) estimates are dark orange. Only a manual correction is shown on its own video frame.

The zoom slider gives one absolute magnification value in every view. **Auto-Zoom**
restores automatic follow framing; **Fit frame** resets to the full source frame;
**Pathway** fits the known route.
Ordinary wheel or trackpad scrolling moves the page. Pinch, or hold Ctrl, Command, or Option while scrolling, to zoom around the pointer. Dragging
pans a zoomed frame even during correction. A point is committed only on pointer-up
without a drag. **Fit frame**, minus/plus, and double-click reset framing. Empty charts
and metric panels remain hidden until tracking produces results.

Choose **Use Camera** to record video locally without a microphone. The live dashed
path is provisional; capture continues while a completed frame is re-anchored. On
Stop, WormEZ finalizes the recording, asks for the last visible anchor, and replaces
the provisional path with full forward/backward verification. Electron writes
one-second recording chunks to disk instead of accumulating the recording in memory.

## Scale

Choose **Petri Dish** to detect the rim locally with the supplied segmentation model.
Review its smooth white outline, enter a known diameter or area in mm, cm, µm,
or inches, and confirm the rim. No nominal diameter is assumed. Manual diameter
marking remains available. 

Physical calibration requires a complete, nearly circular dish in the animal's
plane. Cropped or tilted dishes cannot establish an automatic scale. Measurements
remain in pixels until calibrated; BL is no longer an output unit. Body-size
estimates remain internal to motion and anatomy checks. Reset clears calibration;
Undo restores it. The local launcher/Electron helper provides inference; direct
file-only HTML cannot start the Python model.

See [dish model details](tapir-helper/models/README.md) and
[validation](tests/petri-evaluation/README.md).

Custom shape calibration: choose **Scale & timing → Custom Shape → Select reference area**. Use Rectangle, Ellipse (with a Circle option), Lasso, or Magic wand. Replace/Add/Subtract/Intersect, live tolerance, contiguous fill, and local Undo/Redo are available. The green mask is about 18% opacity; the measured area counts original pixels, not the translucent display. Enter the known area and unit to calculate a scale. Use a reference in the same plane as the larva. Petri detection displays only a green rim and still requires an acceptable complete, near-circular reference for physical calibration.

<details>
<summary><b>Analysis and Verification</b>: How Tracking Is Checked</summary>
<br>

Discovery examines several frames across the opening four seconds (clamped for
short clips). Bright and dark silhouettes are compared using shape, internal
texture, colour, sustained displacement, and direction coherence. A textured dark
body moving beside a smooth bright reflection is selected as the animal.
Small targets retain source-resolution pixels. Once selected, full-resolution local
regions reduce work and prevent whole-frame downsampling from erasing the animal.

Each direction segments independently and checks Lucas–Kanade optical flow with a
round-trip feature check. When flow fails on a dark body, a close, high-contrast
body match can continue the pass; both passes must still agree within a quarter
body length. Body-center verification is independent of outline/head verification:
an unclear skeleton leaves head measurements blank without discarding an agreed
center. Bounded disputed intervals receive one wider
search retry in each direction; remaining uncertainty is presented for review.
Camera movement is checked against background features, excluding the animal.
Detected camera shifts are flagged rather than counted as animal movement.
Accepted movement is limited to 0.5 body length per frame and one body length across
two consecutive frames. A five-frame accepted window is also checked against a
two-body-length displacement limit. Violations remain explicit uncertain samples.

Head identity is initially **motion inferred**, not biologically confirmed. It uses
sustained body-aligned movement, then follows endpoint continuity rather than
switching ends whenever movement reverses. Stationary or ambiguous orientation
stays unidentified. Manual endpoint corrections take precedence. Head bending is
separate from center-path turns. Tail replaces the former experimental leg feature.

Outlines describe the segmented body. Folds, blur,
occlusion, reflections, or a very small animal can prevent reliable anatomy.
Magnification cannot recover detail absent from the recording. Independent-pass
agreement is evidence of consistency, not a ground-truth accuracy measurement.

</details>

<details>
<summary><b>Exports</b>: What Every File Contains</summary>
<br>

CSV/Excel include verification, origin, reason, centerline geometry, head/center/tail
coordinates, landmark provenance, speeds, and head bend. Physical values accompany
pixel values after calibration. Excel/PDF summaries contain center/outline and
head/tail coverage, scale provenance, and accepted/unverified time. Excel charts are
embedded images. Body-relative landmark speeds subtract translation, not rotation.
Unresolved samples retain diagnostic coordinates with explicit uncertainty; blank
landmark/speed fields mean unavailable. Path efficiency is unavailable across gaps.
The displayed red route uses shape-preserving cubic curves only between consecutive
accepted points. **Connect Remaining Gaps** becomes available after a recovery attempt. It draws grey dashed straight-line estimates between trusted endpoints (approved anchors or verified points beside a gap) only where no accepted interior points exist and no unavailable interval is crossed. Estimated distance is reported separately and excluded from verified distance, average speed, and cumulative movement. Missing frames remain unverified. The curve display follows
the no-overshoot approach described by [SciPy's PCHIP documentation](https://docs.scipy.org/doc/scipy/reference/generated/scipy.interpolate.PchipInterpolator.html);
WormEZ implements its own local display interpolation and does not load SciPy.

The path reference changed from silhouette centroid to centerline midpoint. The
former `leg_*` export columns have been replaced with `tail_*` columns. Frame rate
is entered manually; variable-rate recordings need a known timing basis for
quantitative analysis. The Electron app accepts MP4, MOV, M4V, WebM, AVI, MKV, WMV,
MTS/M2TS, TS, MPG/MPEG, and 3GP. Unsupported browser containers are converted
locally with bundled network-disabled LGPL FFmpeg 9.0.2 while the original is kept.
Conversion tries H.264 VideoToolbox first and falls back to FFmpeg's native MPEG-4
MP4 encoder when macOS refuses the hardware/software H.264 session.
MP4/MOV clips use a local MP4Box/WebCodecs decoder when supported, with bounded
source-frame caches and concurrent passes. Other formats use independent exact
video seeks. No samples are deliberately skipped. The displayed outline is softly
rounded; measurements retain the original geometry. Estimates update from actual
progress and can increase when additional verification is needed. Long or complex
recordings can still take several minutes.

</details>

## Desktop App

Local builds go to `dist-electron/`. The app uses the same offline runtime as the HTML version. The Electron
window uses context isolation, renderer sandboxing, disabled Node integration,
video-only camera permission scoped to its local window, blocked external navigation,
and a narrow preload bridge for open/save, chunked recording, and conversion. This local build is
unsigned, so macOS may require Control-clicking the app and choosing **Open**.

## Development

```sh
npm ci
npx playwright install chromium
npm run build:ui
npm test
npm run test:browser
npm run test:electron
npm run docker:build
npm run docker:test
npm run test:decoder -- '../03-05-2026 da Gal4 x w1118 L4.MP4'
npm run benchmark:decoder -- '../03-05-2026 da Gal4 x w1118 L4.MP4'
node tests/real-clips.cjs '../straight final.mp4' '../curved final.mp4' '../irregular.mp4'
```

`WORMEZ_TEST_FPS=5` explicitly changes the diagnostic sampling rate; reports record
it. Default diagnostics use 30 fps. The browser suite opens the HTML directly,
blocks external requests in the offline test, and checks controls, zoom, endpoint
edits, cancellation, exports, and gap-safe metrics. Deterministic pixel fixtures
exercise small targets and optical flow. See `tests/VALIDATION.md` for measured
results and limitations, `handoff.md` for architecture, and `lib/DEPENDENCIES.md`
for pinned runtime licenses and provenance.

Dated build notes and performance checks are in [docs/DEV-NOTES.md](docs/DEV-NOTES.md).

<div align="center">

Built by [Mohammed Ayan Mahmood](https://github.com/researchbyayan) &nbsp;·&nbsp; [Report an issue](https://github.com/researchbyayan/WormEZ/issues) &nbsp;·&nbsp; Part of [LabEZ](https://labezhq.github.io/)

</div>
