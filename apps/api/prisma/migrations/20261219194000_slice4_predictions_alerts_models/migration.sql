-- Slice 4: Model Versions, Append-Only Predictions & Alerts
CREATE TYPE alert_severity AS ENUM ('INFO', 'WARNING', 'CRITICAL');
CREATE TYPE drift_classification AS ENUM ('NONE', 'SUSPECTED_SENSOR_DRIFT', 'CORRELATED_DEGRADATION');
CREATE TYPE model_family AS ENUM (
  'PINN_RUL',
  'TFT_ATTENTION',
  'PATCHCORE_VISUAL',
  'SURVIVAL_RSF',
  'COST_LIGHTGBM',
  'BEARING_FFT_CLF'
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

CREATE UNIQUE INDEX uq_active_model_version
  ON model_versions (model_family, COALESCE(machine_id, '00000000-0000-0000-0000-000000000000'::uuid))
  WHERE is_active = TRUE;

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

CREATE INDEX idx_predictions_machine_time_desc ON predictions (machine_id, time DESC);

CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id UUID NOT NULL REFERENCES machines(id) ON DELETE CASCADE,
  component_id UUID NULL REFERENCES components(id) ON DELETE SET NULL,
  prediction_id UUID NULL REFERENCES predictions(id) ON DELETE SET NULL,
  severity alert_severity NOT NULL,
  alert_type VARCHAR(64) NOT NULL,
  root_cause_key VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  acknowledged_at TIMESTAMPTZ NULL,
  acknowledged_by_user_id UUID NULL REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_unack ON alerts (severity, created_at DESC) WHERE acknowledged_at IS NULL;
