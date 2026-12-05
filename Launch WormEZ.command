#!/bin/zsh
set -eu
cd "${0:A:h}"
# Prefer the AI Models runtime the desktop app installs (Settings > AI Models); fall back to a developer venv.
pack="$HOME/Library/Application Support/WormEZ/AI Models"
python=""
if [[ -f "$pack/installed.json" && -x "$pack/python/bin/python3" ]]; then
  python="$pack/python/bin/python3"; export WORMEZ_MODEL_DIR="$pack/models"
else
  for v in .venv-models .venv-larva .venv; do [[ -x tapir-helper/$v/bin/python ]] && { python=tapir-helper/$v/bin/python; break; }; done
fi
if [[ -z "$python" ]]; then
  echo "The AI models are not installed. Install them from the WormEZ desktop app (Settings > AI Models)."
  exit 1
fi
export PYTHONNOUSERSITE=1 HF_HUB_OFFLINE=1
if curl -fsS http://127.0.0.1:8765/tapir/status >/dev/null 2>&1; then
  open 'http://127.0.0.1:8765/WormEZ.html'
  exit 0
fi
"$python" tapir-helper/server.py &
helper_pid=$!
trap 'kill $helper_pid 2>/dev/null || true' EXIT INT TERM
for attempt in {1..30}; do
  if curl -fsS http://127.0.0.1:8765/tapir/status >/dev/null 2>&1; then
    open 'http://127.0.0.1:8765/WormEZ.html'
    wait $helper_pid
    exit $?
  fi
  sleep .2
done
echo 'TAPIR helper did not start. Check the error above.'
exit 1
