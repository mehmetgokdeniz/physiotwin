# PhysioTwin — Vertical-Slice Implementation Plan

> **Strict Sequential Execution Law:**  
> **Slice `N+1` CANNOT begin until Slice `N` passes 100% of unit/integration tests, the unified `verify` command, and all acceptance criteria.**  
> Track progress using `[x]` checkboxes and execute each slice via **`spec-slice`**.

---

## Slice 0: Monorepo Foundation, Tooling & Infrastructure Stack
**Goal:** Establish repository skeleton, strict compilers, Docker Compose stack, `.env` fail-fast validation, and green `verify` scripts.
- [x] Validation Schema / DTOs: `packages/shared` (canonical enums from `GLOSSARY.md` + Zod env schemas) and `services/ai-engine/src/core/config.py` (`pydantic-settings` fail-fast)
- [x] Database Model & Migration: `infra/docker/docker-compose.yml` (`timescaledb`, `neo4j`, `redis`, `mosquitto` TLS config + ACL template, `minio` private buckets) + empty Prisma bootstrap
- [x] Domain Service & ACID Transactions: Health check endpoints (`apps/api` `GET /api/v1/health`, `services/ai-engine` `GET /health`) + constant-time `X-Internal-Service-Key` middleware + global `ERROR_CATALOG.md` exception filter
- [x] Unit & Integration Tests: Smoke tests for env fail-fast, error envelope formatting, internal service key guard
- [x] API Endpoint / Controller / State Wiring: Root npm workspaces (`apps/api`, `apps/web`, `packages/shared`), `pyproject.toml` (`ruff`, `mypy --strict`, `pytest`), `infra/scripts/verify.ps1` & `verify.sh`
- [x] UI Screen / Component Integration: `apps/web` Vite + Tailwind + Dual-Theme CSS tokens (`Dark`/`Light`) + `StatusBadge` preview shell
- [x] `verify` Command Green & Acceptance Criteria Validated (`docker compose config` valid, all compilers/linters/tests green)

## Slice 1: Authentication, RBAC & Base Layout Shell
**Goal:** Complete secure login, JWT access + rotating `HttpOnly` refresh cookie with replay detection, RBAC guards, users admin, and app shell with theme toggle.
- [x] Validation Schema / DTOs: Login, refresh, user CRUD Zod schemas in `packages/shared`
- [x] Database Model & Migration: `users`, `refresh_tokens`, `audit_log` Prisma models + migration + idempotent `seed.ts` (prod-guarded)
- [x] Domain Service & ACID Transactions: Argon2id hashing, token rotation `$transaction` with `family_id` replay revocation, `RolesGuard`, last-admin lockout protection, `audit_log` writer
- [x] Unit & Integration Tests: Auth login/logout/refresh/replay-attack tests, brute-force rate limit test, RBAC matrix test (`403` for unauthorized roles)
- [x] API Endpoint / Controller / State Wiring: `/auth/*`, `/users/*`, `/audit-logs`
- [x] UI Screen / Component Integration: `SCR-01` (`/login`), collapsible sidebar/topbar shell, **Dark/Light theme toggle**, `SCR-12` (`/admin/users`), `SCR-13` (`/settings`)
- [x] `verify` Command Green & Acceptance Criteria Validated

## Slice 2: Production Lines, Machines, Components, Thresholds & MinIO `.glb` Assets
**Goal:** Full machine onboarding with `physical_params`, `.glb` 3D upload to private MinIO buckets with 300 s signed URLs, and configurable threshold profiles.
- [x] Validation Schema / DTOs: Production line, machine, component, `physical_params`, `threshold_profile` Zod schemas (thermodynamic bounds checks)
- [x] Database Model & Migration: `production_lines`, `threshold_profiles`, `machines`, `components` + indexes + default 4 profile seeds
- [x] Domain Service & ACID Transactions: `StorageService` (MinIO private bucket + magic-byte MIME validation + 300 s signed GET URL), cost-field redaction mapper for `FIELD_TECHNICIAN`, `ON DELETE RESTRICT` check
- [x] Unit & Integration Tests: Physical param bounds validation, MIME spoof rejection (`.exe` → `.glb`), technician cost redaction test, signed URL TTL test
- [x] API Endpoint / Controller / State Wiring: `/production-lines/*`, `/machines/*`, `/machines/:id/model-3d`, `/machines/:id/model-3d-url`, `/threshold-profiles/*`
- [x] UI Screen / Component Integration: `SCR-10` (`/admin/machines`), `SCR-11` (`/admin/thresholds` profile tab), `SCR-02` (`/`) Fleet Command Center base grid
- [x] `verify` Command Green & Acceptance Criteria Validated

## Slice 3: IoT Telemetry Ingestion, MQTT TLS, TimescaleDB Hypertable, FFT & Simulator
**Goal:** Real-time ≥ 10 Hz ingestion from ESP32 firmware and Python C-MAPSS/CWRU simulator through Mosquitto TLS → TimescaleDB hypertable → Socket.IO live charts.
- [x] Validation Schema / DTOs: MQTT telemetry & heartbeat Zod/Pydantic schemas, range & NaN checks
- [x] Database Model & Migration: `sensor_readings` TimescaleDB hypertable, compression & 365-day retention SQL migration
- [x] Domain Service & ACID Transactions: `services/ai-engine/src/signal/fft.py` (RMS + FFT peak + CWRU bearing fault classifier), linear interpolation (≤ 3 samples), `OFFLINE` heartbeat monitor (> 10 s), idempotent `(time, machine_id)` insert
- [x] Unit & Integration Tests: Worked RMS example (`3.5355`), FFT sine-wave peak test, out-of-range rejection, interpolation gap flag, simulator end-to-end smoke test
- [x] API Endpoint / Controller / State Wiring: `/internal/v1/signal/fft`, MQTT consumer service, `GET /machines/:id/telemetry`, Socket.IO `/realtime` `telemetry:update` & `machine:status`
- [x] UI Screen / Component Integration: `TelemetryLiveChart` (Apache ECharts, tabular-nums, threshold lines) + live WS latency badge in top bar + ESP32 PlatformIO firmware (`firmware/esp32/`) & `services/simulator/`
- [x] `verify` Command Green & Acceptance Criteria Validated

## Slice 4: Deep Learning & ML Engine (PINN, TFT, Drift, Survival, LightGBM + SHAP)
**Goal:** Physics-constrained RUL prediction, TFT attention, ADWIN/KS sensor drift suppression (INV-05), RSF survival curve, and integer-cent LightGBM/SHAP cost optimization.
- [x] Validation Schema / DTOs: Hybrid prediction request/response Pydantic v2 & Zod schemas
- [x] Database Model & Migration: `model_versions`, `predictions`, `alerts` tables + partial unique active model index
- [x] Domain Service & ACID Transactions: Pure math domain module (`pinn_loss`, `nasa_phm_score`, `expected_cost_cents`), PINN + GradNorm training script (C-MAPSS FD001–FD004 benchmark), TFT attention, River ADWIN + SciPy KS separator, RSF + LightGBM + SHAP pipeline, atomic model promotion `$transaction`
- [x] Unit & Integration Tests: Exact worked example tests (`62.59`, `2.8764`, `230000` cents), single-channel drift vs. correlated degradation test (INV-05), negative RUL clamp test, model promotion rollback test
- [x] API Endpoint / Controller / State Wiring: `/internal/v1/predict/hybrid`, `/internal/v1/models/train`, `GET/POST /machines/:id/predict`, `/machines/:id/cost-curve`, `/alerts/*`, `/models/*`
- [x] UI Screen / Component Integration: `SCR-04` (`/machines/:id/analytics`), `ShapWaterfallChart`, `TftAttentionHeatmap`, `SCR-06` (`/alerts`), `SCR-11` model registry tab
- [x] `verify` Command Green & Acceptance Criteria Validated

## Slice 5: Mandatory PatchCore Visual Anomaly Detection Pipeline
**Goal:** Complete RGB/thermal surface defect detection with segmentation heatmaps, private MinIO storage, and live alerts (MVTec AD benchmark + custom baseline support).
- [x] Validation Schema / DTOs: Visual inspection upload/response Zod & Pydantic schemas (JPEG/PNG ≤ 10 MB magic-byte verified)
- [x] Database Model & Migration: `visual_inspections` table + index `(machine_id, captured_at DESC)`
- [x] Domain Service & ACID Transactions: `anomalib` PatchCore service + heatmap PNG overlay writer to private MinIO bucket + alert threshold integration + MVTec AD eval script (with CC BY-NC-SA 4.0 notice)
- [x] Unit & Integration Tests: Corrupt/spoofed image rejection, healthy vs. defective synthetic image inference test, presigned heatmap URL TTL test
- [x] API Endpoint / Controller / State Wiring: `/internal/v1/visual/patchcore`, `POST/GET /machines/:id/visual-inspections`
- [x] UI Screen / Component Integration: `SCR-05` (`/machines/:id/visual`) with `HeatmapComparisonViewer` side-by-side slider & upload dropzone
- [x] `verify` Command Green & Acceptance Criteria Validated

## Slice 6: GraphRAG (Neo4j), LangGraph Multi-Agent & Two-Step Maintenance Tickets
**Goal:** PDF manual ingestion into Neo4j, async 3-node LangGraph repair checklist generator (Gemini + Ollama fallback, INV-08 citation law), and INV-06 two-step ticket workflow.
- [x] Validation Schema / DTOs: Document upload, ticket CRUD/transition, feedback export Zod & Pydantic schemas
- [x] Database Model & Migration: `knowledge_documents`, `maintenance_tickets` tables + `uq_active_ticket_dedup` partial unique index + Neo4j constraints/indexes
- [x] Domain Service & ACID Transactions: PDF parser & Neo4j GraphRAG loader, Hybrid Gemini/Ollama LLM adapter, LangGraph 3-node graph (Diagnosis → Guide → Planning with `INSUFFICIENT_MANUAL_CONTEXT` guard), BullMQ `pdf-ingestion` & `agent-ticket-generation` queues, optimistic-locked ticket FSM `$transaction`
- [x] Unit & Integration Tests: Full `TicketStatus` FSM test (blocking `FIELD_TECHNICIAN` direct close per INV-06), ticket deduplication race test, LLM fallback test (Gemini down → Ollama), zero-context refusal test (INV-08), XSS sanitization test on `ChecklistMarkdownView`
- [x] API Endpoint / Controller / State Wiring: `/documents/*`, `/tickets/*`, `/tickets/export-feedback`, `/internal/v1/graphrag/ingest`, `/internal/v1/agents/generate-ticket`, WS `ticket:updated`
- [x] UI Screen / Component Integration: `SCR-07` (`/tickets`), `SCR-08` (`/tickets/:id`) with `ChecklistMarkdownView`, `SCR-09` (`/knowledge`)
- [x] `verify` Command Green & Acceptance Criteria Validated

## Slice 7: 3D Digital Twin Studio (`React Three Fiber`)
**Goal:** Interactive 60 FPS `.glb` 3D Digital Twin with live thermal/vibration/drift mesh coloring and clickable component drill-down drawer.
- [x] Validation Schema / DTOs: `component_risk_json` contract verification & mesh node fallback handling
- [x] Database Model & Migration: Seeded demo motor `.glb` metadata mapping (dev-only)
- [x] Domain Service & ACID Transactions: Risk-to-color shader interpolation helper (`HEALTHY` emerald → `WARNING` amber → `CRITICAL` red; `SENSOR_DRIFT` violet ring), low-power reduced-motion fallback
- [x] Unit & Integration Tests: Color lerp boundary unit tests, drawer state transition tests, missing `.glb` graceful empty state
- [x] API Endpoint / Controller / State Wiring: Wire `useMachineRealtime` Socket.IO room subscription to `DigitalTwinCanvas`
- [x] UI Screen / Component Integration: `SCR-03` (`/machines/:id/twin`) — `DigitalTwinCanvas`, floating HUD, `ComponentInspectorDrawer` (live ECharts + TFT + SHAP + PatchCore thumbnail + ticket CTA)
- [x] `verify` Command Green & Acceptance Criteria Validated

## Slice 8: Production Hardening, E2E Suite & `PROD_CONFIG.md` Audit
**Goal:** Full Playwright E2E coverage, latency SLA verification (≤ 500 ms telemetry, ≤ 8 s agentic report), Docker prod compose hardening, and complete `PROD_CONFIG.md` audit sign-off.
- [x] Validation Schema / DTOs: Verify zero unvalidated boundaries across entire repo
- [x] Database Model & Migration: Verify prod seed guard blocks demo data when `NODE_ENV=production`, test DB backup & restore script (`infra/scripts/backup-db.sh`)
- [x] Domain Service & ACID Transactions: Verify rate limits, security headers (`helmet`), CORS allowlist, non-root Docker containers, and `test-security` audit
- [x] Unit & Integration Tests: Full Playwright E2E suite (login, dark/light toggle, live simulator twin update, visual inspection upload, Tech → `IN_REVIEW` → Engineer → `CLOSED`)
- [x] API Endpoint / Controller / State Wiring: Production `infra/docker/docker-compose.prod.yml` with internal-only networks & reverse proxy TLS termination
- [x] UI Screen / Component Integration: Accessibility audit (WCAG AA contrast Dark & Light, keyboard nav, touch targets)
- [x] `verify` Command Green & ALL `PROD_CONFIG.md` checklist items marked PASS + final benchmark report generated
