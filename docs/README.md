# PhysioTwin — Specification Suite Index

Welcome to the **Single Source of Truth** for **PhysioTwin** (Physics-Informed Neural Network + Visual PatchCore + Agentic GraphRAG + 3D Digital Twin Predictive Maintenance Platform).

> **Zero Improvisation Rule:** Every code change, database migration, AI formula, API contract, and UI token MUST trace back to these documents. For architectural changes mid-project, invoke **`spec-evolve`** and record a new ADR before modifying code.

---

## Core Specification Documents (Full Enterprise Suite — 14 Documents)

| # | Document | Purpose |
| :--- | :--- | :--- |
| 0 | [GLOSSARY.md](./GLOSSARY.md) | Ubiquitous language, canonical English code/DB identifiers, forbidden synonyms, enums & Neo4j labels. |
| 1 | [01_PRD.md](./01_PRD.md) | Product vision, personas, global invariants (`INV-01`–`INV-09`), functional modules, worked math formulas & benchmark targets. |
| 2 | [02_TRD_TECHNICAL_SPEC.md](./02_TRD_TECHNICAL_SPEC.md) | Architecture diagram, auth/security, full REST/Internal/MQTT/WS contracts, ACID transactions, BullMQ queues & env matrix. |
| 3 | [03_APPFLOW.md](./03_APPFLOW.md) | Route map (`SCR-01`–`SCR-13`), Mermaid FSMs (`MachineStatus`, `TicketStatus`, `KnowledgeDocumentStatus`) & sequence diagrams. |
| 4 | [04_DATABASE_SCHEMA.md](./04_DATABASE_SCHEMA.md) | Mermaid ERD, complete PostgreSQL 16 / TimescaleDB DDL, indexes, dedup constraints, seed guard & Neo4j Cypher schema. |
| 5 | [05_UI_UX_DESIGN.md](./05_UI_UX_DESIGN.md) | Dual-theme (`Dark` default + `Light` toggle) design tokens, typography, SCADA colors, 3D Digital Twin & component specs. |
| 6 | [06_CODING_RULES.md](./06_CODING_RULES.md) | Strict TypeScript & Python rules, repo folder layout, layer boundaries, anti-patterns & Git conventions. |
| 7 | [07_IMPLEMENTATION_PLAN.md](./07_IMPLEMENTATION_PLAN.md) | Sequential vertical slices (`Slice 0` through `Slice 8`) with granular checkboxes. |
| 8 | [08_TESTING_STRATEGY.md](./08_TESTING_STRATEGY.md) | Full testing pyramid (Vitest/Jest, pytest, Supertest/Testcontainers, Playwright), coverage zones & CLI commands. |
| 9 | [09_RBAC_PERMISSIONS.md](./09_RBAC_PERMISSIONS.md) | Role hierarchy (`FIELD_TECHNICIAN`, `MAINTENANCE_ENGINEER`, `SYSTEM_ADMIN`), CRUD matrix & anti-IDOR rules. |
| 10 | [ERROR_CATALOG.md](./ERROR_CATALOG.md) | Standard JSON error envelope & categorized error registry. |
| 11 | [PROD_CONFIG.md](./PROD_CONFIG.md) | Pre-production security, backup, licensing (`MVTec AD` INV-09) & deployment audit matrix. |
| 12 | [adr/0001-stack-and-architecture.md](./adr/0001-stack-and-architecture.md) | Architecture Decision Record locking NestJS, FastAPI, TimescaleDB, Neo4j, MinIO & Hybrid LLM. |
| 13 | [`.spec-state.json`](./.spec-state.json) | SpecForge gate tracker (unlocks coding when `"status": "READY_TO_CODE"`). |

## Source Reference Document
- Original SRS (Turkish): [physiotwin-yazılım-gereksinim-belirtimi-srs.md](../physiotwin-yaz%C4%B1l%C4%B1m-gereksinim-belirtimi-srs.md)
