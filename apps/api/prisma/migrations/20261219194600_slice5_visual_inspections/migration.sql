-- Slice 5: Mandatory PatchCore Visual Inspections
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

CREATE INDEX idx_visual_inspections_machine_time_desc
  ON visual_inspections (machine_id, captured_at DESC);

ALTER TABLE alerts
  ADD COLUMN visual_inspection_id UUID NULL REFERENCES visual_inspections(id) ON DELETE SET NULL;
