"""Offline CPU dish segmentation. Returns the dish mask at model resolution; the app fits the rim in
Rust (native/model-post dish.rs) and the user confirms it."""
import base64
import importlib.util
import io
from pathlib import Path
import threading
import json
import os
os.environ.setdefault("HF_HUB_OFFLINE", "1")

import model_paths
_seg_model = None
_lock = threading.Lock()
PT_PATH = model_paths.weight('weights.pt')
CONFIG_PATH = Path(__file__).parent / 'models' / 'petri-config.json'

def segmentation_config():
    if not CONFIG_PATH.is_file():
        raise ValueError('Dish weights found. Class mapping and preprocessing configuration are still required.')
    cfg = json.loads(CONFIG_PATH.read_text())
    if cfg.get('architecture') != 'deeplabv3plus' or cfg.get('encoder') != 'mobilenet_v2':
        raise ValueError('Unsupported segmentation architecture')
    if cfg.get('classes') != 3 or cfg.get('dish_class') not in (0, 1, 2):
        raise ValueError('A verified dish class index is required')
    size = cfg.get('input_size', [])
    if len(size) != 2 or any(not isinstance(v, int) or v < 32 or v > 2048 or v % 32 for v in size):
        raise ValueError('Training input size must contain two multiples of 32')
    if cfg.get('resize') != 'stretch' or len(cfg.get('mean', [])) != 3 or len(cfg.get('std', [])) != 3 or any(v <= 0 for v in cfg['std']):
        raise ValueError('Verified RGB normalization and stretch preprocessing are required')
    return cfg

def status():
    if PT_PATH.is_file():
        try: segmentation_config()
        except (ValueError, OSError) as error: return {'available': False, 'reason': str(error)}
        if importlib.util.find_spec('segmentation_models_pytorch') is None:
            return {'available': False, 'reason': 'Local segmentation runtime not installed'}
        return {'available': True, 'backend': 'PyTorch CPU segmentation'}
    return {'available': False, 'reason': 'Petri dish model not installed'}

def predict(payload):
    state = status()
    if not state['available']:
        raise ValueError(state['reason'])
    from PIL import Image
    import numpy as np
    raw = base64.b64decode(payload.get('image', ''), validate=True)
    if len(raw) > 8 * 1024 * 1024:
        raise ValueError('Calibration image is too large')
    image = Image.open(io.BytesIO(raw)).convert('RGB')
    width, height = image.size
    if width * height > 20_000_000:
        raise ValueError('Calibration image dimensions are too large')
    labels, cfg = segmentation_labels(image)
    mask = (labels == cfg['dish_class']).astype(np.uint8)
    out = {'mask': base64.b64encode(mask.tobytes()).decode('ascii'), 'mask_width': int(mask.shape[1]),
           'mask_height': int(mask.shape[0]), 'width': width, 'height': height}
    # The desktop app fits the rim itself (raw=True); the browser launcher gets the fitted rim from here.
    return out if payload.get('raw') else fit_rim(out)

def fit_rim(mask_reply):
    import subprocess
    here = Path(__file__).resolve().parent
    exe = 'wormez-post.exe' if os.name == 'nt' else 'wormez-post'
    binary = next((p for p in (here / 'bin' / exe, here.parent / 'native' / 'model-post' / 'target' / 'release' / exe) if p.is_file()), None)
    if binary is None:
        raise ValueError('Dish rim fitting needs the wormez-post binary (scripts/build-native.sh)')
    reply = subprocess.run([str(binary)], input=json.dumps({'op': 'dish', **mask_reply}) + '\n', capture_output=True, text=True, check=True)
    result = json.loads(reply.stdout.splitlines()[0])
    if 'error' in result:
        raise ValueError(result['error'])
    return result

def segmentation_labels(image):
    global _seg_model
    import torch
    import segmentation_models_pytorch as smp
    import numpy as np
    cfg = segmentation_config()
    resized = image.resize(tuple(cfg['input_size']))
    if cfg.get('grayscale'): resized = resized.convert('L').convert('RGB')
    pixels = np.asarray(resized, dtype=np.float32) / 255
    pixels = (pixels - np.asarray(cfg['mean'], dtype=np.float32)) / np.asarray(cfg['std'], dtype=np.float32)
    with _lock:
        if _seg_model is None:
            torch.set_num_threads(4)
            model = smp.DeepLabV3Plus(encoder_name=cfg['encoder'], encoder_weights=None, classes=3)
            checkpoint = torch.load(PT_PATH, map_location='cpu', weights_only=True)
            model.load_state_dict({k.removeprefix('model.'): v for k, v in checkpoint['state_dict'].items()}, strict=True)
            _seg_model = model.eval()
        with torch.inference_mode():
            labels = _seg_model(torch.from_numpy(pixels.transpose(2, 0, 1).copy())[None]).argmax(1)[0].numpy()
    return labels, cfg
