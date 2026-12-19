# PhysioTwin — Product Requirements Document (PRD)

**Version:** 1.0.0  
**Standard Reference:** ISO/IEC/IEEE 29148  
**Platform:** Web SaaS (Single-Tenant Plant Deployment) + Edge IoT (ESP32 Hardware & MQTT Simulator)  
**Target Domain:** Industry 4.0 Predictive Maintenance (PdM), Physics-Informed Deep Learning (PINN), Visual Anomaly Detection, Agentic AI & 3D Digital Twin

---

## 1. Executive Vision & Problem Statement

### 1.1 The Problem
Industrial plants face severe financial and operational losses under legacy maintenance approaches:
1. **Reactive Maintenance:** Assets run to failure, causing catastrophic unplanned downtime and safety hazards.
2. **Periodic (Calendar) Maintenance:** Healthy parts are replaced prematurely, wasting spare-part budgets.
3. **Opaque AI PdM Limitations:** Conventional deep learning models (LSTM/CNN) suffer from:
   - **Data Scarcity:** Real failures are rare, causing severe overfitting on small labeled datasets.
   - **Physical Inconsistency:** Purely data-driven predictions can violate thermodynamics and mechanics (e.g., decreasing wear over time without maintenance, or temperature drops under rising friction power).
   - **Unactionable Alerts:** Black-box scores (`"Anomaly: 0.91"`) fail to distinguish a miscalibrated sensor (`sensor_drift`) from a genuine `mechanical_fault`, and provide no step-by-step repair instructions tied to OEM manuals.

### 1.2 The PhysioTwin Solution
PhysioTwin fuses three intelligence layers inside a browser-based **60 FPS 3D Digital Twin**:
- **Layer 1 — Deep Learning (DL):** PINN (physics-constrained RUL prediction), TFT (multi-sensor temporal attention), and **PatchCore** (mandatory v1 RGB/thermal visual anomaly detection & heatmap segmentation).
- **Layer 2 — Machine Learning (ML):** ADWIN + Kolmogorov-Smirnov (`KS-Test`) online drift separation, Random Survival Forest (`SURVIVAL_RSF`), LightGBM cost optimization (`COST_LIGHTGBM`), and SHAP explainability (`shap_json`).
- **Layer 3 — Agentic AI & GraphRAG:** Neo4j knowledge graph built from uploaded OEM PDF manuals + a 3-node LangGraph multi-agent pipeline (Diagnosis → Manual Retrieval → Action Plan) producing cited step-by-step repair checklists.
- **Hardware & Simulation:** Native support for real **ESP32 + MPU6050 + DS18B20/MLX90614 + INA219/ACS712** sensor nodes over TLS MQTT, plus a deterministic Python MQTT replay simulator streaming NASA C-MAPSS / CWRU data for regression testing and demos.

### 1.3 Scope & Explicit Non-Goals (v1.0)
**In Scope (v1.0 MVP):**
- Single-tenant plant deployment supporting multiple `production_line` groupings and unlimited `machine` nodes added via configuration (no code changes).
- Real-time MQTT ingestion (≥ 10 Hz scalar telemetry; 1 kHz vibration windows reduced to FFT peak & RMS) into TimescaleDB.
- Mandatory **PatchCore** visual inspection pipeline (HTTP frame upload / RTSP frame grabber + MVTec AD benchmark support + live camera feed).
- PINN RUL prediction, TFT attention, FFT bearing fault classification, ADWIN/KS drift detection, RSF survival curve, LightGBM + SHAP cost optimization.
- GraphRAG PDF ingestion to Neo4j + async LangGraph 3-agent ticket generator (≤ 8 s target latency).
- Interactive React + Three.js (React Three Fiber) 3D Digital Twin with live green-to-red component shading and clickable component telemetry charts.
- Two-step maintenance ticket closure (`FIELD_TECHNICIAN` feedback → `IN_REVIEW` → `MAINTENANCE_ENGINEER` approval → `CLOSED`).

**Explicitly Out of Scope (v1.0):**
- Multi-tenant SaaS billing, tenant provisioning, or cross-organization data sharing.
- Closed-loop autonomous PLC actuation (PhysioTwin advises humans; it never stops a physical motor automatically).
- Native iOS/Android mobile store apps (responsive web UI covers tablet/mobile floor technicians in v1).
- ERP/SAP purchase-order automation (spare part lead times are configured manually in v1).

---

## 2. Personas & User Roles

| Persona | Canonical Role | Primary Goals | Key Workflows |
| :--- | :--- | :--- | :--- |
| **Floor Technician** | `FIELD_TECHNICIAN` | Know immediately *which* component is failing, confirm it isn't a sensor glitch, follow safe cited repair steps. | Inspect live 3D Digital Twin heatmaps, accept `OPEN` ticket, execute `checklist_markdown`, record `technician_feedback`, move ticket to `IN_REVIEW`. |
| **Maintenance Engineer / Manager** | `MAINTENANCE_ENGINEER` | Minimize unplanned downtime cost and premature part replacement across the plant. | Monitor fleet RUL & risk-cost matrix, inspect SHAP/TFT explanations, schedule maintenance windows, verify & `CLOSED` / reopen `IN_REVIEW` tickets. |
| **System / AI Administrator** | `SYSTEM_ADMIN` | Onboard new machines, calibrate sensors, keep AI models and GraphRAG manuals accurate and secure. | Manage users/RBAC, register machines & `.glb` models + `physical_params`, upload PDF manuals, configure `threshold_profile`, trigger model retraining. |

---

## 3. Global Business Invariants (Non-Negotiable Laws)

1. **INV-01 — Integer Monetary Representation (USD Cents):** All monetary amounts (`downtime_cost_cents`, `spare_part_cost_cents`, `expected_failure_cost_cents`, `optimal_total_cost_cents`) are stored and calculated strictly as signed 64-bit integers (`BIGINT`) representing **USD cents**. Floating-point money arithmetic is forbidden. Display conversion to `TRY` or `EUR` happens strictly on read using a configured FX multiplier rounded half-up to the nearest minor unit.
2. **INV-02 — Server-Side-Only Calculations:** Clients never compute authoritative `predicted_rul`, `physics_residual`, `drift_flag`, `optimal_maintenance_at`, or `expected_cost_cents`. All scores and classifications are computed server-side by the Python AI Service / Core Backend.
3. **INV-03 — UTC Timestamp Purity:** Every database timestamp, MQTT payload timestamp, TimescaleDB hypertable partition key, and API response timestamp MUST be ISO-8601 UTC (`Z`). Local timezone conversion occurs solely in the browser presentation layer.
4. **INV-04 — Physical Consistency Guardrail:** `predicted_rul` MUST always satisfy `predicted_rul >= 0`. Between consecutive unmaintained cycles, cumulative wear `D(t)` cannot decrease (monotonicity violation rate target `< 1%`). Every `prediction` stores its exact `physics_residual`.
5. **INV-05 — Drift Suppression Law:** When `drift_flag == SUSPECTED_SENSOR_DRIFT`, the alert engine emits a `WARNING` sensor calibration ticket/alert and **MUST NOT** classify the machine as `CRITICAL` mechanical failure or trigger an emergency shutdown checklist solely from the drifted channel.
6. **INV-06 — Two-Step Ticket Closure:** A `FIELD_TECHNICIAN` cannot transition a `maintenance_ticket` directly to `CLOSED`. They MUST supply `technician_feedback` (`TRUE_FAULT`, `FALSE_ALARM`, or `SENSOR_DRIFT`) and notes to transition to `IN_REVIEW`. Only `MAINTENANCE_ENGINEER` (or `SYSTEM_ADMIN`) may transition `IN_REVIEW` → `CLOSED` (or reject back to `IN_PROGRESS`).
7. **INV-07 — Immutable Audit & Prediction History:** Rows in `predictions`, `sensor_readings`, and `audit_log` are strictly append-only. Updates and deletes via application APIs are forbidden (except retention policies configured on TimescaleDB).
8. **INV-08 — Grounded GraphRAG Citations:** Every `checklist_markdown` generated by the LangGraph Planning Agent MUST cite at least one `knowledge_document` reference (`doc_id`, `page_number`, `section_ref`). If no matching procedure exists in Neo4j, the agent MUST explicitly state `"INSUFFICIENT_MANUAL_CONTEXT"` instead of hallucinating repair instructions.
9. **INV-09 — Visual Dataset Licensing Compliance:** `MVTec AD` is licensed under **CC BY-NC-SA 4.0 (Non-Commercial)**. It may be used solely for research, benchmarking, and non-commercial demonstrations. Commercial production deployments MUST train PatchCore exclusively on the plant's own healthy machine images.

---

## 4. Functional Modules Breakdown

### Module M1 — IoT Telemetry & Signal Processing Pipeline
- **User Story:** As a `SYSTEM_ADMIN`, I want ESP32 hardware nodes and simulators to stream temperature, 3-axis vibration, current, and ambient gas/humidity at ≥ 10 Hz over TLS MQTT so the platform captures high-fidelity machine health continuously.
- **Inputs:** MQTT topic `physiotwin/{machine_id}/telemetry` JSON payload with `time`, `temp_c`, `vib_x`, `vib_y`, `vib_z`, `current_a`, `ambient_temp_c`, `gas_ppm`, `humidity_pct`, optional `vib_window_1khz[]`.
- **Business Rules:**
  1. Reject malformed or physically impossible packets (e.g., `temp_c < -50` or `temp_c > 500`, `current_a < 0`) with structured telemetry-error log (never crash consumer).
  2. Missing scalar fields inside a valid frame are imputed using linear time-series interpolation over the previous ≤ 3 valid samples; gaps > 3 samples are flagged `quality_flag = INTERPOLATION_GAP`.
  3. Compute real-time **FFT** over vibration windows (1 kHz) to extract `fft_peak_hz`, `fft_peak_amp`, and `vib_rms_g` before storing in TimescaleDB `sensor_readings`.
  4. If no valid reading arrives for a `machine` within `10 seconds`, mark `machine.status = OFFLINE` and publish status change via WebSocket.
- **Edge Cases:** Clock skew from ESP32 nodes (> ±5 s vs server UTC triggers server receipt timestamp override + warning flag); duplicate QoS-1 messages deduplicated by `(time, machine_id)`.

### Module M2 — Deep Learning Inference Engine (PINN, TFT, PatchCore, FFT Classifier)
- **M2.1 PINN RUL Prediction:** Predicts `predicted_rul`, `[confidence_low, confidence_high]` (90% interval), and `physics_residual` using the governing thermal balance ODE and monotonic wear constraint (`L_total`). Also supports few-shot/20%-data training benchmark against an LSTM baseline on NASA C-MAPSS (`FD001`–`FD004`).
- **M2.2 TFT Multi-Sensor Attention:** Returns normalized `tft_attention_json` mapping sensor channels (`temp_c`, `vib_rms_g`, `current_a`, etc.) and sliding time-window indices to percentage contribution summing to `1.0` (`±1e-4`).
- **M2.3 PatchCore Visual Anomaly Detection (Mandatory v1):**
  - Accepts RGB or thermal frames via `POST /api/v1/machines/{id}/visual-inspections` (multipart JPEG/PNG, max 10 MB) or scheduled RTSP camera frame capture.
  - Evaluates frame against the machine's active `PATCHCORE_VISUAL` model trained exclusively on healthy images (`MVTec AD` benchmark or plant baseline images).
  - Returns `visual_anomaly_score` (`0.0` to `1.0`), `is_anomaly` boolean, bounding/defect flag, and a private object-storage key for the generated segmentation heatmap PNG mask.
  - Target accuracy: `Image-level AUROC >= 0.975` on MVTec AD.
- **M2.4 Bearing FFT Fault Classification:** Classifies vibration FFT spectra into `NORMAL`, `INNER_RACE_FAULT`, `OUTER_RACE_FAULT`, or `BALL_FAULT` (validated on CWRU Bearing Dataset, target `Macro F1 >= 0.980`).

### Module M3 — Online ML Drift Detection, Survival Analysis & Cost Optimization
- **M3.1 Sensor Drift vs. Mechanical Fault (ADWIN + KS-Test):**
  - Maintains per-machine, per-channel online **ADWIN** detectors (`river`) plus rolling two-sample **Kolmogorov-Smirnov (KS)** tests comparing the last 60 s window against the healthy baseline distribution.
  - **Separation Rule:** If **exactly 1** sensor channel triggers drift (`p < 0.01` or ADWIN change event) while correlated physical channels (Pearson `|r| >= 0.6` in baseline) show **no** change (`p >= 0.05`), classify as `SUSPECTED_SENSOR_DRIFT` (target `FPR <= 3.0%`). If **≥ 2** coupled channels drift together, classify as `CORRELATED_DEGRADATION`.
- **M3.2 Optimal Maintenance Window (RSF + LightGBM):**
  - Combines `predicted_rul`, component `lead_time_hours`, `downtime_cost_cents`, `spare_part_cost_cents`, and planned maintenance cost (`planned_labor_cost_cents`) to output `recommended_maintenance_at` and daily risk-vs-cost curve over a 30-day horizon.
- **M3.3 SHAP Explainability:** Computes additive SHAP attributions (`shap_json`) for every risk/cost score and exposes top contributing features with human-readable labels for the UI waterfall chart.

### Module M4 — Agentic AI & GraphRAG Maintenance Assistant
- **M4.1 PDF Manual Ingestion to Neo4j:**
  - `SYSTEM_ADMIN` uploads OEM PDF manuals, part lists, and historical fault logs (`<= 50 MB`, PDF MIME verified).
  - Background worker parses text + page/section anchors, chunks semantically, extracts entities/relations via structured LLM prompt, and upserts `:MachineModel`, `:Component`, `:Symptom`, `:RootCause`, `:ProcedureStep` into Neo4j.
- **M4.2 LangGraph 3-Node Orchestration (Async, target ≤ 8 s):**
  - Triggered automatically when a `CRITICAL` mechanical/visual alert fires (or manually on demand by `MAINTENANCE_ENGINEER`).
  - **Node 1 — Diagnosis Agent:** Synthesizes `PINN`, `TFT`, `PatchCore`, `FFT`, and `Drift` outputs into ranked root-cause hypotheses with confidence scores.
  - **Node 2 — Manual Retrieval (GraphRAG) Agent:** Queries Neo4j by `machine_model`, `component`, and `symptom` to fetch exact page/section-cited `:ProcedureStep` records.
  - **Node 3 — Planning Agent:** Produces a structured JSON + `checklist_markdown` report containing required tools, PPE/safety warnings, numbered checklist steps, and explicit document citations (target RAGAS faithfulness `>= 0.90`). Persists an `OPEN` `maintenance_ticket`.

### Module M5 — 3D Digital Twin & Fleet Management Dashboard
- **60 FPS 3D Twin Viewer:** Loads each machine's `.glb`/`.gltf` model via React Three Fiber / Three.js.
- **Dynamic Mesh Heatmap:** Maps each `component.mesh_node_name` to live thermal/vibration/visual risk color using smooth linear interpolation:
  - `0.00–0.49` → Healthy Emerald (`#10B981`)
  - `0.50–0.79` → Warning Amber (`#F59E0B`)
  - `0.80–1.00` → Critical Red (`#EF4444`)
  - `SENSOR_DRIFT` overlay → Pulsing Violet/Cyan ring (`#8B5CF6`) distinct from mechanical red.
- **Interactive Drill-Down:** Clicking any 3D component opens a side drawer showing live sensor charts (ECharts/Recharts), TFT attention bars, SHAP risk waterfall, latest PatchCore heatmap overlay, and active ticket checklist.
- **End-to-End Latency SLA:** Telemetry ingestion → ML/DL inference → WebSocket push → 3D UI update `<= 500 ms` (p95).

### Module M6 — Alert Thresholds, Tickets & Governance
- **Default `threshold_profile` Values (Configurable by `SYSTEM_ADMIN`):**
  - `HEALTHY`: `predicted_rul > 40 cycles/hrs` AND `temp_c < warning_temp_c` AND `visual_anomaly_score < 0.50`
  - `WARNING`: `15 < predicted_rul <= 40` OR `warning_temp_c <= temp_c < critical_temp_c` OR `0.50 <= visual_anomaly_score < 0.75`
  - `CRITICAL`: `predicted_rul <= 15` OR `temp_c >= critical_temp_c` OR `visual_anomaly_score >= 0.75` (unless suppressed by `SUSPECTED_SENSOR_DRIFT` per INV-05).
- **Ticket Deduplication:** At most **one** active (`OPEN` or `IN_PROGRESS`) auto-generated ticket per `(machine_id, component_id, root_cause_key)` at any time; subsequent alerts append to the existing ticket timeline rather than flooding technicians.
- **Feedback Loop:** `CLOSED` tickets with `technician_feedback` export cleanly as labeled JSONL/CSV datasets for supervised retraining of drift and cost models.

---

## 5. Exact Mathematical & Domain Formulas (With Worked Examples)

> Unit tests **MUST** assert exact outputs against these worked examples.

### 5.1 PINN Total Composite Loss
$$\mathcal{L}_{\text{total}}(\theta) = \lambda_1 \mathcal{L}_{\text{data}}(\theta) + \lambda_2 \mathcal{L}_{\text{physics}}(\theta) + \lambda_3 \mathcal{L}_{\text{monotonic}}(\theta)$$

Where:
1. **Data Loss (MSE):**
   $$\mathcal{L}_{\text{data}} = \frac{1}{N}\sum_{i=1}^{N}(\hat{y}_i - y_i)^2$$
2. **Thermal Balance Physics Residual:**
   $$\mathcal{L}_{\text{physics}} = \frac{1}{M}\sum_{j=1}^{M}\left|C\frac{d\hat{T}(t_j)}{dt} - \left(P_{\text{loss}}(t_j) - hA(\hat{T}(t_j) - T_{\text{env}})\right)\right|^2$$
3. **Monotonic Wear Constraint (`dD/dt >= 0`):**
   $$\mathcal{L}_{\text{monotonic}} = \frac{1}{M}\sum_{j=1}^{M}\max\left(0, -\frac{d\hat{D}(t_j)}{dt}\right)^2$$

Weights $(\lambda_1, \lambda_2, \lambda_3)$ are dynamically balanced during training via **GradNorm**.

**Worked Example (Unit Test Fixture):**
- Given predictions $\hat{y} = [100, 50]$, ground truth $y = [90, 55]$ → $\mathcal{L}_{\text{data}} = \frac{(10)^2 + (-5)^2}{2} = \frac{125}{2} = 62.5$.
- Given $M=1$, $C = 100\text{ J/K}$, $\frac{d\hat{T}}{dt} = 0.5\text{ K/s}$, $P_{\text{loss}} = 120\text{ W}$, $hA = 2\text{ W/K}$, $\hat{T} = 60^\circ\text{C}$, $T_{\text{env}} = 25^\circ\text{C}$:
  - $C\frac{d\hat{T}}{dt} = 50$
  - $P_{\text{loss}} - hA(\hat{T} - T_{\text{env}}) = 120 - 2(35) = 50$
  - Residual = $50 - 50 = 0 \implies \mathcal{L}_{\text{physics}} = 0.0$.
- Given $M=2$, wear derivatives $\frac{d\hat{D}}{dt} = [0.2, -0.3]$:
  - $\max(0, -0.2)^2 + \max(0, 0.3)^2 = 0 + 0.09 = 0.09 \implies \mathcal{L}_{\text{monotonic}} = \frac{0.09}{2} = 0.045$.
- With $\lambda_1 = 1.0, \lambda_2 = 0.5, \lambda_3 = 2.0$:
  - $\mathcal{L}_{\text{total}} = 1.0(62.5) + 0.5(0.0) + 2.0(0.045) = \mathbf{62.59}$.

### 5.2 NASA PHM Asymmetric RUL Score
Late predictions ($\hat{y}_i > y_i$, i.e., $d_i > 0$) are penalized more heavily than early predictions:
$$S = \sum_{i=1}^{N} s_i, \quad s_i = \begin{cases} e^{-d_i / 13} - 1 & \text{if } d_i < 0 \\ e^{d_i / 10} - 1 & \text{if } d_i \ge 0 \end{cases}, \quad d_i = \hat{y}_i - y_i$$

**Worked Example:**
- Sample 1: $\hat{y}_1 = 40, y_1 = 50 \implies d_1 = -10 \implies e^{10/13} - 1 \approx 1.1581$.
- Sample 2: $\hat{y}_2 = 60, y_2 = 50 \implies d_2 = +10 \implies e^{10/10} - 1 \approx 1.7183$.
- Total $S \approx \mathbf{2.8764}$ (target on C-MAPSS FD001: $S \le 250$).

### 5.3 Vibration RMS & Bearing Fault Frequencies
For a discrete 1 kHz vibration acceleration window $x_1, \dots, x_K$ (in $g$):
$$x_{\text{RMS}} = \sqrt{\frac{1}{K}\sum_{k=1}^{K} x_k^2}$$
**Worked Example:** $x = [3, -4, 0, 5] \implies x_{\text{RMS}} = \sqrt{(9 + 16 + 0 + 25)/4} = \sqrt{12.5} \approx \mathbf{3.5355\ g}$.

### 5.4 Expected Maintenance Cost Optimization (Integer USD Cents)
For candidate maintenance time $t_c$ (before predicted failure distribution $F(t) = 1 - S_{\text{RSF}}(t)$), expected total cost in integer USD cents is:
$$\text{Cost}(t_c) = \text{round\_half\_up}\Big( C_{\text{planned}} + F(t_c) \cdot (C_{\text{downtime\_hr}} \cdot H_{\text{repair}} + C_{\text{emergency\_penalty}}) + C_{\text{early}}(t_c) \Big)$$
where:
- $C_{\text{planned}} = \text{spare\_part\_cost\_cents} + \text{planned\_labor\_cost\_cents}$
- $C_{\text{early}}(t_c) = \left\lfloor \text{spare\_part\_cost\_cents} \cdot \frac{\max(0, \text{predicted\_rul} - t_c)}{L_{\text{rated}}} \right\rfloor$ (opportunity cost of unused part life)
- Optimal window $t^* = \arg\min_{t_c \in [0, \text{horizon}]} \text{Cost}(t_c)$.

**Worked Example:**
- $C_{\text{part}} = 100000$ ($1,000.00), $C_{\text{labor}} = 20000$ ($200.00), $C_{\text{downtime\_hr}} = 500000$ ($5,000.00/hr), $H_{\text{repair}} = 4$, $C_{\text{penalty}} = 0$, $L_{\text{rated}} = 200$, $\text{predicted\_rul} = 50$.
- Candidate $t_c = 30$ with $F(30) = 0.05$:
  - $C_{\text{planned}} = 120000$
  - Failure risk term = $0.05 \times 2000000 = 100000$
  - Early replacement waste = $\lfloor 100000 \times (50 - 30) / 200 \rfloor = 10000$
  - $\text{Cost}(30) = 120000 + 100000 + 10000 = \mathbf{230000\text{ cents}}$ ($2,300.00).

### 5.5 Benchmark Accuracy Targets
| Module | Metric | Baseline | PhysioTwin Target |
| :--- | :--- | :--- | :--- |
| PINN + TFT (C-MAPSS FD001) | RMSE (Cycles) | 14.5–16.5 | ≤ 11.5–13.0 |
| RUL Asymmetric Score (FD001) | NASA PHM Score | 350–450 | ≤ 250 |
| Bearing FFT Classifier (CWRU) | Macro F1 | 94–96% | ≥ 98.0% |
| PatchCore Visual (MVTec AD) | Image-level AUROC | 88–92% | ≥ 97.5% |
| Sensor Drift (ADWIN/KS) | False Positive Rate (FPR) | 12–18% | ≤ 3.0% |
| GraphRAG Maintenance Agent | Faithfulness (RAGAS) | 70–78% | ≥ 90.0% |
| Telemetry → 3D Panel | End-to-End Latency (p95) | — | ≤ 500 ms |
| Agentic AI Report Generation | Async Latency (p95) | — | ≤ 8 s |

---

## 6. Reference Datasets
| Dataset | Purpose | Location / Acquisition | License Note |
| :--- | :--- | :--- | :--- |
| NASA C-MAPSS (`FD001`–`FD004`) | PINN & TFT RUL training/benchmark | Downloaded to `data/raw/cmapss/` | Public Domain (NASA Open Data) |
| CWRU Bearing Dataset | FFT vibration fault classification | `engineering.case.edu/bearingdatacenter` (`.mat` files) | Academic / Research Open |
| FEMTO / PRONOSTIA (IEEE PHM 2012) | Bearing degradation & ODE physics | Figshare / GitHub mirrors (~400 MB) | Public Challenge Data |
| MVTec AD | PatchCore visual anomaly benchmark | Official `mvtec.com` download (~4.9–5.2 GB, form approval) | **CC BY-NC-SA 4.0 (Non-Commercial Only — see INV-09)** |
| Plant / ESP32 Live Telemetry | Hardware demo, drift test, E2E | `ESP32 + MPU6050 + DS18B20 + INA219` via TLS MQTT | Proprietary Plant Data |
