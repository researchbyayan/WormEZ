"""Offline larva detector (RF-DETR Small trained in Roboflow, project wormez-larva-detection, 52 images).
The model needs a newer runtime than the TAPIR helper, so it runs in a persistent worker process using
.venv-larva. Only the single highest-scoring detection is returned for the user to confirm."""
import json, subprocess, threading
from pathlib import Path
HERE = Path(__file__).parent
WEIGHTS = HERE / "models" / "larva-rfdetr-small.pt"
PYTHON = HERE / ".venv-larva" / "bin" / "python"
RANKER = next((p for p in (HERE / "bin" / "larva-rank", HERE.parent / "native" / "larva-rank" / "target" / "release" / "larva-rank") if p.is_file()), None)
MIN_CONFIDENCE, MIN_SCORE = 0.4, 0.45   # keep in sync with native/larva-rank/src/lib.rs
_proc = None
_rank_proc = None
_lock = threading.Lock()

def status():
    if not WEIGHTS.is_file():
        return {"available": False, "reason": "Larva model not installed (tapir-helper/models/larva-rfdetr-small.pt)"}
    if not PYTHON.is_file():
        return {"available": False, "reason": "Larva runtime not installed (tapir-helper/.venv-larva)"}
    return {"available": True, "backend": "RF-DETR Small, CPU"}

def _worker():
    global _proc
    if _proc is None or _proc.poll() is not None:
        _proc = subprocess.Popen([str(PYTHON), str(HERE / "larva_worker.py")], stdin=subprocess.PIPE,
                                 stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, bufsize=1)
        ready = json.loads(_proc.stdout.readline() or "{}")
        if not ready.get("ready"):
            _proc.kill(); _proc = None
            raise RuntimeError("Larva model failed to start")
    return _proc

def _rank_py(req):
    """Python mirror of native/larva-rank (used only when the Rust binary is missing)."""
    import math
    w, h = req.get("width") or 0, req.get("height") or 0
    if not (w > 0 and h > 0): return {"best": None, "ranked": [], "ambiguous": False}
    ctx = req.get("context") or {}
    diag = math.hypot(w, h); fps = ctx.get("fps") or 30.0; body = ctx.get("larva_len") or diag * 0.03
    out = []
    for d in req.get("detections", []):
        vals = [d.get(k) for k in ("x", "y", "width", "height", "confidence")]
        if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in vals): continue
        x, y, bw, bh, c = vals
        if c < MIN_CONFIDENCE or bw <= 0 or bh <= 0 or x < 0 or y < 0 or x > w or y > h: continue
        frac = bw * bh / (w * h); score = c; reason = "confidence"
        if frac > 0.06: score *= 0.15; reason = "box too large"
        elif frac > 0.025: score *= 0.6; reason = "large box"
        elif frac < 0.00002: score *= 0.5; reason = "tiny box"
        if max(bw, bh) / min(bw, bh) > 6: score *= 0.5; reason = "very elongated (tool?)"
        best_fit = None
        for k in ctx.get("known", []):
            secs = abs(k["dframe"]) / fps; allowed = body * 1.5 + body * 2.5 * secs
            dist = math.hypot(x - k["x"], y - k["y"])
            fit = 1.0 if dist <= allowed else max(math.exp(-((dist - allowed) / allowed) ** 2), 0.05)
            f = 1 - (1 / (1 + secs / 10)) * (1 - fit); best_fit = f if best_fit is None else max(best_fit, f)
        if best_fit is not None:
            score *= best_fit
            if best_fit < 0.6: reason = "far from nearby anchors"
            elif reason == "confidence": reason = "matches nearby anchors"
        out.append({**{k: d[k] for k in ("x", "y", "width", "height", "confidence")}, "score": score, "reason": reason})
    out.sort(key=lambda r: (-r["score"], -r["confidence"]))
    amb = len(out) > 1 and out[1]["score"] >= out[0]["score"] * 0.85 and math.hypot(out[0]["x"] - out[1]["x"], out[0]["y"] - out[1]["y"]) > body
    best = out[0] if out and out[0]["score"] >= MIN_SCORE else None
    return {"best": best, "ranked": out, "ambiguous": amb}

def rank(req):
    """Rank detections with the Rust ranker; fall back to the Python mirror if it is unavailable."""
    global _rank_proc
    if RANKER:
        try:
            if _rank_proc is None or _rank_proc.poll() is not None:
                _rank_proc = subprocess.Popen([str(RANKER)], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                              stderr=subprocess.DEVNULL, text=True, bufsize=1)
            _rank_proc.stdin.write(json.dumps(req) + "\n"); _rank_proc.stdin.flush()
            reply = json.loads(_rank_proc.stdout.readline() or "{}")
            if "error" not in reply and "ranked" in reply:
                return {**reply, "ranker": "rust"}
        except (OSError, ValueError):
            _rank_proc = None
    return {**_rank_py(req), "ranker": "python"}

def predict(payload):
    st = status()
    if not st["available"]:
        raise ValueError(st["reason"])
    image = payload.get("image")
    if not isinstance(image, str) or not image:
        raise ValueError("An image is required")
    with _lock:
        proc = _worker()
        proc.stdin.write(json.dumps({"image": image, "threshold": 0.3}) + "\n"); proc.stdin.flush()
        reply = json.loads(proc.stdout.readline() or "{}")
    if "error" in reply:
        raise RuntimeError(reply["error"])
    dets = reply.get("detections", [])
    ctx = payload.get("context") if isinstance(payload.get("context"), dict) else {}
    ranked = rank({"detections": dets, "width": reply.get("width", 0), "height": reply.get("height", 0), "context": ctx})
    return {"best": ranked["best"], "ambiguous": ranked["ambiguous"], "considered": len(dets),
            "candidates": ranked["ranked"][:5], "ranker": ranked["ranker"]}
