#!/usr/bin/env bash
set -euo pipefail

echo "=== PhysioTwin Unified Verify Gate ==="

echo "[1/3] Validating Docker Compose configuration..."
docker compose -f infra/docker/docker-compose.yml config > /dev/null

echo "[2/3] Running TypeScript monorepo checks (typecheck + lint + test + build)..."
npm run verify:ts

echo "[3/3] Running Python AI Engine checks (ruff + mypy + pytest)..."
(
  cd services/ai-engine
  PY_BIN="python3"
  if [[ -x ".venv/bin/python" ]]; then PY_BIN=".venv/bin/python"; fi
  "$PY_BIN" -m ruff check .
  "$PY_BIN" -m ruff format --check .
  "$PY_BIN" -m mypy src
  "$PY_BIN" -m pytest -m "not slow"
)

echo "=== ALL VERIFICATION GATES PASSED ==="
