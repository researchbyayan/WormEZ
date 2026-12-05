"""Where the model weights live. The app sets WORMEZ_MODEL_DIR to the installed AI Models folder;
in a source checkout the weights sit in tapir-helper/models (the TAPIR checkpoint may sit beside it)."""
import os
from pathlib import Path
HERE = Path(__file__).resolve().parent

def model_dir():
    env = os.environ.get("WORMEZ_MODEL_DIR")
    return Path(env) if env else HERE / "models"

def weight(name):
    for p in (model_dir() / name, HERE / "models" / name, HERE / name):
        if p.is_file():
            return p
    return model_dir() / name
