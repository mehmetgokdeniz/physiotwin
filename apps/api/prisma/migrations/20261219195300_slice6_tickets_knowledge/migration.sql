-- Slice 6: GraphRAG Knowledge Documents & Maintenance Tickets (with Deduplication Index)
CREATE TYPE ticket_status AS ENUM ('OPEN', 'IN_PROGRESS', 'IN_REVIEW', 'CLOSED', 'CANCELLED');
CREATE TYPE technician_feedback_type AS ENUM ('TRUE_FAULT', 'FALSE_ALARM', 'SENSOR_DRIFT');
CREATE TYPE knowledge_document_status AS ENUM ('UPLOADED', 'INDEXING', 'READY', 'FAILED');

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

CREATE INDEX idx_tickets_status_assigned
  ON maintenance_tickets (status, assigned_to_user_id, created_at DESC);

CREATE UNIQUE INDEX uq_active_ticket_dedup
  ON maintenance_tickets (
    machine_id,
    COALESCE(component_id, '00000000-0000-0000-0000-000000000000'::uuid),
    root_cause_key
  )
  WHERE status IN ('OPEN', 'IN_PROGRESS');
