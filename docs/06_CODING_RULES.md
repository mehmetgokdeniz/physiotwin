# PhysioTwin — Engineering Standards & Coding Rules

**Stack:** Polyglot TypeScript (`apps/web`, `apps/api`, `packages/shared`) + Python 3.11 (`services/ai-engine`, `services/simulator`) + ESP32 C++/PlatformIO (`firmware/esp32`)

---

## 1. The Golden Coding Commandments

1. **Strict Typing Everywhere:**
   - **TypeScript:** `"strict": true`, `"noUncheckedIndexedAccess": true`, `"exactOptionalPropertyTypes": true`. **Zero `any`** (`unknown` + Zod parser required). Explicit return types on exported functions and services.
   - **Python:** 100% type annotations on all functions (`mypy --strict`). **Zero untyped `dict[str, Any]` across API boundaries**. Pydantic v2 (`ConfigDict(extra="forbid", strict=True)`).
2. **Boundary Validation Mandatory:** Every HTTP request body, query param, env variable, MQTT message, and AI response MUST be validated with **Zod** (`apps/api`, `apps/web`) or **Pydantic v2** (`services/ai-engine`).
3. **Modularity Cap:** Maximum **200 lines** per React component, NestJS controller, or FastAPI router; extract hooks, sub-components, and pure domain helpers cleanly.
4. **Zero Raw Fetching in UI:** Ban raw `useEffect(() => fetch(...))` in React. All server state MUST use **TanStack Query**; UI/3D selection state uses **Zustand**. Forms use `react-hook-form` + Zod resolver.
5. **Ubiquitous Language:** Exact English identifiers from [GLOSSARY.md](./GLOSSARY.md). Never introduce forbidden synonyms (`device`, `asset`, `work_order`, `alarm`, `part`).
6. **Integer USD Cents Only:** Never use `float`/`number` decimals for money in DB or backend logic. Use `BigInt` (`apps/api`) / `int` (`services/ai-engine`).
7. **UTC Timestamps Only:** Persist and transmit ISO-8601 UTC (`Z`). Local timezone formatting lives solely in `apps/web` display helpers.
8. **ACID Boundaries:** Multi-table writes in `apps/api` MUST run inside `prisma.$transaction`.
9. **XSS-Safe Rendering:** Markdown from GraphRAG (`checklist_markdown`) MUST pass through `rehype-sanitize`. Zero `dangerouslySetInnerHTML`.
10. **Zero Hardcoded Secrets / URLs:** Load strictly via validated config modules (`zod` / `pydantic-settings`). Fail fast on startup if required secrets are missing.
11. **Zero Silent Failures:** Map every domain error to an exact code from [ERROR_CATALOG.md](./ERROR_CATALOG.md). Never log passwords, JWTs, API keys, or raw refresh tokens.
12. **Mandatory `verify` Gate:** No slice or PR is complete until the full `verify` check passes with zero errors and zero warnings.

---

## 2. Canonical Repository Folder Structure

```text
physiotwin/
├── apps/
│   ├── api/                        # NestJS 10 + Prisma + BullMQ + Socket.IO + MQTT
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/         # Immutable Prisma + TimescaleDB raw SQL migrations
│   │   │   └── seed.ts             # Guarded idempotent bootstrap seed
│   │   └── src/
│   │       ├── config/             # Zod-validated env schema (fail-fast)
│   │       ├── common/             # Filters (ERROR_CATALOG), Guards (RBAC), Interceptors
│   │       ├── modules/
│   │       │   ├── auth/
│   │       │   ├── users/
│   │       │   ├── production-lines/
│   │       │   ├── machines/
│   │       │   ├── telemetry/      # MQTT consumer + interpolation + TimescaleDB writer
│   │       │   ├── predictions/    # AI Engine HTTP client + status/alert rules
│   │       │   ├── visual-inspections/
│   │       │   ├── alerts/
│   │       │   ├── tickets/        # FSM + INV-06 two-step closure + feedback export
│   │       │   ├── knowledge/      # PDF upload + BullMQ GraphRAG triggers
│   │       │   ├── models/         # Registry + retraining lock
│   │       │   ├── storage/        # MinIO private buckets + 300s presigned URLs
│   │       │   ├── realtime/       # Socket.IO /realtime gateway
│   │       │   └── audit/          # Append-only audit log writer
│   │       ├── app.module.ts
│   │       └── main.ts
│   └── web/                        # React 18 + Vite + Tailwind + Three.js (R3F) + ECharts
│       ├── e2e/                    # Playwright E2E specs
│       └── src/
│           ├── api/                # Typed Axios/fetch client + TanStack Query hooks
│           ├── components/
│           │   ├── ui/             # StatusBadge, KpiMetricCard, Modal, Skeleton
│           │   ├── charts/         # TelemetryLiveChart, ShapWaterfallChart, TftAttentionHeatmap
│           │   ├── twin/           # DigitalTwinCanvas, ComponentInspectorDrawer
│           │   └── visual/         # HeatmapComparisonViewer
│           ├── features/           # Route-level feature modules (<=200 lines per file)
│           ├── stores/             # Zustand (theme, displayCurrency, selectedComponent)
│           ├── lib/                # Formatting (UTC->local, cents->USD/TRY/EUR)
│           └── main.tsx
├── packages/
│   └── shared/                     # Shared Zod schemas, enums & TypeScript DTO types
├── services/
│   ├── ai-engine/                  # Python 3.11 + FastAPI
│   │   ├── src/
│   │   │   ├── api/                # FastAPI internal routers (<=200 lines each)
│   │   │   ├── core/               # Settings (pydantic-settings), auth key, logging
│   │   │   ├── domain/             # Pure math formulas (PINN loss, PHM score, RMS, cost)
│   │   │   ├── signal/             # FFT & CWRU bearing fault classifier
│   │   │   ├── models/             # PINN, TFT, PatchCore (anomalib), RSF, LightGBM+SHAP
│   │   │   ├── drift/              # River ADWIN + SciPy KS-Test separator
│   │   │   ├── graphrag/           # PDF chunker + Neo4j cypher loader/retriever
│   │   │   ├── agents/             # LangGraph 3-node workflow + Hybrid Gemini/Ollama LLM
│   │   │   └── storage/            # MinIO Python client
│   │   └── tests/                  # pytest unit + integration tests
│   └── simulator/                  # Python MQTT TLS replay simulator (C-MAPSS / CWRU)
├── firmware/
│   └── esp32/                      # PlatformIO C++ firmware (MPU6050/DS18B20/INA219)
├── infra/
│   ├── docker/                     # Dockerfiles & docker-compose.yml / .prod.yml
│   ├── mosquitto/                  # mosquitto.conf, acl.example, TLS cert scripts
│   └── scripts/                    # verify.ps1, verify.sh, backup-db.sh
├── data/
│   └── raw/                        # Git-ignored raw datasets (cmapss, cwru, femto, mvtec_ad)
├── docs/                           # SpecForge Single Source of Truth
└── AGENTS.md / CLAUDE.md / .cursorrules
```

---

## 3. Layer Responsibilities & Dependency Direction

- **Frontend (`apps/web`):** `Route/Feature -> Components -> TanStack Query Hooks / Zustand Store -> Typed API Client -> packages/shared`. Zero business math or threshold logic hardcoded in UI components.
- **Core Backend (`apps/api`):** `Controller -> Service (Business + ACID + RBAC) -> Repository (Prisma / Raw SQL) / External Adapter (MinIO / AI Engine / MQTT)`. Controllers never call Prisma directly.
- **AI Engine (`services/ai-engine`):** `FastAPI Router -> Orchestration Service -> Pure Domain / Model Inference / Neo4j / MinIO`. All mathematical functions live in `src/domain/` as pure, deterministic, unit-testable functions.

---

## 4. Forbidden Anti-Patterns

- ❌ `any`, `as unknown as T` casts without runtime guard, `@ts-ignore`, or Python `# type: ignore` without ticket reference.
- ❌ Floating-point arithmetic on money columns (`spare_part_cost_cents * 0.15` without integer rounding policy).
- ❌ Raw SQL string concatenation (always Prisma query builder or tagged `$queryRaw` parameterized queries).
- ❌ Exposing internal services (`ai-engine`, `timescaledb`, `neo4j`, `redis`, `minio`) on public Docker ports in production.
- ❌ Committing `.env`, TLS private keys, model weights (`.pt`/`.ckpt`), or `data/raw/` datasets to Git.
- ❌ Hallucinated repair steps when Neo4j returns zero manual citations (MUST emit `INSUFFICIENT_MANUAL_CONTEXT`).

---

## 5. Git & Commit Conventions

- **Conventional Commits:** `feat(tickets): enforce two-step closure invariant`, `fix(ai-engine): clamp negative predicted_rul`, `test(domain): add PINN loss worked example`, `docs(adr): ...`.
- **Canonical `verify` Commands:**
  - **TypeScript (`apps/api`, `apps/web`, `packages/shared`):** `npm run typecheck && npm run lint && npm run test && npm run build`
  - **Python (`services/ai-engine`):** `ruff check . && ruff format --check . && mypy src && pytest`
  - **Unified Root Gate:** `./infra/scripts/verify.sh` (Linux/macOS/CI) or `.\infra\scripts\verify.ps1` (Windows).
