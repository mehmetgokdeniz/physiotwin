# PhysioTwin — Claude Code Constitution (`CLAUDE.md`)

Read and strictly obey [AGENTS.md](./AGENTS.md) and the full specification suite under [docs/README.md](./docs/README.md).

## Key Reminders
- **Check Gate First:** Respect `docs/.spec-state.json`. Do not write application code unless `"status": "READY_TO_CODE"`.
- **Single Source of Truth:** Follow exact identifiers from `docs/GLOSSARY.md`, invariants `INV-01`–`INV-09` from `docs/01_PRD.md`, error codes from `docs/ERROR_CATALOG.md`, and RBAC guards from `docs/09_RBAC_PERMISSIONS.md`.
- **Architecture:** `apps/web` (React 18 + Three.js R3F + ECharts + TanStack Query + Dual Theme) | `apps/api` (NestJS 10 + Prisma + BullMQ + Socket.IO + MQTT TLS) | `services/ai-engine` (FastAPI + PyTorch PINN/TFT + PatchCore + River/LightGBM/SHAP + LangGraph/Neo4j + Hybrid Gemini/Ollama) | `firmware/esp32` & `services/simulator`.
- **Execution:** Work strictly one sequential vertical slice at a time from `docs/07_IMPLEMENTATION_PLAN.md`.
- **Verification Gate:** Run `./infra/scripts/verify.sh` (or `.\infra\scripts\verify.ps1` on Windows) before marking any slice complete.
- **Closing Report:** End every slice with **Done / Verification / Remaining / Global Progress**.
