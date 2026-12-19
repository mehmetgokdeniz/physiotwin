-- Slice 2: Production Lines, Threshold Profiles, Machines & Components
CREATE TYPE machine_model_type AS ENUM (
  'ELECTRIC_MOTOR',
  'BEARING_ASSEMBLY',
  'TURBOFAN_ENGINE',
  'CENTRIFUGAL_PUMP'
);

CREATE TYPE machine_status AS ENUM (
  'HEALTHY',
  'WARNING',
  'CRITICAL',
  'SENSOR_DRIFT',
  'MAINTENANCE',
  'OFFLINE'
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
  CONSTRAINT uq_component_machine_mesh UNIQUE (machine_id, mesh_node_name)
);

CREATE INDEX idx_machines_line_status ON machines (production_line_id, status) WHERE is_archived = FALSE;
