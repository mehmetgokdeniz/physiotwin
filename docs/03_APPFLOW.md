# PhysioTwin — Application Flows, Routing & State Machines

**Version:** 1.0.0  
**Related Specs:** [01_PRD.md](./01_PRD.md) | [02_TRD_TECHNICAL_SPEC.md](./02_TRD_TECHNICAL_SPEC.md) | [09_RBAC_PERMISSIONS.md](./09_RBAC_PERMISSIONS.md)

---

## 1. Complete Route / Screen Map (`apps/web`)

| Route Path | Screen ID | Access Level | Purpose | Primary Entry / Exit |
| :--- | :--- | :--- | :--- | :--- |
| `/login` | `SCR-01` | Public | Email/password login form, error banner, redirect to role landing page. | Redirects to `/` on success. |
| `/` | `SCR-02` | Any Auth | **Fleet Command Center:** Production line filters, KPI summary strip (healthy/warning/critical/drift counts, lowest RUL), live machine grid, unacknowledged alert ticker. | Click machine → `/machines/:id/twin`. |
| `/machines/:id/twin` | `SCR-03` | Any Auth | **3D Digital Twin Studio:** Interactive 60 FPS `.glb` canvas with live thermal/vibration component coloring, clickable component drill-down drawer (live ECharts, TFT attention bars, SHAP waterfall, active ticket link). | Tabs to Analytics / Visual Inspections / Tickets. |
| `/machines/:id/analytics` | `SCR-04` | Any Auth *(cost tab Engineer/Admin only)* | **Deep Diagnostics & Cost Matrix:** Historical telemetry explorer, PINN RUL trajectory vs. physics residual chart, RSF survival curve, LightGBM 30-day optimal maintenance cost curve (`USD`/`TRY`/`EUR` toggle). | Back to Twin or create manual ticket. |
| `/machines/:id/visual` | `SCR-05` | Any Auth | **PatchCore Visual Inspection Lab:** Drag-and-drop RGB/thermal frame upload, live anomaly score gauge, side-by-side original vs. segmentation heatmap overlay, inspection history gallery. | Click anomaly → link/create ticket. |
| `/alerts` | `SCR-06` | Any Auth | **Live Alert Feed:** Filterable by severity (`CRITICAL`, `WARNING`, `INFO`), machine, acknowledged status; bulk acknowledge; jump to generated ticket. | Click alert → `/machines/:id/twin` or `/tickets/:id`. |
| `/tickets` | `SCR-07` | Any Auth *(scoped for Tech)* | **Maintenance Tickets Board/List:** Status filter tabs (`OPEN`, `IN_PROGRESS`, `IN_REVIEW`, `CLOSED`, `CANCELLED`), SLA age badge, severity pill. | Click ticket → `/tickets/:id`. |
| `/tickets/:id` | `SCR-08` | Any Auth *(ownership checked)* | **Ticket Detail & AI Repair Checklist:** GraphRAG cited `checklist_markdown`, tools/safety warnings panel, source PDF page link, claim/feedback/review/close action bar enforcing INV-06. | Submit review / Approve / Reject. |
| `/knowledge` | `SCR-09` | Any Auth read / `ADMIN` write | **GraphRAG Manual Library:** Upload OEM PDFs, monitor Neo4j ingestion status (`UPLOADED` → `INDEXING` → `READY`/`FAILED`), download signed PDF, trigger re-index. | Admin-only upload modal. |
| `/admin/machines` | `SCR-10` | `SYSTEM_ADMIN` | **Asset Onboarding Console:** CRUD production lines & machines, upload `.glb` model, map `mesh_node_name` components, edit `physical_params`, configure MQTT topic & cost parameters. | Navigates to `/machines/:id/twin`. |
| `/admin/thresholds` | `SCR-11` | `SYSTEM_ADMIN` | **Threshold Profiles & Model Registry:** Edit per-`MachineModelType` warning/critical bounds; view `model_version` metrics (RMSE, PHM Score, F1, AUROC, FPR); trigger retraining & promote active model. | Inline confirmation modal. |
| `/admin/users` | `SCR-12` | `SYSTEM_ADMIN` | **Users & Audit Trail:** Create/disable accounts, assign roles, search immutable `audit_log`. | Filter by actor/entity/date. |
| `/settings` | `SCR-13` | Any Auth | **User Preferences:** Theme switcher (**Dark / Light**), display currency (`USD` / `TRY` / `EUR`), profile info, sign out. | Persisted locally + cookie logout. |

---

## 2. Finite State Machines (FSMs)

### 2.1 `MachineStatus` Lifecycle
```mermaid
stateDiagram-v2
    [*] --> OFFLINE
    OFFLINE --> HEALTHY : First valid MQTT telemetry inside thresholds
    OFFLINE --> WARNING : First valid telemetry in warning band
    OFFLINE --> CRITICAL : First valid telemetry in critical band

    HEALTHY --> WARNING : RUL/temp/vib/visual enters warning band
    HEALTHY --> SENSOR_DRIFT : Single-channel ADWIN/KS drift (correlated channels stable)
    HEALTHY --> CRITICAL : Severe breach across >=2 signals or visual >= 0.75

    SENSOR_DRIFT --> HEALTHY : Drift cleared / sensor recalibrated
    SENSOR_DRIFT --> CRITICAL : Correlated degradation confirmed (>=2 coupled channels)

    WARNING --> HEALTHY : Metrics recover below warning band
    WARNING --> SENSOR_DRIFT : Single-channel drift dominates without correlation
    WARNING --> CRITICAL : Breach reaches critical threshold

    CRITICAL --> MAINTENANCE : Technician/Engineer marks offline for service
    WARNING --> MAINTENANCE : Scheduled maintenance started
    HEALTHY --> MAINTENANCE : Planned preventive shutdown

    MAINTENANCE --> HEALTHY : Service completed & post-test telemetry normal
    HEALTHY --> OFFLINE : Heartbeat timeout > 10s
    WARNING --> OFFLINE : Heartbeat timeout > 10s
    CRITICAL --> OFFLINE : Heartbeat timeout > 10s
    SENSOR_DRIFT --> OFFLINE : Heartbeat timeout > 10s
```
**Forbidden Transitions:**
- `SENSOR_DRIFT -> CRITICAL` solely from the **single drifted channel** (violates **INV-05**).
- `OFFLINE -> MAINTENANCE` without explicit engineer/admin action.

### 2.2 `TicketStatus` Lifecycle (Enforcing INV-06 Two-Step Closure)
```mermaid
stateDiagram-v2
    [*] --> OPEN : Auto-created by Agentic AI OR manual by Engineer/Admin
    OPEN --> IN_PROGRESS : Technician/Engineer claims ticket
    OPEN --> CANCELLED : Engineer/Admin cancels (reason required)

    IN_PROGRESS --> IN_REVIEW : Assigned Tech submits feedback + notes
    IN_PROGRESS --> OPEN : Unassigned / released by Engineer
    IN_PROGRESS --> CANCELLED : Engineer/Admin cancels (reason required)

    IN_REVIEW --> CLOSED : Engineer/Admin approves closure
    IN_REVIEW --> IN_PROGRESS : Engineer/Admin rejects review (reason required)

    CLOSED --> [*]
    CANCELLED --> [*]
```
**Forbidden Transitions:**
- `OPEN -> CLOSED` (forbidden for all roles — must execute work and collect feedback).
- `IN_PROGRESS -> CLOSED` (forbidden for `FIELD_TECHNICIAN` — violates **INV-06**).
- `IN_REVIEW -> CLOSED` by `FIELD_TECHNICIAN` (`403 RBAC_FORBIDDEN`).
- Any mutation out of `CLOSED` or `CANCELLED` (`409 TICKET_TERMINAL_STATE`).

### 2.3 `KnowledgeDocumentStatus` Lifecycle
```mermaid
stateDiagram-v2
    [*] --> UPLOADED : PDF validated & saved to MinIO
    UPLOADED --> INDEXING : BullMQ worker starts GraphRAG extraction
    INDEXING --> READY : Neo4j graph committed & node_count recorded
    INDEXING --> FAILED : Parse / LLM / Neo4j error logged
    FAILED --> INDEXING : SYSTEM_ADMIN triggers manual re-index
    READY --> INDEXING : SYSTEM_ADMIN triggers manual re-index
```

---

## 3. Critical End-to-End Sequence Diagrams

### 3.1 Live Telemetry → PINN/TFT/Drift Inference → 3D Twin Update (≤ 500 ms SLA)
```mermaid
sequenceDiagram
    participant ESP as ESP32 / Simulator
    participant MQ as Mosquitto TLS
    participant API as apps/api (NestJS)
    participant AI as services/ai-engine (FastAPI)
    participant DB as TimescaleDB
    participant WS as Socket.IO (/realtime)
    participant UI as React + Three.js

    ESP->>MQ: PUBLISH physiotwin/{id}/telemetry (10 Hz)
    MQ->>API: Forward QoS-1 JSON frame
    API->>API: Validate bounds & interpolate <=3 gaps
    opt Vibration window present
        API->>AI: POST /internal/v1/signal/fft
        AI-->>API: fft_peak_hz, vib_rms_g, bearing_fault_class
    end
    API->>DB: INSERT INTO sensor_readings (UTC)
    API->>WS: emit telemetry:update (room: machine:{id})
    WS->>UI: Update live ECharts sparklines

    par Periodic / Event-Driven Inference Window
        API->>AI: POST /internal/v1/predict/hybrid
        AI-->>API: predicted_rul, physics_residual, drift_flag, tft_attention, shap, component_risk
        API->>DB: INSERT INTO predictions (append-only)
        alt drift_flag == SUSPECTED_SENSOR_DRIFT
            API->>DB: Update status=SENSOR_DRIFT & create WARNING alert
        else threshold breach CRITICAL
            API->>DB: $transaction (status=CRITICAL + alert + dedup ticket)
            API-->>AI: Enqueue BullMQ agent-ticket-generation (async <=8s)
        end
        API->>WS: emit prediction:update + machine:status
        WS->>UI: Lerp 3D mesh heatmap color (60 FPS)
    end
```

### 3.2 Async Agentic AI & GraphRAG Ticket Generation (≤ 8 s SLA)
```mermaid
sequenceDiagram
    participant Q as BullMQ Worker
    participant AI as FastAPI LangGraph
    participant NEO as Neo4j GraphRAG
    participant LLM as Gemini API (Fallback: Ollama)
    participant API as apps/api
    participant DB as TimescaleDB
    participant UI as Technician / Engineer UI

    Q->>AI: POST /internal/v1/agents/generate-ticket
    Note over AI: Node 1 — Diagnosis Agent
    AI->>LLM: Fuse PINN + TFT + PatchCore + FFT outputs
    LLM-->>AI: Ranked root-cause hypothesis
    Note over AI: Node 2 — Guide Retrieval Agent
    AI->>NEO: Cypher query (:MachineModel)-[:HAS_COMPONENT]->...->(:ProcedureStep)
    NEO-->>AI: Cited steps (doc_id, page_number, section_ref)
    alt Zero Neo4j matches
        AI-->>Q: Return checklist with "INSUFFICIENT_MANUAL_CONTEXT" (INV-08)
    else Context found
        Note over AI: Node 3 — Planning Agent
        AI->>LLM: Build tools, safety warnings & markdown checklist with citations
        LLM-->>AI: Structured JSON + checklist_markdown
        AI-->>Q: Complete report payload
    end
    Q->>API: Persist checklist_markdown & citations_json
    API->>DB: UPDATE maintenance_tickets + INSERT audit_log
    API-->>UI: WebSocket ticket:updated (checklist ready!)
```

### 3.3 Mandatory PatchCore Visual Inspection Flow
```mermaid
sequenceDiagram
    participant U as User / RTSP Cron
    participant API as apps/api
    participant MO as MinIO Private Buckets
    participant AI as FastAPI PatchCore
    participant DB as TimescaleDB

    U->>API: POST /machines/:id/visual-inspections (JPEG/PNG <=10MB)
    API->>API: Verify magic-byte MIME & size
    API->>MO: PUT source image -> physiotwin-heatmaps
    API->>AI: POST /internal/v1/visual/patchcore
    AI->>AI: Run active PATCHCORE_VISUAL model
    AI->>MO: PUT segmentation heatmap PNG mask
    AI-->>API: { visual_anomaly_score, is_anomaly, heatmap_mask_key }
    API->>DB: INSERT INTO visual_inspections
    opt is_anomaly == true
        API->>DB: Create WARNING/CRITICAL alert (threshold profile)
    end
    API-->>U: 201 VisualInspectionDto + 5-min presigned heatmap URL
```

### 3.4 Auth Token Refresh & Replay-Reuse Defense
```mermaid
sequenceDiagram
    participant UI as React Client
    participant API as apps/api
    participant DB as TimescaleDB

    UI->>API: POST /auth/refresh (HttpOnly pt_refresh cookie)
    API->>DB: BEGIN TX -> Lookup SHA-256(token)
    alt Already revoked (replay attack!)
        API->>DB: UPDATE refresh_tokens SET revoked_at=NOW() WHERE family_id=$1
        API->>DB: COMMIT
        API-->>UI: 401 AUTH_REFRESH_REUSED + clear cookie
    else Valid active token
        API->>DB: Revoke old token & INSERT new token (same family_id)
        API->>DB: COMMIT
        API-->>UI: 200 { accessToken } + rotated Set-Cookie
    end
```
