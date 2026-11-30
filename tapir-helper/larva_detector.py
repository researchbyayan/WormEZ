"""Offline larva detector (RF-DETR Small trained in Roboflow, project wormez-larva-detection, 52 images).
The model needs a newer runtime than the TAPIR helper, so it runs in a persistent worker process using
.venv-larva. Only the single highest-scoring detection is returned for the user to confirm."""
import json, subprocess, threading
from pathlib import Path
HERE = Path(__file__).parent
WEIGHTS = HERE / "models" / "larva-rfdetr-small.pt"
PYTHON = HERE / ".venv-larva" / "bin" / "python"
MIN_CONFIDENCE = 0.5   # test set: every real larva scored >= 0.87; false hits were <= 0.64
_proc = None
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
    best = dets[0] if dets and dets[0]["confidence"] >= MIN_CONFIDENCE else None
    return {"best": best, "considered": len(dets)}
