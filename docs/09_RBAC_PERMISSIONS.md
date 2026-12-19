# PhysioTwin — RBAC Roles & Permissions Matrix

> **Enforcement Law:** Every API endpoint, WebSocket subscription, and storage presigned-URL request MUST enforce authorization server-side via NestJS `RolesGuard` + explicit ownership checks. Hiding buttons in the React UI is **never** a security boundary.

---

## 1. Roles Hierarchy & Authentication States

| State / Role | Description | Session Type |
| :--- | :--- | :--- |
| `ANONYMOUS` | Unauthenticated client. Can only hit login, health check, and refresh endpoints. | None |
| `FIELD_TECHNICIAN` | Floor operator executing repairs, inspecting 3D twins, submitting `technician_feedback`. | JWT Access (15m) + HttpOnly Refresh Cookie (7d) |
| `MAINTENANCE_ENGINEER` | Fleet manager analyzing RUL/costs/SHAP, scheduling windows, approving/closing tickets. Inherits read access of `FIELD_TECHNICIAN`. | JWT Access (15m) + HttpOnly Refresh Cookie (7d) |
| `SYSTEM_ADMIN` | Full platform governance: user/RBAC admin, machine/3D asset onboarding, PDF manual ingestion, thresholds, retraining. | JWT Access (15m) + HttpOnly Refresh Cookie (7d) |
| `EDGE_DEVICE` (non-human) | ESP32/PLC node authenticating solely to **Mosquitto MQTT Broker** via TLS 1.3 + per-device credentials & topic ACL. Zero REST API access. | MQTT TLS Client Auth |
| `INTERNAL_SERVICE` (non-human) | `apps/api` ↔ `services/ai-engine` private network calls only. | `X-Internal-Service-Key` |

---

## 2. Exhaustive CRUD & Action Permission Matrix

| Resource / Action | `ANONYMOUS` | `FIELD_TECHNICIAN` | `MAINTENANCE_ENGINEER` | `SYSTEM_ADMIN` |
| :--- | :---: | :---: | :---: | :---: |
| **Auth** | | | | |
| Login / Refresh / Logout | ✅ | ✅ | ✅ | ✅ |
| Read Own Profile (`/auth/me`) | ❌ | ✅ | ✅ | ✅ |
| **Users & Roles** | | | | |
| List / Read Users | ❌ | ❌ | ✅ Read Only (names/ids for assignment) | ✅ |
| Create / Update / Disable Users & Assign Roles | ❌ | ❌ | ❌ | ✅ |
| **Production Lines & Machines** | | | | |
| List / Read Lines, Machines, Components, `.glb` signed URL | ❌ | ✅ | ✅ | ✅ |
| Create / Update / Archive Lines & Machines | ❌ | ❌ | ❌ | ✅ |
| Upload `.glb` 3D Model & Edit `physical_params` | ❌ | ❌ | ❌ | ✅ |
| **Telemetry & Predictions (Append-Only)** | | | | |
| Read Live & Historical `sensor_readings` | ❌ | ✅ | ✅ | ✅ |
| Subscribe to WebSocket Machine Streams | ❌ | ✅ | ✅ | ✅ |
| Read `predictions`, TFT Attention, SHAP, Survival Curve | ❌ | ✅ (alert summary + component risk) | ✅ Full Analytics & Costs | ✅ Full Analytics & Costs |
| Trigger On-Demand Inference | ❌ | ❌ | ✅ | ✅ |
| Update / Delete `sensor_readings` or `predictions` | ❌ | ❌ | ❌ | ❌ (Immutable per INV-07) |
| **Visual Inspections (PatchCore)** | | | | |
| Read Visual Inspection History & Heatmap signed URL | ❌ | ✅ | ✅ | ✅ |
| Submit Manual Camera Frame Inspection | ❌ | ✅ | ✅ | ✅ |
| Configure RTSP Stream URL | ❌ | ❌ | ❌ | ✅ |
| **Alerts & Threshold Profiles** | | | | |
| List / Read `alerts` | ❌ | ✅ | ✅ | ✅ |
| Acknowledge `alerts` | ❌ | ✅ | ✅ | ✅ |
| Read `threshold_profile` | ❌ | ✅ | ✅ | ✅ |
| Create / Update `threshold_profile` | ❌ | ❌ | ❌ | ✅ |
| **Maintenance Tickets** | | | | |
| List / Read `maintenance_ticket` | ❌ | ✅ Assigned or Unassigned `OPEN` | ✅ All | ✅ All |
| Create Manual `maintenance_ticket` | ❌ | ❌ | ✅ | ✅ |
| Trigger On-Demand Agentic AI Checklist | ❌ | ❌ | ✅ | ✅ |
| Claim `OPEN` → `IN_PROGRESS` | ❌ | ✅ Own Claim | ✅ | ✅ |
| Submit Feedback (`IN_PROGRESS` → `IN_REVIEW`) | ❌ | ✅ Assigned Only | ✅ | ✅ |
| Approve / Close (`IN_REVIEW` → `CLOSED`) | ❌ | ❌ (Forbidden per INV-06) | ✅ | ✅ |
| Reject Review (`IN_REVIEW` → `IN_PROGRESS`) | ❌ | ❌ | ✅ | ✅ |
| Cancel Ticket (`→ CANCELLED`) | ❌ | ❌ | ✅ | ✅ |
| Export Feedback Dataset (JSONL/CSV) | ❌ | ❌ | ✅ | ✅ |
| **Knowledge Documents (GraphRAG)** | | | | |
| List / Read Document Metadata & Download Signed URL | ❌ | ✅ | ✅ | ✅ |
| Upload PDF Manual / Trigger Re-Index / Delete | ❌ | ❌ | ❌ | ✅ |
| **AI Model Registry & Retraining** | | | | |
| List `model_version` & Evaluation Metrics | ❌ | ❌ | ✅ | ✅ |
| Trigger Retraining / Promote Active Model | ❌ | ❌ | ❌ | ✅ |
| **Audit Logs** | | | | |
| Read `audit_log` | ❌ | ❌ | ❌ | ✅ |
| Update / Delete `audit_log` | ❌ | ❌ | ❌ | ❌ (Immutable per INV-07) |

---

## 3. Field-Level Visibility & Anti-IDOR / BOLA Rules

1. **Technician Cost Redaction:** For `FIELD_TECHNICIAN`, API responses strip sensitive financial cost fields (`downtime_cost_cents`, `spare_part_cost_cents`, `planned_labor_cost_cents`, `expected_failure_cost_cents`) unless explicitly granted `MAINTENANCE_ENGINEER` or `SYSTEM_ADMIN` role.
2. **Ticket Ownership Check (Anti-IDOR):** When a `FIELD_TECHNICIAN` calls `PATCH /api/v1/tickets/:id/submit-review` or `GET /api/v1/tickets/:id`, the service asserts `ticket.assigned_to_user_id === currentUser.id || ticket.status === 'OPEN'`; otherwise returns `403 RBAC_FORBIDDEN`.
3. **Self-Modification Protection:** A `SYSTEM_ADMIN` cannot disable or demote their own account if they are the last active `SYSTEM_ADMIN` (prevents lockout).
4. **Password Hash & Secrets Redaction:** `password_hash`, `rtsp_password`, refresh token hashes, and MinIO internal keys are stripped at the repository projection/DTO mapper layer and never serialized into any HTTP response or log.
5. **MQTT Topic Isolation (Mosquitto ACL):** Each `EDGE_DEVICE` certificate/username `esp32_{machine_id}` has publish-only ACL restricted strictly to `physiotwin/{machine_id}/telemetry` and `physiotwin/{machine_id}/heartbeat`. Wildcard publish (`#` or `+`) is denied.
6. **Presigned URL Security:** All `.glb` models, PDF manuals, and PatchCore heatmap masks live in **private** MinIO buckets. API endpoints return presigned GET URLs with **TTL = 300 seconds (5 min)** after verifying the caller's JWT and role.
