"""Rust ranker (native/larva-rank) and its Python mirror must agree on random and edge-case inputs."""
import json, math, random, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tapir-helper"))
import larva_detector as L
assert L.RANKER, "build native/larva-rank first: cargo build --release"
rng = random.Random(7); cases = []
for i in range(400):
    dets = [{"x": rng.uniform(-20, 1300), "y": rng.uniform(-20, 740), "width": rng.choice([rng.uniform(5, 60), rng.uniform(200, 700), 0.5]),
             "height": rng.uniform(5, 60), "confidence": rng.uniform(0, 1)} for _ in range(rng.randint(0, 6))]
    known = [{"x": rng.uniform(0, 1280), "y": rng.uniform(0, 720), "dframe": rng.randint(-300, 300)} for _ in range(rng.randint(0, 4))]
    cases.append({"detections": dets, "width": 1280, "height": 720, "context": {"known": known, "larva_len": rng.choice([None, 30.0]), "fps": rng.choice([None, 30.0, 60.0])}})
cases.append({"detections": [], "width": 0, "height": 0, "context": {}})
p = subprocess.run([str(L.RANKER)], input="\n".join(json.dumps(c) for c in cases) + "\n", capture_output=True, text=True, check=True)
bad = 0
for c, line in zip(cases, p.stdout.splitlines()):
    r, py = json.loads(line), L._rank_py(c)
    same = (r["best"] is None) == (py["best"] is None) and r["ambiguous"] == py["ambiguous"] and len(r["ranked"]) == len(py["ranked"]) and \
        all(math.isclose(a["score"], b["score"], rel_tol=1e-9) and a["x"] == b["x"] for a, b in zip(r["ranked"], py["ranked"]))
    if not same and not bad: print(json.dumps(c)[:600]); print(line[:600]); print(json.dumps(py)[:600])
    bad += not same
print(f"{len(cases)} cases, {bad} mismatches"); sys.exit(1 if bad else 0)
