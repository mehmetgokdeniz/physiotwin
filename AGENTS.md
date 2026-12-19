# PhysioTwin — Project Constitution (`AGENTS.md`)

> **SUPREME LAW:** This repository is governed by **SpecForge (Spec-Driven AI Development)**.  
> Before writing or editing any application source file, read the relevant specification documents in `docs/`.

---

## Single Source of Truth (`docs/`)

| Document | Authority |
| :--- | :--- |
| [docs/GLOSSARY.md](./docs/GLOSSARY.md) | Canonical English code/DB identifiers, forbidden synonyms, enums & Neo4j labels. |
| [docs/01_PRD.md](./docs/01_PRD.md) | Functional modules, global invariants (`INV-01`–`INV-09`), worked math formulas & benchmarks. |
| [docs/02_TRD_TECHNICAL_SPEC.md](./docs/02_TRD_TECHNICAL_SPEC.md) | Architecture, auth/security, REST/Internal/MQTT/WS contracts, ACID boundaries & env matrix. |
| [docs/03_APPFLOW.md](./docs/03_APPFLOW.md) | Route map (`SCR-01`–`SCR-13`), Mermaid FSMs & sequence diagrams. |
| [docs/04_DATABASE_SCHEMA.md](./docs/04_DATABASE_SCHEMA.md) | TimescaleDB / PostgreSQL 16 DDL, indexes, dedup constraints, seed guard & Neo4j schema. |
| [docs/05_UI_UX_DESIGN.md](./docs/05_UI_UX_DESIGN.md) | Dual-theme (`Dark` default + `Light` toggle) design tokens, typography & 3D Digital Twin specs. |
| [docs/06_CODING_RULES.md](./docs/06_CODING_RULES.md) | Strict TS/Python typing, repo layout, layer boundaries & anti-patterns. |
| [docs/07_IMPLEMENTATION_PLAN.md](./docs/07_IMPLEMENTATION_PLAN.md) | Sequential vertical slices (`Slice 0`–`Slice 8`) & `[ ]` acceptance checkboxes. |
| [docs/08_TESTING_STRATEGY.md](./docs/08_TESTING_STRATEGY.md) | Full testing pyramid (unit/integration/Playwright E2E) & CLI commands. |
| [docs/09_RBAC_PERMISSIONS.md](./docs/09_RBAC_PERMISSIONS.md) | Role matrix (`FIELD_TECHNICIAN`, `MAINTENANCE_ENGINEER`, `SYSTEM_ADMIN`) & anti-IDOR rules. |
| [docs/ERROR_CATALOG.md](./docs/ERROR_CATALOG.md) | Standard JSON error envelope & error code registry. |
| [docs/PROD_CONFIG.md](./docs/PROD_CONFIG.md) | Pre-production security, backup, licensing (`MVTec AD` INV-09) & deployment audit matrix. |
| [docs/adr/0001-stack-and-architecture.md](./docs/adr/0001-stack-and-architecture.md) | Locked stack & architecture decision record. |

---

## The 12 Inviolable Commandments

1. **Strict Typing Everywhere:** TypeScript `"strict": true` with **zero `any`**; Python 100% typed (`mypy --strict`) with **zero untyped `dict[str, Any]`** across API boundaries.
2. **Validate Every Boundary:** Use **Zod** (`apps/api`, `apps/web`, `packages/shared`) and **Pydantic v2** (`services/ai-engine`, `extra="forbid"`) on all HTTP payloads, query params, MQTT frames, env vars, and AI responses.
3. **Integer USD Cents Only (`INV-01`):** Store and compute all monetary values strictly as signed integer USD cents (`BIGINT` / `BigInt` / `int`). Never use floating-point money math.
4. **Server-Side Calculations & UTC Purity (`INV-02`, `INV-03`):** Clients never compute authoritative RUL, physics residuals, drift flags, or costs. Persist/transmit all timestamps strictly in ISO-8601 UTC (`Z`).
5. **Physical Consistency & Drift Suppression (`INV-04`, `INV-05`):** Clamp `predicted_rul >= 0`. Single-channel `SUSPECTED_SENSOR_DRIFT` MUST NOT escalate a machine to `CRITICAL` mechanical failure.
6. **Two-Step Ticket Closure & Immutable Logs (`INV-06`, `INV-07`):** `FIELD_TECHNICIAN` can never transition a ticket directly to `CLOSED` (must submit feedback → `IN_REVIEW` for `MAINTENANCE_ENGINEER`). `sensor_readings`, `predictions`, and `audit_log` are strictly append-only.
7. **Grounded GraphRAG & XSS Safety (`INV-08`):** Emit `"INSUFFICIENT_MANUAL_CONTEXT"` instead of hallucinating when Neo4j has zero matching steps. Always render `checklist_markdown` through `rehype-sanitize`.
8. **ACID Multi-Table Mutations:** Wrap ticket transitions, deduplication, model promotions, and refresh-token rotations inside atomic `prisma.$transaction` blocks.
9. **Dual-Theme Design Token Fidelity:** Follow exact CSS variables in `docs/05_UI_UX_DESIGN.md` (`Dark` default + `Light` toggle), `JetBrains Mono` tabular-nums for live telemetry, and violet (`#8B5CF6`) for `SENSOR_DRIFT` (never mechanical red).
10. **Modularity & Fetching Discipline:** Max **200 lines** per React component, NestJS controller, or FastAPI router. Ban raw `useEffect` fetching; enforce **TanStack Query** + **Zustand** + `react-hook-form`.
11. **Zero Hardcoded Secrets & Prod Lock (`PROD_CONFIG.md`):** No secrets, tokens, or `data/raw/` datasets in Git. All internal services (`ai-engine`, `timescaledb`, `neo4j`, `redis`, `minio`) remain private-network only. Keep `MVTec AD` CC BY-NC-SA 4.0 strictly non-commercial (`INV-09`).
12. **Sequential Slices, `verify` Gate & Structured Report:** Never start Slice `N+1` until Slice `N` passes 100% of tests and the unified `verify` script (`./infra/scripts/verify.sh` or `.\infra\scripts\verify.ps1`). End every slice with a structured **Done / Remaining / Global Progress** report.

---

## 6-Step Execution Protocol (`spec-slice`)
1. Review the relevant `docs/` specs for the next unchecked slice in `docs/07_IMPLEMENTATION_PLAN.md`.
2. Implement **Validation Schemas / DTOs** (`packages/shared`, Pydantic v2).
3. Implement **Database Models / Migrations** (Prisma + TimescaleDB raw SQL if needed).
4. Implement **Domain Services & ACID Transactions** + pure math/FSM helpers.
5. Write **Unit & Integration Tests** covering worked examples, FSMs, and RBAC matrix.
6. Wire **API / WebSocket / UI**, run **`verify`** until green, check off `[x]` in `docs/07_IMPLEMENTATION_PLAN.md`, and present the closing report.

---

## Mandatory Closing Report Format
```text
### Slice <N> Report — <Title>
- **Done:** <concise bullets of implemented & tested artifacts>
- **Verification:** <exact verify command result + test count>
- **Remaining:** <next slice & open items>
- **Global Progress:** <completed slices>/<total slices> (<pct>%)
```
