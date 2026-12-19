# PhysioTwin — Testing Strategy & Quality Gates

**Testing Depth:** Full Pyramid — Unit (100% formulas, FSM, RBAC) + Integration (API/DB/AI/MQTT) + E2E (Playwright critical paths)

---

## 1. Testing Pyramid & Tooling

| Layer | Service | Framework | Target |
| :--- | :--- | :--- | :--- |
| **Unit Tests** | `apps/api`, `apps/web`, `packages/shared` | **Vitest** (or Jest for NestJS DI compatibility) | Pure domain helpers, `TicketStatus`/`MachineStatus` FSMs, integer-cent cost math, Zod schemas, RBAC guards, cost field redaction, React component states. |
| **Unit Tests** | `services/ai-engine` | **pytest** + `numpy.testing` | Exact worked examples from [01_PRD.md](./01_PRD.md) §5: PINN total loss (`62.59`), NASA PHM score (`2.8764`), vibration RMS (`3.5355`), expected maintenance cost (`230000` cents), ADWIN/KS single-channel vs. correlated separation, FFT dominant frequency detection, GraphRAG empty-context refusal (`INSUFFICIENT_MANUAL_CONTEXT`). |
| **Integration Tests** | `apps/api` | **Jest/Vitest + Supertest + Testcontainers (TimescaleDB + Redis)** | Full REST API contract, Prisma `$transaction` rollbacks, refresh-token reuse detection (`family_id` revocation), ticket deduplication unique index, INV-06 closure enforcement, MinIO presigned URL TTL check, MQTT out-of-range rejection. |
| **Integration Tests** | `services/ai-engine` | **pytest + `pytest-asyncio` + `httpx.AsyncClient`** | Internal key auth (`401` on bad/missing `X-Internal-Service-Key`), `/internal/v1/signal/fft`, `/predict/hybrid`, `/visual/patchcore` (fixture image → mask PNG), LangGraph 3-node workflow with mocked Neo4j + Hybrid LLM fallback (Gemini failure → Ollama route). |
| **End-to-End (E2E)** | Full Stack | **Playwright** | Critical user journeys against Docker Compose test stack (light/dark theme, login, live simulated telemetry updating 3D Twin canvas, PatchCore upload, ticket lifecycle Tech → `IN_REVIEW` → Engineer → `CLOSED`). |
| **Performance / Latency** | Full Stack | Lightweight Python/Node load harness | Verify p95 telemetry → inference → WebSocket push `<= 500 ms`; verify async Agentic AI report generation `<= 8 s`. |
| **Benchmark Evaluation** | ML Pipeline | `services/ai-engine/eval/` scripts | Reproducible validation of C-MAPSS FD001 RMSE (`<= 13.0`), PHM Score (`<= 250`), CWRU Macro F1 (`>= 0.98`), MVTec AD AUROC (`>= 0.975`), Drift FPR (`<= 0.03`), RAGAS Faithfulness (`>= 0.90`). |

---

## 2. Mandatory 100% Coverage Zones

1. **Mathematical Invariants (`services/ai-engine/src/domain/`):** Every formula in `01_PRD.md` §5 MUST have deterministic assertions matching worked examples within `1e-4` (exact integer match for cents!).
2. **State Machines (`TicketStatus`, `MachineStatus`, `KnowledgeDocumentStatus`):** Every allowed transition AND every forbidden transition (especially `IN_PROGRESS -> CLOSED` by `FIELD_TECHNICIAN`, `SENSOR_DRIFT -> CRITICAL` from single drifted channel, and mutations on `CLOSED`/`CANCELLED`).
3. **RBAC & Anti-IDOR Guards:** Matrix test asserting `403 RBAC_FORBIDDEN` for every unauthorized `(Role, Endpoint)` pair in `09_RBAC_PERMISSIONS.md`, plus cost field redaction assertions for `FIELD_TECHNICIAN`.
4. **Security Boundaries:** Refresh-token replay revocation, constant-time `X-Internal-Service-Key`, upload magic-byte MIME spoof rejection (e.g., `.exe` renamed to `.pdf` or `.png`), XSS sanitization in `ChecklistMarkdownView`.

---

## 3. Test Factories & Fixtures Blueprint

- `apps/api/test/factories/`: Deterministic builders (`buildUser(role)`, `buildMachine(overrides)`, `buildTelemetryPayload(overrides)`, `buildTicket(status)`).
- `services/ai-engine/tests/fixtures/`:
  - Synthetic 1 kHz sine-wave vibration arrays (known peak Hz & RMS)
  - Minimal valid JPEG/PNG images (healthy & synthetic defect)
  - Minimal 2-page PDF manual fixture
  - C-MAPSS FD001 mini-slice (2 engines) for fast CI smoke runs (`< 2 s`) without requiring multi-GB downloads.
- Zero tests may depend on live internet, paid Gemini API keys, or external MVTec AD downloads inside CI; LLM/Neo4j/MinIO use deterministic fakes/mocks in unit tests and Docker service containers in integration tests.

---

## 4. Exact CLI Commands

```bash
# TypeScript monorepo checks
npm run typecheck
npm run lint
npm run test          # unit tests
npm run test:int      # integration tests (Supertest + Testcontainers)
npm run test:e2e      # Playwright E2E
npm run build

# Python AI Engine checks
cd services/ai-engine
ruff check .
ruff format --check .
mypy src
pytest -m "not slow"  # CI unit + fast integration suite
pytest -m slow        # Full benchmark evals (requires local datasets & GPU optional)

# Unified SpecForge verify gate
./infra/scripts/verify.sh       # Linux/macOS/CI
.\infra\scripts\verify.ps1      # Windows PowerShell
```
