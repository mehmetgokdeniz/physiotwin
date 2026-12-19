<div align="center">

<img src="./docs/assets/hero-banner.jpg" alt="PhysioTwin — 3D Digital Twin & Predictive Maintenance Platform" width="100%" />

# PhysioTwin

**Physics-Informed 3D Digital Twin & Predictive Maintenance Platform**  
*Fizik-Tabanlı 3D Dijital İkiz ve Kestirimci Bakım Platformu*

**[English](./README.md)** · **[Türkçe](./README.tr.md)**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7%20strict-3178C6?logo=typescript&logoColor=white)](./tsconfig.base.json)
[![Python](https://img.shields.io/badge/Python-3.12%20mypy%20strict-3776AB?logo=python&logoColor=white)](./services/ai-engine/pyproject.toml)
[![React](https://img.shields.io/badge/React-18%20%2B%20R3F%203D-61DAFB?logo=react&logoColor=0B0F17)](./apps/web/package.json)
[![NestJS](https://img.shields.io/badge/NestJS-10%20API-E0234E?logo=nestjs&logoColor=white)](./apps/api/package.json)
[![FastAPI](https://img.shields.io/badge/FastAPI-AI%20Engine-009688?logo=fastapi&logoColor=white)](./services/ai-engine/src/main.py)
[![TimescaleDB](https://img.shields.io/badge/TimescaleDB-PG16-FDB515?logo=postgresql&logoColor=0B0F17)](./docs/04_DATABASE_SCHEMA.md)
[![Neo4j](https://img.shields.io/badge/Neo4j-5%20GraphRAG-4581C3?logo=neo4j&logoColor=white)](./infra/neo4j/init.cypher)
[![Tests](https://img.shields.io/badge/Unit%20Tests-68%2F68%20passing-10B981)](./docs/qa/TEST_FORGE_REPORT.md)
[![SAST](https://img.shields.io/badge/Static%20SAST-100%2F100-10B981)](./docs/qa/TEST_FORGE_REPORT.md)
[![i18n](https://img.shields.io/badge/UI-TR%20%7C%20EN-3B82F6)](./apps/web/src/i18n/messages.ts)

</div>

---

## Overview / Proje Özeti

**PhysioTwin** is an end-to-end, enterprise-grade **Industrial Predictive Maintenance & 3D Digital Twin** platform combining:

- **Real-time IoT Telemetry & Signal Processing:** `ESP32` / `NASA C-MAPSS` MQTT stream → `Mosquitto` → `NestJS` → `FastAPI` FFT spectral peak & BPFO/BPFI bearing-fault detection → `TimescaleDB` hypertable → live `Socket.IO` push.
- **Physics-Informed AI & Sensor Drift Suppression:** Thermal ODE residual checking (`PINN`), `RUL` estimation with confidence intervals, `TFT` multi-sensor attention weights, `SHAP` risk attribution, and single-channel drift suppression (`INV-05`) so faulty sensors render **violet** rather than triggering false red mechanical alarms.
- **Interactive X-Ray 3D Digital Twin (`React Three Fiber`):** Procedural multi-part electric motor (`stator` with 12 cooling fins & copper windings, `drive_end_bearing` with 10 chrome spheres, spinning `rotor_shaft` with cooling fan), **auto-zoom to highest-risk component**, **X-Ray translucent shell**, and **Exploded View**.
- **PatchCore Visual Surface Inspection:** Magic-byte-validated RGB/thermal uploads, anomaly heatmaps stored privately in `MinIO` with 300s presigned read URLs (`INV-09`).
- **Survival Cost Optimization (`INV-01`):** Strictly integer USD cents (`BIGINT`) calculation comparing unplanned downtime risk vs. planned maintenance cost, rendered in **USD / TRY / EUR**.
- **Grounded GraphRAG & Two-Step Ticket Governance (`INV-06`, `INV-08`):** `Neo4j` knowledge graph prevents LLM hallucinations (`INSUFFICIENT_MANUAL_CONTEXT` when unindexed); technicians submit findings to `IN_REVIEW` and only `MAINTENANCE_ENGINEER` / `SYSTEM_ADMIN` can finalize `CLOSED`.
- **Dual-Theme & Bilingual UI:** Dark (default) / Light theme toggle, **`TR | EN`** language switcher across every screen, WCAG AA badges, and strict RBAC + immutable audit trail.

> **Türkçe Özet:** PhysioTwin; endüstriyel motor ve rulmanların kalan ömrünü (**RUL**), arıza nedenini (**SHAP/TFT/FFT**), görsel yüzey kusurlarını (**PatchCore**) ve optimum bakım maliyetini (**USD/TRY/EUR**) tahmin eden, arızalı parçaya **X-Ray zoom** yapabilen etkileşimli **3D Dijital İkiz** tabanlı bir kestirimci bakım platformudur.

---

## Visual Showcase

### 3D Digital Twin — X-Ray Internal Focus & Exploded Motor *(illustrative concept render)*
<img src="./docs/assets/digital-twin-xray.jpg" alt="PhysioTwin 3D Electric Motor X-Ray Focus Concept" width="100%" />

> Inside the live app (`/machines/:id/twin`), clicking **`Arızalı Parçaya Zoom` / `Focus Faulty Part`** automatically targets the highest-risk component from `componentRiskJson`, turns the ribbed stator shell translucent (**X-Ray**), and smoothly glides the camera to inspect the **copper windings**, **10-ball drive-end bearing**, and **rotating rotor shaft**.

### Deep Diagnostics, FFT, SHAP & PatchCore Heatmap *(illustrative visual mosaic)*
<img src="./docs/assets/analytics-showcase.jpg" alt="PhysioTwin Analytics — Live Trends, FFT Spectrum, SHAP Drivers, and PatchCore Thermal Heatmap" width="100%" />

> *Top-left:* Temperature & vibration RMS trend curves with warning/critical thresholds. *Top-right:* FFT frequency spectrum isolating bearing fault peaks (`BPFO`/`BPFI`). *Bottom-left:* `SHAP` risk attribution drivers. *Bottom-right:* `PatchCore` surface anomaly segmentation heatmap (`INV-09`).

### ESP32 Edge Telemetry Node *(hardware illustration)*
<img src="./docs/assets/esp32-sensor-node.jpg" alt="ESP32 Sensor Kit Mounted on 12V DC Motor" width="100%" />

### Live Web UI — Secure Login (`SCR-01`, Dark Mode)
<p align="center">
  <img src="./docs/assets/ui-login-dark.png" alt="PhysioTwin Live Login Screen" width="760" />
</p>

> *Note:* The login screenshot above is a live capture from `http://localhost:5173/login`. The 3D X-Ray and ESP32 visuals are illustrative architectural graphics generated for documentation.

---

## System Architecture (UML Component / Flow)

```mermaid
flowchart LR
  subgraph Edge["Edge / Simulation Layer"]
    ESP["ESP32 DevKit V1<br/>(MPU6050 · DS18B20 · INA219)"]
    SIM["NASA C-MAPSS<br/>MQTT Simulator"]
  end

  subgraph Broker["Ingestion"]
    MQ["Eclipse Mosquitto 2<br/>(ACL · Auth · TLS 1.3 in prod)"]
  end

  subgraph Core["Core Platform"]
    API["NestJS 10 Core API<br/>(REST · RBAC · Socket.IO)"]
    AI["FastAPI AI Engine<br/>(FFT · PINN · Drift · PatchCore · GraphRAG)"]
    WEB["React 18 + R3F 3D Twin<br/>(TR/EN · Dark/Light · ECharts)"]
  end

  subgraph Data["Private Data Plane"]
    TS[("TimescaleDB PG16<br/>Hypertable + Relational")]
    N4[("Neo4j 5<br/>Knowledge Graph")]
    RD[("Redis 7<br/>Cache / Queues")]
    S3[("MinIO S3<br/>Private Buckets")]
  end

  ESP -->|"MQTT QoS 1"| MQ
  SIM -->|"MQTT QoS 1"| MQ
  MQ -->|"Subscribe"| API
  API <-->|"X-Internal-Service-Key"| AI
  API <--> TS
  API <--> RD
  API <-->|"Presigned 300s URLs"| S3
  AI <--> N4
  AI <--> S3
  API <-->|"REST + Socket.IO /realtime"| WEB
```

---

## UML Class / Domain Model

```mermaid
classDiagram
  class ProductionLine {
    +UUID id
    +String code
    +String name
  }

  class Machine {
    +UUID id
    +String code
    +MachineModelType modelType
    +String mqttTopicKey
    +MachineStatus status
    +BigInt downtimeCostCents
    +BigInt sparePartCostCents
    +BigInt plannedLaborCostCents
  }

  class Component {
    +UUID id
    +String name
    +String meshNodeName
    +String componentType
  }

  class SensorReading {
    +DateTime time
    +Float tempC
    +Float vibX
    +Float vibY
    +Float vibZ
    +Float vibRmsG
    +Float fftPeakHz
    +Float currentA
    +QualityFlag qualityFlag
  }

  class Prediction {
    +UUID id
    +Float predictedRul
    +Float physicsResidual
    +DriftFlag driftFlag
    +Float riskScore
    +Json componentRiskJson
    +Json tftAttentionJson
    +Json shapJson
    +BigInt optimalTotalCostCents
  }

  class VisualInspection {
    +UUID id
    +String sourceImageKey
    +String heatmapMaskKey
    +Float visualAnomalyScore
    +Boolean isAnomaly
  }

  class Alert {
    +UUID id
    +AlertSeverity severity
    +String alertType
    +String message
    +DateTime acknowledgedAt
  }

  class MaintenanceTicket {
    +UUID id
    +TicketStatus status
    +AlertSeverity severity
    +String rootCauseKey
    +String checklistMarkdown
    +TechnicianFeedbackType feedback
  }

  class User {
    +UUID id
    +String email
    +UserRole role
    +Boolean isActive
  }

  class AuditLog {
    +UUID id
    +String action
    +String entityType
    +DateTime createdAt
  }

  ProductionLine "1" --> "*" Machine
  Machine "1" --> "*" Component
  Machine "1" --> "*" SensorReading
  Machine "1" --> "*" Prediction
  Machine "1" --> "*" VisualInspection
  Machine "1" --> "*" Alert
  Machine "1" --> "*" MaintenanceTicket
  User "1" --> "*" MaintenanceTicket : assigned / approved
  User "1" --> "*" AuditLog
```

---

## UML Sequence — Live Telemetry to X-Ray 3D Twin Diagnosis

```mermaid
sequenceDiagram
  autonumber
  participant E as ESP32 / Simulator
  participant M as Mosquitto Broker
  participant A as NestJS Core API
  participant P as FastAPI AI Engine
  participant D as TimescaleDB
  participant W as React + R3F 3D Twin

  E->>M: Publish physiotwin/{topic}/telemetry (temp, vib_x/y/z, current)
  M->>A: Deliver frame (QoS 1)
  A->>P: POST /internal/v1/signal/fft (X-Internal-Service-Key)
  P-->>A: vib_rms_g, fft_peak_hz (BPFO/BPFI), bearing_fault_class
  A->>D: INSERT sensor_readings (append-only hypertable)
  A->>W: Socket.IO /realtime push (latency ms)
  Note over W: Live ECharts updates & 3D motor spins
  A->>P: POST /internal/v1/predict (PINN ODE + KS Drift + RUL + Cost)
  P-->>A: predictedRul, componentRiskJson, SHAP, TFT, optimalCostCents
  A->>D: INSERT predictions + alerts (if threshold breached)
  W->>W: Highlight stator / bearing / rotor & X-Ray auto-zoom
```

---

## UML State Machines

### Maintenance Ticket Two-Step Closure (`INV-06`)

```mermaid
stateDiagram-v2
  [*] --> OPEN : Alert / Manual Create
  OPEN --> IN_PROGRESS : Technician claims ticket
  IN_PROGRESS --> IN_REVIEW : Submit feedback (TRUE_FAULT / FALSE_ALARM / SENSOR_DRIFT)
  IN_REVIEW --> CLOSED : Engineer / Admin approves
  IN_REVIEW --> IN_PROGRESS : Engineer rejects review (reason required)
  OPEN --> CANCELLED : Engineer / Admin cancels
  IN_PROGRESS --> CANCELLED : Engineer / Admin cancels
  CLOSED --> [*]
  CANCELLED --> [*]
```

### Machine Health State with Drift Suppression (`INV-05`)

```mermaid
stateDiagram-v2
  [*] --> HEALTHY
  HEALTHY --> SENSOR_DRIFT : Single-channel KS drift (violet, non-critical)
  SENSOR_DRIFT --> HEALTHY : Sensor recalibrated / stable
  HEALTHY --> WARNING : Correlated degradation or RUL <= 40
  WARNING --> CRITICAL : RUL <= 15 or severe multi-sensor breach
  CRITICAL --> MAINTENANCE : Ticket claimed
  WARNING --> MAINTENANCE : Planned optimal window
  MAINTENANCE --> HEALTHY : Verified closure
  HEALTHY --> OFFLINE : No telemetry > 10s
  OFFLINE --> HEALTHY : Heartbeat resumed
```

---

## Neo4j GraphRAG Knowledge Schema (`INV-08`)

```mermaid
flowchart LR
  MM[":MachineModel"] --> C[":Component"]
  C --> S[":Symptom"]
  S --> R[":RootCause"]
  R --> PS[":ProcedureStep"]
  DOC[":KnowledgeDocument (PDF in MinIO)"] -.->|"cites page & section"| PS
```

When Neo4j returns zero matching `:ProcedureStep` nodes, the LangGraph workflow **refuses to hallucinate** and explicitly emits `INSUFFICIENT_MANUAL_CONTEXT`.

---

## Core Mathematical Model

- **Thermal ODE Residual (`PINN`):**
  $$C \frac{dT}{dt} = I^2 R - h A (T - T_{\text{amb}})$$
- **Expected Cost Optimization (`INV-01`, integer USD cents):**
  $$E[\text{TotalCost}(t)] = P_{\text{fail}}(t) \cdot C_{\text{downtime}} + (1 - P_{\text{fail}}(t)) \cdot C_{\text{planned}}$$
- **Bearing Characteristic Fault Frequencies:** `BPFO` / `BPFI` peak extraction from FFT vibration windows (`services/ai-engine/src/signal/fft.py`).

---

## The 9 Global Invariants

| ID | Rule |
| :--- | :--- |
| **`INV-01`** | All monetary values are stored strictly as signed integer USD cents (`BIGINT` / `BigInt` / `int`). |
| **`INV-02`** | Clients never compute authoritative RUL, physics residuals, drift flags, or costs. |
| **`INV-03`** | All timestamps are persisted and transmitted strictly in ISO-8601 UTC (`Z`). |
| **`INV-04`** | `predicted_rul >= 0` clamped server-side for physical consistency. |
| **`INV-05`** | Single-channel `SUSPECTED_SENSOR_DRIFT` renders **violet (`#8B5CF6`)** and never escalates to mechanical `CRITICAL`. |
| **`INV-06`** | Two-step ticket closure: `FIELD_TECHNICIAN` submits to `IN_REVIEW`; `MAINTENANCE_ENGINEER` / `SYSTEM_ADMIN` approves `CLOSED`. |
| **`INV-07`** | `sensor_readings`, `predictions`, and `audit_log` are strictly append-only. |
| **`INV-08`** | Grounded GraphRAG emits `INSUFFICIENT_MANUAL_CONTEXT` when no manual context matches; markdown rendered via `rehype-sanitize`. |
| **`INV-09`** | `MVTec AD` weights/data remain strictly non-commercial (`CC BY-NC-SA 4.0`). |

---

## Hardware Prototype (`ESP32` Bill of Materials)

See [firmware/esp32/src/main.cpp](./firmware/esp32/src/main.cpp) and [firmware/esp32/platformio.ini](./firmware/esp32/platformio.ini):

| Component | Role | Wiring |
| :--- | :--- | :--- |
| **`ESP32 DevKit V1`** | Wi-Fi + MQTT edge node | USB powered |
| **`MPU6050`** | 3-axis vibration accelerometer | `SDA → GPIO 21`, `SCL → GPIO 22`, `3.3V`, `GND` |
| **`DS18B20` + `4.7kΩ`** | Motor/bearing surface temperature | `DATA → GPIO 4` (`4.7kΩ` pull-up to `3.3V`) |
| **`INA219`** | Low-voltage DC current (up to ~3.2A) | Shared I2C (`0x40`), inline on motor `+` rail |

> **Safety:** Never connect `INA219` to mains AC (220V/380V). Use an isolated CT sensor such as `SCT-013` for industrial AC motors.

---

## Repository Structure

```text
├── apps/
│   ├── api/                 # NestJS 10 REST API, Prisma ORM, Socket.IO, MQTT Consumer
│   └── web/                 # React 18, Vite, Tailwind, R3F 3D Twin, ECharts, TR/EN i18n
├── packages/
│   └── shared/              # Shared Zod schemas, enums, DTOs, error catalog
├── services/
│   ├── ai-engine/           # FastAPI (mypy --strict), FFT, PINN, Drift, PatchCore, GraphRAG
│   └── simulator/           # Deterministic NASA C-MAPSS FD001 MQTT replay simulator
├── firmware/
│   └── esp32/               # PlatformIO ESP32 DevKit V1 firmware skeleton
├── infra/
│   ├── docker/              # Dev & hardened prod Dockerfiles + Compose manifests
│   ├── mosquitto/           # Broker config (TLS 1.3 prod config; passwd/acl git-ignored)
│   ├── neo4j/               # GraphRAG uniqueness constraints & indexes
│   └── scripts/             # verify.ps1, verify.sh, init-minio-buckets.mjs, backup-db.sh
└── docs/                    # 14 SpecForge docs, ADR, QA report & assets
```

---

## Quick Start (Local Development)

> **Security Note:** `.env`, `infra/mosquitto/passwd`, `infra/mosquitto/acl`, certificates, and `data/raw/` datasets are strictly git-ignored. **Never commit real credentials.**

1. **Copy the environment template and generate strong random secrets:**
   ```bash
   cp .env.example .env
   # Edit .env and replace every CHANGE_ME_* value with strong random secrets
   ```
   *(If ports `5432`, `6379`, or `9000/9001` are already used on your host, set `POSTGRES_HOST_PORT`, `REDIS_HOST_PORT`, `MINIO_API_HOST_PORT`, and `MINIO_CONSOLE_HOST_PORT` in `.env`.)*

2. **Generate local Mosquitto credentials (git-ignored) and start Docker services:**
   ```bash
   docker compose --env-file .env -f infra/docker/docker-compose.yml up -d
   node infra/scripts/init-minio-buckets.mjs
   ```

3. **Apply TimescaleDB migrations, seed defaults, and Neo4j constraints:**
   ```bash
   npm install
   npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
   npx tsx apps/api/prisma/seed.ts
   ```

4. **Start Core API, AI Engine, Web UI, and MQTT Simulator:**
   ```bash
   # Terminal 1 — Python AI Engine (port 8000)
   cd services/ai-engine && uvicorn src.main:app --host 127.0.0.1 --port 8000

   # Terminal 2 — NestJS Core API (port 3000)
   npm run start --workspace=@physiotwin/api

   # Terminal 3 — React + 3D Twin Web UI (port 5173)
   npm run dev --workspace=@physiotwin/web

   # Terminal 4 — NASA C-MAPSS MQTT Simulator
   python services/simulator/simulator.py
   ```

5. **Open `http://localhost:5173`** and sign in with the `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` configured in your local `.env`.

See [docs/LOCAL_DEMO_GUIDE.md](./docs/LOCAL_DEMO_GUIDE.md) for detailed Windows PowerShell commands.

---

## Verification & Quality Gate

```powershell
# Windows
.\infra\scripts\verify.ps1

# Linux / macOS
./infra/scripts/verify.sh
```

| Gate | Result |
| :--- | :--- |
| TypeScript (`shared`, `api`, `web`) | `strict` — **0 errors** |
| ESLint (`no-explicit-any`) | **0 errors, 0 warnings** |
| Python `ruff` & `mypy --strict` | **27 source files clean** |
| Unit Tests (`Vitest` + `pytest`) | **68 / 68 passing** (`shared` 4, `api` 31, `web` 13, `ai-engine` 20) |
| Static Security Scan | **100 / 100** (`195 files`, `P0–P3: 0`) |

Full audit & upstream dependency tracking: [docs/qa/TEST_FORGE_REPORT.md](./docs/qa/TEST_FORGE_REPORT.md).

---

## Documentation Index

| Document | Purpose |
| :--- | :--- |
| [docs/01_PRD.md](./docs/01_PRD.md) | Product requirements, `INV-01`–`INV-09`, math formulas |
| [docs/02_TRD_TECHNICAL_SPEC.md](./docs/02_TRD_TECHNICAL_SPEC.md) | Architecture, REST/MQTT/WS contracts & env matrix |
| [docs/03_APPFLOW.md](./docs/03_APPFLOW.md) | Screens (`SCR-01`–`SCR-13`), Mermaid FSMs & sequences |
| [docs/04_DATABASE_SCHEMA.md](./docs/04_DATABASE_SCHEMA.md) | TimescaleDB DDL & Neo4j Cypher schema |
| [docs/05_UI_UX_DESIGN.md](./docs/05_UI_UX_DESIGN.md) | Dual-theme design tokens & 3D Digital Twin specs |
| [docs/09_RBAC_PERMISSIONS.md](./docs/09_RBAC_PERMISSIONS.md) | Role permissions & anti-IDOR rules |
| [docs/PROD_CONFIG.md](./docs/PROD_CONFIG.md) | Production security, backup & licensing checklist |
| [docs/adr/0001-stack-and-architecture.md](./docs/adr/0001-stack-and-architecture.md) | Architecture Decision Record |

---

## Dataset Attribution & License Notice

- Benchmark datasets (`NASA C-MAPSS`, `CWRU`, `FEMTO/PRONOSTIA`) are excluded from Git via `.gitignore` (`data/raw/`).
- **`MVTec AD`** evaluation support is strictly **non-commercial** under **`CC BY-NC-SA 4.0`** (`INV-09`). Replace benchmark weights with proprietary plant imagery prior to commercial deployment.
