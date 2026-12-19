$ErrorActionPreference = "Stop"

Write-Host "=== PhysioTwin Unified Verify Gate (Windows) ===" -ForegroundColor Cyan

Write-Host "`n[1/3] Validating Docker Compose configuration..." -ForegroundColor Yellow
docker compose -f infra/docker/docker-compose.yml config | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Docker Compose config validation failed" }
Write-Host "Docker Compose OK" -ForegroundColor Green

Write-Host "`n[2/3] Running TypeScript monorepo checks (typecheck + lint + test + build)..." -ForegroundColor Yellow
npm run verify:ts
if ($LASTEXITCODE -ne 0) { throw "TypeScript verification failed" }
Write-Host "TypeScript Monorepo OK" -ForegroundColor Green

Write-Host "`n[3/3] Running Python AI Engine checks (ruff + mypy + pytest)..." -ForegroundColor Yellow
Push-Location "services/ai-engine"
try {
    $pyExe = if (Test-Path ".venv\Scripts\python.exe") { ".venv\Scripts\python.exe" } else { "python" }
    & $pyExe -m ruff check .
    if ($LASTEXITCODE -ne 0) { throw "ruff check failed" }
    & $pyExe -m ruff format --check .
    if ($LASTEXITCODE -ne 0) { throw "ruff format check failed" }
    & $pyExe -m mypy src
    if ($LASTEXITCODE -ne 0) { throw "mypy strict check failed" }
    & $pyExe -m pytest -m "not slow"
    if ($LASTEXITCODE -ne 0) { throw "pytest failed" }
} finally {
    Pop-Location
}
Write-Host "Python AI Engine OK" -ForegroundColor Green

Write-Host "`n=== ALL VERIFICATION GATES PASSED ===" -ForegroundColor Green
