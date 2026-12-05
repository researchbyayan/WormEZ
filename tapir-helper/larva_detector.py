"""Offline larva detector (RF-DETR Small trained in Roboflow, project wormez-larva-detection, 52 images).
Returns raw detections in source pixels; the app ranks them in Rust (native/model-post)."""
import base64, io, os, threading
os.environ.setdefault("HF_HUB_OFFLINE", "1")
import model_paths

_model = None
_lock = threading.Lock()

def status():
    weights = model_paths.weight("larva-rfdetr-small.pt")
    if not weights.is_file():
        return {"available": False, "reason": "Larva model is not installed"}
    try:
        import rfdetr  # noqa: F401
    except ImportError:
        return {"available": False, "reason": "Larva model runtime is not installed"}
    return {"available": True, "backend": "RF-DETR Small, CPU"}

def _get():
    global _model
    if _model is None:
        import logging, warnings
        warnings.filterwarnings("ignore"); logging.getLogger("rfdetr").setLevel(logging.ERROR)
        from rfdetr import RFDETRSmall
        _model = RFDETRSmall(pretrain_weights=str(model_paths.weight("larva-rfdetr-small.pt")))
    return _model

def predict(payload):
    st = status()
    if not st["available"]:
        raise ValueError(st["reason"])
    image = payload.get("image")
    if not isinstance(image, str) or not image:
        raise ValueError("An image is required")
    from PIL import Image
    img = Image.open(io.BytesIO(base64.b64decode(image))).convert("RGB")
    with _lock:
        det = _get().predict(img, threshold=float(payload.get("threshold", 0.3)))
    rows = sorted(zip(det.confidence.tolist(), det.xyxy.tolist()), reverse=True)
    out = [{"x": (b[0] + b[2]) / 2, "y": (b[1] + b[3]) / 2, "width": b[2] - b[0], "height": b[3] - b[1],
            "confidence": round(float(c), 4)} for c, b in rows]
    return {"detections": out, "width": img.width, "height": img.height}
