# ADR-0001: Polyglot Modular Stack & Hybrid Intelligence Architecture

- **Status:** Accepted
- **Date:** 2026-12-19
- **Deciders:** Product Owner / Principal Architect
- **Applies To:** PhysioTwin v1.0

---

## 1. Context & Constraints

PhysioTwin combines three distinct engineering workloads in a single-tenant industrial plant platform:
1. **Real-Time IoT & Business Orchestration:** TLS MQTT ingestion (≥ 10 Hz per machine, 1 kHz vibration FFT windows), RBAC-protected REST API, two-step ticket workflow, WebSocket push (≤ 500 ms end-to-end SLA), and integer-cent financial invariants.
2. **Physics-Informed Deep Learning, Online ML & Agentic AI:** PyTorch (`PINN` + `TFT`), `anomalib` (`PatchCore`, mandatory in v1), `river` (`ADWIN`), `scipy` (`KS-Test` / `FFT`), `scikit-survival`, `LightGBM`, `SHAP`, `LangGraph`, and `Neo4j` GraphRAG.
3. **60 FPS 3D Digital Twin Web Client:** React + Three.js rendering `.glb` assets with live component thermal/vibration shading and interactive diagnostic charts.

Hard constraints:
- Must support real **ESP32 + sensor hardware** over TLS MQTT plus a deterministic Python replay simulator.
- Must work both with cloud LLM keys (**Gemini API**) and in privacy-sensitive plant networks (**Ollama** local fallback).
- Single-tenant plant deployment; must run locally via Docker Compose and scale cleanly to Kubernetes.
- Zero cloud lock-in for binary artifacts (`.glb`, PDF manuals, PatchCore heatmaps, ML weights).

---

## 2. Considered Options & Trade-Offs

### 2.1 Core Backend Service
| Option | Pros | Cons | Decision |
| :--- | :--- | :--- | :--- |
| **A. Node.js 20 + NestJS 10 (TypeScript Strict)** | Shares TypeScript types/DTO conventions with React frontend; low memory footprint alongside PyTorch/Neo4j/TimescaleDB; native async Socket.IO & MQTT handling; clean modular DI architecture. | Heavy CPU ML cannot run in Node (handled by FastAPI anyway). | **✅ Selected** |
| **B. Java Spring Boot 3.x** | Strong enterprise ecosystem and mature Spring Security. | Higher JVM RAM overhead (~512 MB–1 GB idle) competing with GPU/CPU memory for ML models; dual typed language stack alongside TS frontend. | Rejected |
| **C. Single Python FastAPI Backend** | Single backend language. | Conflates high-throughput WS/Auth/RBAC/CRUD orchestration with GIL-bound PyTorch GPU inference; weaker ecosystem for typed frontend contract sharing. | Rejected |

### 2.2 LLM Provider for LangGraph + GraphRAG
| Option | Pros | Cons | Decision |
| :--- | :--- | :--- | :--- |
| **A. Hybrid Adapter (Gemini API default + Ollama fallback)** | Best reasoning quality & low latency (≤ 8 s SLA) via Gemini API, while maintaining seamless offline/privacy fallback via Ollama (`Llama 3.1` / `Qwen 2.5`). | Slight adapter abstraction overhead. | **✅ Selected** |
| **B. Ollama Only** | Zero API cost, air-gapped. | Slower JSON tool-calling on modest GPUs; may breach ≤ 8 s SLA without high-VRAM hardware. | Rejected as sole provider |
| **C. OpenAI Only** | Strong tool calling. | No free/local plant fallback; external vendor dependency. | Rejected |

### 2.3 Binary Object Storage
| Option | Pros | Cons | Decision |
| :--- | :--- | :--- | :--- |
| **A. MinIO (Self-Hosted S3-Compatible)** | Production-identical private buckets + short-lived presigned URLs; runs inside Docker Compose; zero cloud lock-in; trivially swappable to AWS S3 / R2 in prod. | Adds one lightweight container (~150 MB RAM). | **✅ Selected** |
| **B. Local Disk Volume** | Zero extra container. | Fails on multi-replica Kubernetes; lacks presigned URL TTL security. | Rejected |
| **C. Cloud S3 / Supabase Storage** | Managed durability. | Breaks on-prem/offline plant deployments. | Rejected |

### 2.4 Authentication Strategy
| Option | Pros | Cons | Decision |
| :--- | :--- | :--- | :--- |
| **A. Local JWT (15 min Access + HttpOnly Refresh Cookie) + Argon2id + RBAC** | Self-contained, works offline on-prem, zero IdP deployment overhead, strong CSRF/XSS mitigation. | Does not provide external SAML/OIDC out of the box (deferred to v2 if needed). | **✅ Selected** |
| **B. Keycloak / OIDC SSO** | Enterprise federation. | Heavy extra JVM service + realm configuration overhead for single-tenant v1. | Rejected for v1 |

---

## 3. Final Architecture Decision

We adopt a **3-Service Polyglot Modular Architecture** orchestrated by Docker Compose:

1. **`apps/web`** — React 18 + TypeScript + Vite + Tailwind CSS + React Three Fiber (Three.js) + Apache ECharts + TanStack Query + Zustand + Socket.IO Client.
2. **`apps/api`** — NestJS 10 (TypeScript strict) + Prisma ORM (TimescaleDB/PostgreSQL 16) + BullMQ (Redis 7) + Socket.IO Gateway + MQTT TLS Client (`mqtt.js`) + MinIO SDK + Zod validation.
3. **`services/ai-engine`** — Python 3.11 + FastAPI + Pydantic v2 + PyTorch (PINN/TFT) + `anomalib` (PatchCore) + `river` (ADWIN) + `scipy` (KS-Test/FFT) + `scikit-survival` (RSF) + `LightGBM` + `SHAP` + `LangGraph` + `neo4j` + Hybrid Gemini/Ollama LLM Adapter.
4. **Edge Layer (`firmware/esp32` & `services/simulator`)** — ESP32 DevKit V1 C++/PlatformIO firmware & Python MQTT replay simulator streaming NASA C-MAPSS / CWRU data.
5. **Infrastructure:** TimescaleDB (PostgreSQL 16), Neo4j 5 Community, Redis 7, Eclipse Mosquitto 2 (TLS 1.3), MinIO.

---

## 4. Consequences & Enforced Invariants

- **Strict Network Boundary:** `services/ai-engine`, `timescaledb`, `neo4j`, `redis`, and `minio` are **never exposed directly** to the public internet. Only `apps/web` (via reverse proxy) and `apps/api` (plus MQTT TLS port `8883` for edge nodes) accept external connections.
- **Internal Auth:** `apps/api` calls `services/ai-engine` over private network with a constant-time-verified `X-Internal-Service-Key` header (`>= 32` byte CSPRNG secret).
- **Schema Ownership:** `apps/api` owns 100% of relational SQL/TimescaleDB DDL migrations via Prisma. `services/ai-engine` accesses inference reads/writes solely through documented REST contracts (or read-only DB role strictly for batch training jobs).
- **Offline Tolerance:** If Gemini API is unreachable or `LLM_PROVIDER=ollama`, the Hybrid Adapter routes LangGraph calls transparently to `OLLAMA_BASE_URL`.
- **Single-Source Vocabulary:** Every service enforces exact canonical names from `docs/GLOSSARY.md`.
