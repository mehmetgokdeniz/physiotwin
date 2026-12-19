# PhysioTwin — Database Schema & Persistence Model

**Primary Database:** TimescaleDB (PostgreSQL 16)  
**ORM & Migration Owner:** Prisma ORM inside `apps/api` (plus raw SQL migration for TimescaleDB hypertable, compression, and partial unique indexes)  
**Graph Database:** Neo4j 5 Community (Section 6)

> **Critical Rules:**
> - All monetary columns store **signed integer USD cents (`BIGINT`)**.
> - All timestamps are **`TIMESTAMPTZ` stored strictly in UTC**.
> - `sensor_readings`, `predictions`, and `audit_log` are **append-only**.

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    PRODUCTION_LINE ||--o{ MACHINE : contains
    MACHINE ||--o{ COMPONENT : has
    MACHINE ||--o{ SENSOR_READING : records
    MACHINE ||--o{ PREDICTION : generates
    MACHINE ||--o{ VISUAL_INSPECTION : captures
    MACHINE ||--o{ ALERT : raises
    MACHINE ||--o{ MAINTENANCE_TICKET : tracks
    COMPONENT ||--o{ VISUAL_INSPECTION : targets
    COMPONENT ||--o{ MAINTENANCE_TICKET : affects
    THRESHOLD_PROFILE ||--o{ MACHINE : governs
    USER ||--o{ REFRESH_TOKEN : owns
    USER ||--o{ MAINTENANCE_TICKET : assigned_to
    USER ||--o{ AUDIT_LOG : performs
    MODEL_VERSION ||--o{ PREDICTION : produces
    MODEL_VERSION ||--o{ VISUAL_INSPECTION : scores
    KNOWLEDGE_DOCUMENT ||--o{ AUDIT_LOG : tracked_by
    ALERT ||--o| MAINTENANCE_TICKET : triggers
```

---

## 2. Formal Relational Schema (PostgreSQL 16 / TimescaleDB DDL)

```sql
-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "timescaledb";

-- Enums
CREATE TYPE user_role AS ENUM ('FIELD_TECHNICIAN', 'MAINTENANCE_ENGINEER', 'SYSTEM_ADMIN');
CREATE TYPE machine_model_type AS ENUM ('ELECTRIC_MOTOR', 'BEARING_ASSEMBLY', 'TURBOFAN_ENGINE', 'CENTRIFUGAL_PUMP');
CREATE TYPE machine_status AS ENUM ('HEALTHY', 'WARNING', 'CRITICAL', 'SENSOR_DRIFT', 'MAINTENANCE', 'OFFLINE');
CREATE TYPE alert_severity AS ENUM ('INFO', 'WARNING', 'CRITICAL');
CREATE TYPE ticket_status AS ENUM ('OPEN', 'IN_PROGRESS', 'IN_REVIEW', 'CLOSED', 'CANCELLED');
CREATE TYPE technician_feedback_type AS ENUM ('TRUE_FAULT', 'FALSE_ALARM', 'SENSOR_DRIFT');
CREATE TYPE drift_classification AS ENUM ('NONE', 'SUSPECTED_SENSOR_DRIFT', 'CORRELATED_DEGRADATION');
CREATE TYPE model_family AS ENUM ('PINN_RUL', 'TFT_ATTENTION', 'PATCHCORE_VISUAL', 'SURVIVAL_RSF', 'COST_LIGHTGBM', 'BEARING_FFT_CLF');
CREATE TYPE knowledge_document_status AS ENUM ('UPLOADED', 'INDEXING', 'READY', 'FAILED');

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(160) NOT NULL,
    password_hash TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'FIELD_TECHNICIAN',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    family_id UUID NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE production_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(40) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    description TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE threshold_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_type machine_model_type NOT NULL UNIQUE,
    warning_rul DOUBLE PRECISION NOT NULL CHECK (warning_rul > 0),
    critical_rul DOUBLE PRECISION NOT NULL CHECK (critical_rul >= 0 AND critical_rul < warning_rul),
    warning_temp_c DOUBLE PRECISION NOT NULL,
    critical_temp_c DOUBLE PRECISION NOT NULL CHECK (critical_temp_c > warning_temp_c),
    warning_vib_rms_g DOUBLE PRECISION NOT NULL CHECK (warning_vib_rms_g > 0),
    critical_vib_rms_g DOUBLE PRECISION NOT NULL CHECK (critical_vib_rms_g > warning_vib_rms_g),
    warning_visual_score DOUBLE PRECISION NOT NULL DEFAULT 0.50 CHECK (warning_visual_score BETWEEN 0 AND 1),
    critical_visual_score DOUBLE PRECISION NOT NULL DEFAULT 0.75 CHECK (critical_visual_score > warning_visual_score AND critical_visual_score <= 1),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE machines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    production_line_id UUID NOT NULL REFERENCES production_lines(id) ON DELETE RESTRICT,
    code VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(160) NOT NULL,
    model_type machine_model_type NOT NULL,
    manufacturer_model VARCHAR(120) NOT NULL,
    mqtt_topic_key VARCHAR(128) NOT NULL UNIQUE,
    glb_storage_key TEXT NULL,
    rtsp_stream_url_encrypted TEXT NULL,
    physical_params_json JSONB NOT NULL,
    downtime_cost_cents BIGINT NOT NULL CHECK (downtime_cost_cents >= 0),
    spare_part_cost_cents BIGINT NOT NULL CHECK (spare_part_cost_cents >= 0),
    planned_labor_cost_cents BIGINT NOT NULL CHECK (planned_labor_cost_cents >= 0),
    estimated_repair_hours DOUBLE PRECISION NOT NULL DEFAULT 4.0 CHECK (estimated_repair_hours > 0),
    lead_time_hours DOUBLE PRECISION NOT NULL DEFAULT 24.0 CHECK (lead_time_hours >= 0),
    rated_life_units DOUBLE PRECISION NOT NULL DEFAULT 200.0 CHECK (rated_life_units > 0),
    status machine_status NOT NULL DEFAULT 'OFFLINE',
    last_seen_at TIMESTAMPTZ NULL,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE components (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    machine_id UUID NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    mesh_node_name VARCHAR(120) NOT NULL,
    component_type VARCHAR(80) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (machine_id, mesh_node_name)
);

CREATE TABLE model_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_family model_family NOT NULL,
    machine_id UUID NULL REFERENCES machines(id) ON DELETE SET NULL,
    version_tag VARCHAR(64) NOT NULL,
    storage_key TEXT NOT NULL,
    metrics_json JSONB NOT NULL,
    dataset_source VARCHAR(120) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    trained_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TimescaleDB Hypertable (Append-Only)
CREATE TABLE sensor_readings (
    time TIMESTAMPTZ NOT NULL,
    machine_id UUID NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    temp_c DOUBLE PRECISION NOT NULL,
    ambient_temp_c DOUBLE PRECISION NULL,
    vib_x DOUBLE PRECISION NOT NULL,
    vib_y DOUBLE PRECISION NOT NULL,
    vib_z DOUBLE PRECISION NOT NULL,
    vib_rms_g DOUBLE PRECISION NOT NULL,
    current_a DOUBLE PRECISION NOT NULL CHECK (current_a >= 0),
    gas_ppm DOUBLE PRECISION NULL,
    humidity_pct DOUBLE PRECISION NULL,
    fft_peak_hz DOUBLE PRECISION NULL,
    fft_peak_amp DOUBLE PRECISION NULL,
    bearing_fault_class VARCHAR(32) NULL,
    quality_flag VARCHAR(32) NOT NULL DEFAULT 'VALID',
    PRIMARY KEY (time, machine_id)
);

SELECT create_hypertable('sensor_readings', 'time', chunk_time_interval => INTERVAL '1 day', if_not_exists => TRUE);

-- Append-Only Predictions
CREATE TABLE predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    machine_id UUID NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    model_version_id UUID NULL REFERENCES model_versions(id) ON DELETE SET NULL,
    time TIMESTAMPTZ NOT NULL,
    predicted_rul DOUBLE PRECISION NOT NULL CHECK (predicted_rul >= 0),
    confidence_low DOUBLE PRECISION NOT NULL CHECK (confidence_low >= 0),
    confidence_high DOUBLE PRECISION NOT NULL CHECK (confidence_high >= confidence_low),
    physics_residual DOUBLE PRECISION NOT NULL CHECK (physics_residual >= 0),
    drift_flag drift_classification NOT NULL DEFAULT 'NONE',
    drifted_channel VARCHAR(64) NULL,
    risk_score DOUBLE PRECISION NOT NULL CHECK (risk_score BETWEEN 0 AND 1),
    expected_failure_cost_cents BIGINT NULL,
    optimal_total_cost_cents BIGINT NULL,
    recommended_maintenance_at TIMESTAMPTZ NULL,
    component_risk_json JSONB NOT NULL,
    tft_attention_json JSONB NOT NULL,
    shap_json JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE visual_inspections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    machine_id UUID NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    component_id UUID NULL REFERENCES components(id) ON DELETE SET NULL,
    model_version_id UUID NULL REFERENCES model_versions(id) ON DELETE SET NULL,
    source_image_key TEXT NOT NULL,
    heatmap_mask_key TEXT NULL,
    visual_anomaly_score DOUBLE PRECISION NOT NULL CHECK (visual_anomaly_score BETWEEN 0 AND 1),
    is_anomaly BOOLEAN NOT NULL,
    captured_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    machine_id UUID NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    component_id UUID NULL REFERENCES components(id) ON DELETE SET NULL,
    prediction_id UUID NULL REFERENCES predictions(id) ON DELETE SET NULL,
    visual_inspection_id UUID NULL REFERENCES visual_inspections(id) ON DELETE SET NULL,
    severity alert_severity NOT NULL,
    alert_type VARCHAR(64) NOT NULL,
    root_cause_key VARCHAR(120) NOT NULL,
    message TEXT NOT NULL,
    acknowledged_at TIMESTAMPTZ NULL,
    acknowledged_by_user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE maintenance_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    machine_id UUID NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
    component_id UUID NULL REFERENCES components(id) ON DELETE SET NULL,
    source_alert_id UUID NULL REFERENCES alerts(id) ON DELETE SET NULL,
    assigned_to_user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    approved_by_user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    root_cause_key VARCHAR(120) NOT NULL,
    severity alert_severity NOT NULL,
    status ticket_status NOT NULL DEFAULT 'OPEN',
    title VARCHAR(200) NOT NULL,
    root_cause_ai TEXT NULL,
    checklist_markdown TEXT NULL,
    citations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    technician_feedback technician_feedback_type NULL,
    feedback_notes TEXT NULL,
    engineer_notes TEXT NULL,
    cancel_reason TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    closed_at TIMESTAMPTZ NULL
);

CREATE TABLE knowledge_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    machine_model VARCHAR(120) NOT NULL,
    storage_key TEXT NOT NULL,
    checksum_sha256 CHAR(64) NOT NULL,
    page_count INTEGER NULL,
    node_count INTEGER NOT NULL DEFAULT 0,
    status knowledge_document_status NOT NULL DEFAULT 'UPLOADED',
    error_message TEXT NULL,
    uploaded_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (machine_model, checksum_sha256)
);

-- Append-Only Audit Log
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(64) NOT NULL,
    entity_id UUID NULL,
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address VARCHAR(64) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 3. Critical Indexes & Performance Constraints

```sql
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens (family_id);
CREATE INDEX idx_machines_line_status ON machines (production_line_id, status) WHERE is_archived = FALSE;
CREATE INDEX idx_sensor_readings_machine_time_desc ON sensor_readings (machine_id, time DESC);
CREATE INDEX idx_predictions_machine_time_desc ON predictions (machine_id, time DESC);
CREATE INDEX idx_visual_inspections_machine_time_desc ON visual_inspections (machine_id, captured_at DESC);
CREATE INDEX idx_alerts_unack ON alerts (severity, created_at DESC) WHERE acknowledged_at IS NULL;
CREATE INDEX idx_tickets_status_assigned ON maintenance_tickets (status, assigned_to_user_id, created_at DESC);
CREATE INDEX idx_audit_log_actor_time ON audit_log (actor_user_id, created_at DESC);
CREATE INDEX idx_audit_log_entity ON audit_log (entity_type, entity_id);

-- Enforce Ticket Deduplication (at most 1 active ticket per machine/component/root cause)
CREATE UNIQUE INDEX uq_active_ticket_dedup
    ON maintenance_tickets (machine_id, COALESCE(component_id, '00000000-0000-0000-0000-000000000000'::uuid), root_cause_key)
    WHERE status IN ('OPEN', 'IN_PROGRESS');

-- Enforce at most 1 active model per (model_family, machine_id)
CREATE UNIQUE INDEX uq_active_model_version
    ON model_versions (model_family, COALESCE(machine_id, '00000000-0000-0000-0000-000000000000'::uuid))
    WHERE is_active = TRUE;

-- TimescaleDB compression & retention policy (configured after initial data ingest)
ALTER TABLE sensor_readings SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'machine_id'
);
SELECT add_compression_policy('sensor_readings', INTERVAL '7 days', if_not_exists => TRUE);
SELECT add_retention_policy('sensor_readings', INTERVAL '365 days', if_not_exists => TRUE);
```

---

## 4. Cascade & Immutability Rules
- `production_lines -> machines`: `ON DELETE RESTRICT` (prevents accidental loss of monitored machines).
- `machines -> sensor_readings / predictions / alerts / maintenance_tickets`: `ON DELETE CASCADE` (hard delete forbidden in production; archive via `is_archived = TRUE`).
- `users -> knowledge_documents`: `ON DELETE RESTRICT` (preserves manual provenance).
- `audit_log`, `sensor_readings`, `predictions`: no `UPDATE`/`DELETE` endpoints exist in `apps/api` (INV-07).

---

## 5. Seed & Reference Data Specification

Idempotent seed script (`prisma/seed.ts`):
- **Always seeded (safe in prod):** Default `threshold_profiles` for all 4 `MachineModelType` enums (`ELECTRIC_MOTOR`, `BEARING_ASSEMBLY`, `TURBOFAN_ENGINE`, `CENTRIFUGAL_PUMP`) + initial `SYSTEM_ADMIN` account from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (created only if no admin exists).
- **Dev/Demo Guard:** Demo `production_line`, sample `ESP32-DC-RIG` + `CMAPSS-FD001-UNIT-01` machines, and demo engineer/technician accounts run **ONLY** when `NODE_ENV !== 'production' && SEED_ALLOW_DEMO_DATA === 'true'`. Seed aborts immediately if `NODE_ENV === 'production' && SEED_ALLOW_DEMO_DATA === 'true'`.

---

## 6. Neo4j 5 Knowledge Graph Schema (GraphRAG)

```cypher
CREATE CONSTRAINT machine_model_unique IF NOT EXISTS FOR (m:MachineModel) REQUIRE m.name IS UNIQUE;
CREATE CONSTRAINT doc_id_unique IF NOT EXISTS FOR (d:KnowledgeDocument) REQUIRE d.doc_id IS UNIQUE;
CREATE INDEX symptom_name_idx IF NOT EXISTS FOR (s:Symptom) ON (s.name);
CREATE INDEX root_cause_key_idx IF NOT EXISTS FOR (r:RootCause) ON (r.key);
```

Graph pattern:
```cypher
(:KnowledgeDocument {doc_id, title, machine_model, page_count})
(:MachineModel {name})-[:HAS_COMPONENT]->(:Component {name, mesh_node_name})
(:Component)-[:EXHIBITS_SYMPTOM]->(:Symptom {name, description})
(:Symptom)-[:CAUSED_BY {confidence}]->(:RootCause {key, title, description})
(:RootCause)-[:RESOLVED_BY]->(:ProcedureStep {step_order, instruction, safety_warning, required_tools, doc_id, page_number, section_ref})
```
