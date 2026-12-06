# AI models

**Find Larva is built in.** The larva finder (RF-DETR Small) ships with the app as
`electron/models/larva-rfdetr-small.onnx` (114 MB, fetched by `scripts/fetch-models.cjs` before
building, since it is too big for git) and runs entirely in Rust: `wormez-post` decodes the frame,
runs the network with tract (pure-Rust ONNX inference), and ranks the detections. No Python.
It matches the original PyTorch model on 18 test frames within 0.2 px.

To re-export the ONNX after retraining: load the weights with `rfdetr.RFDETRSmall`, call
`model.model.model.export()`, then `torch.onnx.export` at 1×3×512×512, opset 17, with outputs
`boxes` (cxcywh, relative) and `logits`. Upload it to the `models-v1` release and update the
checksum in `scripts/fetch-models.cjs`.

## Optional: dish finder and motion hints

WormEZ works without these. **Settings > AI Models** (or the prompt shown on first launch and whenever
Detect Dish or Recover Gaps needs them) installs them into
`<app data>/WormEZ/AI Models` (`~/Library/Application Support/WormEZ/AI Models` on macOS):

1. a private Python 3.11 runtime (python-build-standalone, pinned by SHA-256 in `electron/ai-models.cjs`);
2. the packages in `requirements-models.txt` (one runtime for all three models);
3. the TAPIR checkpoint (Hugging Face), checked by SHA-256. The dish model (`models/weights.pt`) ships inside the app.

About 1.6 GB on disk; afterwards everything runs offline. Python only runs the networks
(`server.py` on 127.0.0.1:8765). Everything that decides what the app shows runs in Rust,
`native/model-post` (`wormez-post` binary, built by `scripts/build-native.sh`):

| Model | Python returns | Rust does |
|---|---|---|
| Dish finder (DeepLabV3+) | the 416×416 dish mask | fills holes, fits the rim ellipse, rejects cropped or irregular dishes |
| Motion hints (TAPIR) | point tracks | (checked by the app's existing tracking code) |

In a source checkout the app also accepts a developer venv at `tapir-helper/.venv-models`
(set `WORMEZ_NO_DEV_MODELS=1` to test the install flow instead).


Double-click `../Launch WormEZ.command` to open WormEZ with the local model
helper. Keep its Terminal window open while analyzing. This binds only to
`127.0.0.1:8765`; videos and model requests stay on this computer. Opening
`WormEZ.html` directly still runs the original tracker, but cannot run model
recovery because a browser page cannot start the local Python process.

After the normal two-pass analysis and its existing retry have finished, click **Recover Gaps**. Only then the helper considers
every **bounded** uncertain interval. Each must have accepted
points on both sides, at most 120 frames including those points, no user-marked
unavailable frames, a crop covering both endpoints, and at least two points on
the segmented body. Corrected anchors without an outline are re-detected at
their approved position to seed the model. TAPIR tracks those points in a 256×256 crop. The app rejects
invisible, inconsistent, or endpoint-incompatible tracks. A surviving track
only guides a new contour search. Segmentation, movement limits, independent
forward/backward checks, and matching body anatomy must still pass for a frame
to become verified. Otherwise a consistent model position is shown as a faint
dashed review suggestion and exported in separate model-hint columns; it remains
uncertain and contributes nothing to verified movement totals. Recovered points carry
`tapir-guided` origin in exports. Model inference can add tens of seconds when
difficult gaps occur.

This is an offline local Python helper rather than a browser-only model. The
checkpoint is 124,348,474 bytes and the copied Intel macOS Python environment
is about 982 MB. The helper is not part of the Electron build. It is
not an internet API, and the app does not upload recordings. The checkpoint
and source are pinned:

- [Google DeepMind TAPIR](https://github.com/google-deepmind/tapnet), commit
  `730cda1c730877cfedbe01bf87fb1cadb78a565d`, Apache 2.0;
- [panning checkpoint](https://huggingface.co/google/tapnet/blob/main/tapir_checkpoint_panning.pt),
  SHA-256 `628611c656b3bd65d4a70fbf5526b62afe82d1b085ce6044685287fb78509daa`;
- Python 3.11, PyTorch 2.2.2, NumPy 1.26.4, OpenCV 4.10.0.84, dm-tree,
  einshape, and einops 0.8.1 (einops is present for the separate LocoTrack trial).

The current runtime was built for this Intel Mac and uses the local Homebrew
Python 3.11 installation. On another machine it must be rebuilt; it cannot be
copied as a cross-platform binary. A model track remains a search hint until
WormEZ's original contour, motion, two-pass, and anatomy checks verify it.
In genuinely absent or still ambiguous frames, the gap remains unresolved.

For a local end-to-end check while the helper is running, use
`npm run test:tapir-browser`. It analyzes the synthetic occlusion fixture and
checks that missing-larva frames remain unverified. Use
`npm run test:tapir-browser -- ../irregular.mp4` to inspect another recording.
