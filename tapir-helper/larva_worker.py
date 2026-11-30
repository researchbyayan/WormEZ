"""Larva detection worker (runs inside .venv-larva, which has rfdetr 1.5.2 + torch 2.2.2).
Reads one JSON request per line on stdin ({"image": <base64 JPEG/PNG>}) and writes one JSON reply per line:
{"detections": [{"x","y","width","height","confidence"}, ...]} in source-pixel coordinates, best first."""
import base64, io, json, os, sys, warnings
warnings.filterwarnings("ignore")
os.environ.setdefault("HF_HUB_OFFLINE", "1")
from pathlib import Path
import logging; logging.disable(logging.WARNING)
WEIGHTS = Path(__file__).parent / "models" / "larva-rfdetr-small.pt"

def main():
    import torch
    torch.set_num_threads(max(1, min(4, os.cpu_count() or 2)))
    from rfdetr import RFDETRSmall
    from PIL import Image
    model = RFDETRSmall(pretrain_weights=str(WEIGHTS))
    print(json.dumps({"ready": True}), flush=True)
    for line in sys.stdin:
        try:
            req = json.loads(line)
            img = Image.open(io.BytesIO(base64.b64decode(req["image"]))).convert("RGB")
            det = model.predict(img, threshold=float(req.get("threshold", 0.3)))
            rows = sorted(zip(det.confidence.tolist(), det.xyxy.tolist()), reverse=True)
            out = [{"x": (b[0] + b[2]) / 2, "y": (b[1] + b[3]) / 2, "width": b[2] - b[0], "height": b[3] - b[1],
                    "confidence": round(float(c), 4)} for c, b in rows]
            print(json.dumps({"detections": out, "width": img.width, "height": img.height}), flush=True)
        except Exception as exc:  # report and keep serving
            print(json.dumps({"error": str(exc)}), flush=True)

if __name__ == "__main__":
    main()
