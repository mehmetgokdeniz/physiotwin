# PhysioTwin — Technical Requirements Document (TRD)

**Version:** 1.0.0  
**Architecture Ref:** [ADR-0001](./adr/0001-stack-and-architecture.md)  
**Error Registry:** [ERROR_CATALOG.md](./ERROR_CATALOG.md)  
**Permissions Matrix:** [09_RBAC_PERMISSIONS.md](./09_RBAC_PERMISSIONS.md)

---

## 1. System Architecture & Stack Matrix

```mermaid
flowchart LR
    ESP["ESP32 Hardware\n(MPU6050/DS18B20/INA219)"] -->|"MQTT TLS 1.3 (8883)"| MQ["Eclipse Mosquitto 2"]
    SIM["Python Replay Simulator\n(NASA C-MAPSS / CWRU)"] -->|"MQTT TLS 1.3 (8883)"| MQ
    CAM["RGB / Thermal Camera\n(RTSP / Upload)"] -->|"HTTPS / RTSP"| API

    MQ -->|"Subscribe physiotwin/+/telemetry"| API["apps/api\nNestJS 10 + Prisma + BullMQ"]
    API <-->|"SQL / Hypertables"| TS["TimescaleDB\n(PostgreSQL 16)"]
    API <-->|"Jobs / Cache / WS Adapter"| RD["Redis 7"]
    API <-->|"Presigned URLs / Objects"| MO["MinIO\n(Private S3 Buckets)"]
    API <-->|"Internal HTTP + X-Internal-Service-Key"| AI["services/ai-engine\nPython 3.11 + FastAPI"]

    AI <-->|"GraphRAG Cypher"| NEO["Neo4j 5 Community"]
    AI <-->|"Hybrid LLM Adapter"| LLM["Gemini API\n(Fallback: Ollama)"]
    AI <-->|"Artifacts / Heatmaps"| MO

    API <-->|"REST /api/v1 + Socket.IO WS"| WEB["apps/web\nReact 18 + Three.js (R3F)"]
```

| Layer | Technology | Version | Responsibility |
| :--- | :--- | :--- | :--- |
| Frontend Web | React + Vite + TypeScript (strict) + Tailwind CSS + React Three Fiber (Three.js) + Apache ECharts + TanStack Query + Zustand | React 18+, Vite 5+, TS 5.4+ | 60 FPS 3D Digital Twin, live charts, ticket workflow UI, admin console. |
| Core Backend | Node.js + NestJS + Prisma ORM + BullMQ + Socket.IO + `mqtt.js` + Zod + Argon2 | Node 20 LTS, NestJS 10+, Prisma 5+ | Auth/RBAC, MQTT ingestion, validation, ACID persistence, WebSocket fan-out, job queues, presigned URLs. |
| AI / ML / Agentic | Python + FastAPI + Pydantic v2 + PyTorch (`PINN`/`TFT`) + `anomalib` (`PatchCore`) + `river` (`ADWIN`) + `scipy` (`KS`/`FFT`) + `scikit-survival` + `LightGBM` + `SHAP` + `LangGraph` + `neo4j` | Python 3.11+, FastAPI 0.115+, PyTorch 2.3+ | Deep learning inference, visual inspection, online drift, survival/cost optimization, PDF GraphRAG ingestion, multi-agent repair checklists. |
| Time-Series & Relational DB | TimescaleDB (PostgreSQL 16) | TSDB 2.15+ / PG 16 | Hypertable telemetry, relational entities, immutable audit logs. |
| Knowledge Graph DB | Neo4j Community | 5.20+ | OEM manual chunk & entity graph (`:MachineModel` → `:ProcedureStep`). |
| Message Broker | Eclipse Mosquitto | 2.0+ | TLS 1.3 MQTT broker with per-device topic ACLs. |
| Queue / Cache | Redis | 7.2+ | BullMQ async jobs, Socket.IO Redis adapter, rate limiting. |
| Object Storage | MinIO (S3-compatible) | Latest stable | Private buckets for `.glb`, PDFs, PatchCore heatmaps, ML artifacts. |
| Edge Hardware | ESP32 DevKit V1 + PlatformIO C++ | Arduino/ESP-IDF | Real-time 10 Hz scalar telemetry & 1 kHz vibration burst sampling. |

---

## 2. Authentication, Session & Security Architecture

1. **Password Hashing:** `argon2id` (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 4`).
2. **Token Lifecycle:**
   - **Access Token (JWT HS256/RS256):** TTL `15 minutes`, sent via `Authorization: Bearer <token>`. Payload: `{ sub: userId, role: UserRole, jti, iat, exp }`.
   - **Refresh Token:** Cryptographically random 64-byte opaque token, SHA-256 hashed in DB (`refresh_tokens`), delivered via `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth` cookie. TTL `7 days`.
   - **Token Rotation & Reuse Detection:** Every `/auth/refresh` revokes the used token and issues a new token in the same `family_id`. Replaying a revoked token revokes the entire `family_id` and returns `401 AUTH_REFRESH_REUSED`.
3. **CORS & CSRF:** Strict allowlist via `CORS_ALLOWED_ORIGINS` (never `*` with credentials). Cookie endpoints enforce `SameSite=Strict` + custom header `X-Requested-With: PhysioTwin` or Origin validation.
4. **Rate-Limiting Tiers (Redis-backed):**
   - Auth endpoints (`/auth/login`, `/auth/refresh`): `5 req / 60 s` per IP+email (`AUTH_RATE_LIMITED`).
   - Standard REST API: `120 req / 60 s` per user/IP.
   - Heavy upload / inference endpoints (`/visual-inspections`, `/documents`, `/retrain`): `15 req / 60 s` per user.
5. **Internal Service Security:** `services/ai-engine` validates `X-Internal-Service-Key` using constant-time comparison (`hmac.compare_digest`). No public ingress.
6. **MQTT Security:** TLS 1.3 on port `8883`, anonymous disabled, per-device credentials + Mosquitto ACL file restricting each device to `write physiotwin/{machine_id}/telemetry` and `physiotwin/{machine_id}/heartbeat`.

---

## 3. Complete API & Messaging Contracts

### 3.1 Auth & Users (`apps/api` — prefix `/api/v1`)
| Method & Path | Role | Request Body / Params | Success Response | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET /health` | Public | — | `200 { status: "ok", db, redis, mqtt, aiEngine }` | — |
| `POST /auth/login` | Public | `{ email, password }` | `200 { accessToken, user }` + `Set-Cookie: pt_refresh` | `AUTH_INVALID_CREDENTIALS`, `AUTH_ACCOUNT_DISABLED`, `AUTH_RATE_LIMITED` |
| `POST /auth/refresh` | Public (Cookie) | Cookie `pt_refresh` | `200 { accessToken }` + rotated cookie | `AUTH_TOKEN_INVALID`, `AUTH_REFRESH_REUSED` |
| `POST /auth/logout` | Any Auth | Cookie `pt_refresh` | `204 No Content` (revokes family & clears cookie) | `AUTH_TOKEN_INVALID` |
| `GET /auth/me` | Any Auth | — | `200 UserProfileDto` | `AUTH_TOKEN_EXPIRED` |
| `GET /users` | `ENGINEER` / `ADMIN` | `?role=&page=1&limit=20` | `200 Paginated<UserSummaryDto>` | `RBAC_FORBIDDEN` |
| `POST /users` | `SYSTEM_ADMIN` | `{ email, fullName, password, role }` | `201 UserProfileDto` | `CONFLICT_DUPLICATE`, `VALIDATION_FAILED` |
| `PATCH /users/:id` | `SYSTEM_ADMIN` | `{ fullName?, role?, isActive? }` | `200 UserProfileDto` | `RESOURCE_NOT_FOUND`, `RBAC_FORBIDDEN` |

### 3.2 Production Lines, Machines & Components
| Method & Path | Role | Request Body / Params | Success Response | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET /production-lines` | Any Auth | `?page=1&limit=50` | `200 Paginated<ProductionLineDto>` | — |
| `POST /production-lines` | `SYSTEM_ADMIN` | `{ code, name, description? }` | `201 ProductionLineDto` | `CONFLICT_DUPLICATE` |
| `DELETE /production-lines/:id` | `SYSTEM_ADMIN` | — | `204 No Content` | `PRODUCTION_LINE_HAS_MACHINES` |
| `GET /machines` | Any Auth | `?lineId=&status=&modelType=&page=1&limit=20` | `200 Paginated<MachineDto>` (cost fields redacted for `FIELD_TECHNICIAN`) | — |
| `GET /machines/:id` | Any Auth | — | `200 MachineDetailDto` (includes components & latest prediction) | `MACHINE_NOT_FOUND` |
| `POST /machines` | `SYSTEM_ADMIN` | `{ code, name, productionLineId, modelType, mqttTopicKey, physicalParams, downtimeCostCents, sparePartCostCents, plannedLaborCostCents, leadTimeHours, ratedLifeUnits, components[] }` | `201 MachineDetailDto` | `MACHINE_PHYSICAL_PARAMS_INVALID`, `CONFLICT_DUPLICATE` |
| `PATCH /machines/:id` | `SYSTEM_ADMIN` | Partial update | `200 MachineDetailDto` | `MACHINE_PHYSICAL_PARAMS_INVALID` |
| `POST /machines/:id/model-3d` | `SYSTEM_ADMIN` | `multipart/form-data` (`file`: `.glb`/`.gltf`, ≤ 50 MB) | `200 { glbStorageKey, checksumSha256 }` | `UPLOAD_FILE_TOO_LARGE`, `UPLOAD_UNSUPPORTED_MIME` |
| `GET /machines/:id/model-3d-url` | Any Auth | — | `200 { url, expiresInSeconds: 300 }` | `MACHINE_GLB_MISSING` |

### 3.3 Telemetry, Predictions, Visual Inspections & Drift
| Method & Path | Role | Request Body / Params | Success Response | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET /machines/:id/telemetry` | Any Auth | `?from=ISO&to=ISO&bucket=1s|10s|1m&limit<=1000` | `200 SensorReadingDto[]` | `MACHINE_NOT_FOUND`, `VALIDATION_FAILED` |
| `GET /machines/:id/predictions` | Any Auth | `?from=ISO&to=ISO&limit<=200` | `200 PredictionDto[]` (redacts cost fields for `FIELD_TECHNICIAN`) | `MACHINE_NOT_FOUND` |
| `POST /machines/:id/predict` | `ENGINEER` / `ADMIN` | `{ triggerReason? }` | `201 PredictionDto` | `AI_ENGINE_UNAVAILABLE`, `AI_INSUFFICIENT_WINDOW` |
| `GET /machines/:id/cost-curve` | `ENGINEER` / `ADMIN` | `?displayCurrency=USD|TRY|EUR` | `200 CostOptimizationDto` | `AI_MODEL_NOT_ACTIVE` |
| `POST /machines/:id/visual-inspections` | Any Auth | `multipart/form-data` (`image`: JPEG/PNG ≤ 10 MB, `componentId?`) | `201 VisualInspectionDto` | `UPLOAD_UNSUPPORTED_MIME`, `VISUAL_MODEL_MISSING`, `VISUAL_INSPECTION_FAILED` |
| `GET /machines/:id/visual-inspections` | Any Auth | `?page=1&limit=20` | `200 Paginated<VisualInspectionDto>` (with 5 min presigned heatmap URL) | `MACHINE_NOT_FOUND` |

### 3.4 Alerts, Threshold Profiles & Maintenance Tickets
| Method & Path | Role | Request Body / Params | Success Response | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET /alerts` | Any Auth | `?machineId=&severity=&acknowledged=&page=1&limit=20` | `200 Paginated<AlertDto>` | — |
| `PATCH /alerts/:id/acknowledge` | Any Auth | `{ note? }` | `200 AlertDto` | `ALERT_ALREADY_ACKNOWLEDGED` |
| `GET /threshold-profiles` | Any Auth | `?modelType=` | `200 ThresholdProfileDto[]` | — |
| `PUT /threshold-profiles/:modelType` | `SYSTEM_ADMIN` | `{ warningRul, criticalRul, warningTempC, criticalTempC, warningVibRmsG, criticalVibRmsG, warningVisualScore, criticalVisualScore }` | `200 ThresholdProfileDto` | `VALIDATION_FAILED` |
| `GET /tickets` | Any Auth | `?status=&severity=&machineId=&assignedTo=&page=1&limit=20` | `200 Paginated<TicketDto>` (scoped for `FIELD_TECHNICIAN`) | — |
| `GET /tickets/:id` | Any Auth | — | `200 TicketDetailDto` | `TICKET_NOT_FOUND`, `RBAC_FORBIDDEN` |
| `POST /tickets` | `ENGINEER` / `ADMIN` | `{ machineId, componentId?, severity, title, runAgentChecklist: boolean }` | `201 TicketDetailDto` | `MACHINE_NOT_FOUND` |
| `PATCH /tickets/:id/claim` | Any Auth | — | `200 TicketDetailDto` (`OPEN -> IN_PROGRESS`) | `TICKET_INVALID_TRANSITION` |
| `PATCH /tickets/:id/submit-review` | Assigned `TECH` / `ENG` / `ADMIN` | `{ technicianFeedback, feedbackNotes }` | `200 TicketDetailDto` (`IN_PROGRESS -> IN_REVIEW`) | `TICKET_FEEDBACK_REQUIRED`, `RBAC_FORBIDDEN` |
| `PATCH /tickets/:id/close` | `ENGINEER` / `ADMIN` | `{ engineerNotes? }` | `200 TicketDetailDto` (`IN_REVIEW -> CLOSED`) | `TICKET_INVALID_TRANSITION` |
| `PATCH /tickets/:id/reject-review` | `ENGINEER` / `ADMIN` | `{ reason }` | `200 TicketDetailDto` (`IN_REVIEW -> IN_PROGRESS`) | `TICKET_REASON_REQUIRED` |
| `PATCH /tickets/:id/cancel` | `ENGINEER` / `ADMIN` | `{ reason }` | `200 TicketDetailDto` (`-> CANCELLED`) | `TICKET_REASON_REQUIRED`, `TICKET_TERMINAL_STATE` |
| `GET /tickets/export-feedback` | `ENGINEER` / `ADMIN` | `?format=jsonl|csv&from=&to=` | `200 Stream download` | `RBAC_FORBIDDEN` |

### 3.5 Knowledge Documents, AI Models & Audit Logs
| Method & Path | Role | Request Body / Params | Success Response | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET /documents` | Any Auth | `?machineModel=&status=&page=1&limit=20` | `200 Paginated<KnowledgeDocumentDto>` | — |
| `POST /documents` | `SYSTEM_ADMIN` | `multipart/form-data` (`file`: PDF ≤ 50 MB, `title`, `machineModel`) | `202 KnowledgeDocumentDto` (enqueues indexing job) | `UPLOAD_UNSUPPORTED_MIME`, `UPLOAD_FILE_TOO_LARGE` |
| `GET /documents/:id/download-url` | Any Auth | — | `200 { url, expiresInSeconds: 300 }` | `DOCUMENT_NOT_FOUND` |
| `POST /documents/:id/reindex` | `SYSTEM_ADMIN` | — | `202 KnowledgeDocumentDto` | `DOCUMENT_INDEXING_IN_PROGRESS` |
| `DELETE /documents/:id` | `SYSTEM_ADMIN` | — | `204 No Content` (removes MinIO object + Neo4j doc nodes) | `DOCUMENT_NOT_FOUND` |
| `GET /models` | `ENGINEER` / `ADMIN` | `?family=&machineId=` | `200 ModelVersionDto[]` | `RBAC_FORBIDDEN` |
| `POST /models/retrain` | `SYSTEM_ADMIN` | `{ modelFamily, machineId?, datasetSource }` | `202 { jobId }` | `RETRAINING_ALREADY_RUNNING` |
| `PATCH /models/:id/activate` | `SYSTEM_ADMIN` | — | `200 ModelVersionDto` | `RESOURCE_NOT_FOUND` |
| `GET /audit-logs` | `SYSTEM_ADMIN` | `?actorId=&action=&from=&to=&page=1&limit=50` | `200 Paginated<AuditLogDto>` | `RBAC_FORBIDDEN` |

### 3.6 Internal AI Engine API (`services/ai-engine`, Private Network Only)
All routes require `X-Internal-Service-Key`:
- `POST /internal/v1/signal/fft` — Computes `fft_peak_hz`, `fft_peak_amp`, `vib_rms_g`, and `bearing_fault_class` from 1 kHz vibration arrays.
- `POST /internal/v1/predict/hybrid` — Runs PINN RUL + TFT attention + ADWIN/KS drift + RSF/LightGBM/SHAP cost curve in one batched call (`<= 250 ms` p95).
- `POST /internal/v1/visual/patchcore` — Runs PatchCore on uploaded image bytes, uploads heatmap PNG to MinIO, returns score + mask key.
- `POST /internal/v1/graphrag/ingest` — Parses PDF from MinIO key, chunks & builds Neo4j graph nodes/relations.
- `POST /internal/v1/agents/generate-ticket` — Executes LangGraph 3-node workflow (Diagnosis → Guide GraphRAG → Planning) and returns structured JSON + `checklist_markdown` + citations (`<= 8 s` p95).
- `POST /internal/v1/models/train` — Triggers async model training/evaluation and registers resulting `model_version` metrics.

### 3.7 MQTT Telemetry Topic Contract
- **Topic:** `physiotwin/{machine_id}/telemetry` (QoS 1)
```json
{
  "time": "2026-12-19T12:45:00.100Z",
  "temp_c": 62.4,
  "ambient_temp_c": 24.8,
  "vib_x": 0.18,
  "vib_y": -0.22,
  "vib_z": 0.99,
  "current_a": 1.84,
  "gas_ppm": 12.0,
  "humidity_pct": 43.2,
  "vib_window_1khz": [0.12, -0.15, "...optional 256/512/1024 samples..."]
}
```
- **Heartbeat Topic:** `physiotwin/{machine_id}/heartbeat` (QoS 0, every 3 s) — `{ "time": "ISO-8601Z", "firmware_version": "1.0.0", "rssi_dbm": -62 }`.

### 3.8 WebSocket Events (Socket.IO Namespace `/realtime`)
JWT passed in handshake `auth: { token }`. Client emits `subscribe:machine` `{ machineId }` or `subscribe:fleet`.
Server emits:
- `telemetry:update` — Latest reading + FFT metrics (throttled ≤ 10 Hz per machine).
- `prediction:update` — New `prediction` snapshot + component risk map (`0.0–1.0`).
- `machine:status` — Status transitions (`HEALTHY` / `WARNING` / `CRITICAL` / `SENSOR_DRIFT` / `OFFLINE`).
- `alert:created` — New alert payload.
- `ticket:updated` — Ticket creation/status change (including when LangGraph finishes generating checklist).

---

## 4. Transactional & Concurrency Algorithms (ACID Boundaries)

1. **Ticket Deduplication & Alert Creation:** Executed inside `prisma.$transaction`:
   - Acquire advisory/row lock on `(machine_id, component_id, root_cause_key)` or partial unique index on active tickets (`status IN ('OPEN', 'IN_PROGRESS')`).
   - Insert `alert`, insert/append `maintenance_ticket`, insert `audit_log` atomically.
2. **Ticket State Transition + Audit Log:** Single `$transaction` updating `maintenance_ticket` using optimistic `WHERE id = $1 AND status = $expectedStatus` (prevents double-close race conditions) + appending `audit_log` entry.
3. **Model Promotion:** Single `$transaction` setting `is_active = false` on current active model for `(model_family, machine_id)` and `is_active = true` on target `model_version` + `audit_log`.
4. **Refresh Token Rotation:** Single `$transaction` marking old token `revoked_at = NOW()` (returning count; if 0 → treat as reuse attack and revoke entire `family_id`) and inserting new rotated token.

---

## 5. Background Jobs, Storage & External Integration Policy

- **BullMQ Queues (Redis 7):**
  - `pdf-ingestion`: Retries 3x with exponential backoff (10 s, 30 s, 90 s). Idempotency key: `docId:checksumSha256`.
  - `agent-ticket-generation`: Timeout 15 s (LLM primary 6 s → fallback Ollama 8 s), retries 2x. Idempotency key: `alertId`.
  - `model-retraining`: Concurrency 1 per `model_family` (lock enforced via Redis).
- **MinIO Private Buckets:**
  - `physiotwin-models-3d` (`.glb`/`.gltf`)
  - `physiotwin-manuals` (PDF)
  - `physiotwin-heatmaps` (PatchCore PNG masks)
  - `physiotwin-ml-artifacts` (PyTorch/LightGBM/PatchCore checkpoints)
  - All client reads use short-lived presigned GET URLs (`TTL = 300 s`).

---

## 6. Environment Variables Specification

Synced 1:1 with `.env.example` (generated in Phase 4):
- **Core:** `NODE_ENV`, `APP_PORT`, `WEB_URL`, `CORS_ALLOWED_ORIGINS`, `DEFAULT_DISPLAY_CURRENCY`, `FX_USD_TO_TRY`, `FX_USD_TO_EUR`
- **Database:** `DATABASE_URL`, `DIRECT_DATABASE_URL`
- **Redis:** `REDIS_URL`
- **Neo4j:** `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD`
- **MQTT:** `MQTT_BROKER_URL`, `MQTT_USERNAME`, `MQTT_PASSWORD`, `MQTT_TLS_CA_PATH`, `MQTT_REJECT_UNAUTHORIZED`
- **Auth:** `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL_DAYS`
- **Internal Service:** `AI_ENGINE_URL`, `INTERNAL_SERVICE_KEY`
- **MinIO:** `MINIO_ENDPOINT`, `MINIO_PORT`, `MINIO_USE_SSL`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`, `MINIO_BUCKET_MODELS_3D`, `MINIO_BUCKET_MANUALS`, `MINIO_BUCKET_HEATMAPS`, `MINIO_BUCKET_ARTIFACTS`
- **LLM Hybrid Adapter:** `LLM_PROVIDER` (`gemini` | `ollama`), `GEMINI_API_KEY`, `GEMINI_MODEL`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `LLM_TIMEOUT_MS`
- **Seed Guard:** `SEED_ALLOW_DEMO_DATA`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`
- **Frontend Build:** `VITE_API_BASE_URL`, `VITE_WS_URL`
