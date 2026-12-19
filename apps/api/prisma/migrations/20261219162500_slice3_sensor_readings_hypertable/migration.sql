-- Slice 3: TimescaleDB Hypertable for Append-Only IoT Sensor Readings
CREATE EXTENSION IF NOT EXISTS "timescaledb";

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

SELECT create_hypertable(
  'sensor_readings',
  'time',
  chunk_time_interval => INTERVAL '1 day',
  if_not_exists => TRUE
);

CREATE INDEX idx_sensor_readings_machine_time_desc
  ON sensor_readings (machine_id, time DESC);

ALTER TABLE sensor_readings SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'machine_id'
);

SELECT add_compression_policy('sensor_readings', INTERVAL '7 days', if_not_exists => TRUE);
SELECT add_retention_policy('sensor_readings', INTERVAL '365 days', if_not_exists => TRUE);
