# PhysioTwin — Standardized Error Catalog

Every REST endpoint in `apps/api` and internal endpoint in `services/ai-engine` **MUST** return errors conforming to the envelope below. Raw stack traces, SQL errors, secret values, or internal hostnames MUST NEVER be leaked to clients.

---

## 1. Standard Error Envelope Schema

```json
{
  "error": {
    "code": "TICKET_INVALID_TRANSITION",
    "message": "Field technicians cannot close a ticket directly; submit feedback to move it to IN_REVIEW.",
    "httpStatus": 409,
    "requestId": "req_01JF9X3K2M8N7P6Q5R4S3T2U1V",
    "timestamp": "2026-12-19T12:45:00.000Z",
    "details": [
      {
        "field": "status",
        "issue": "Transition OPEN -> CLOSED is forbidden for role FIELD_TECHNICIAN"
      }
    ]
  }
}
```

- `details` is optional (omitted or `[]` when not field-specific).
- `requestId` matches the `X-Request-Id` response header and structured server log entry.

---

## 2. Categorized Error Registry

### 2.1 Authentication & Authorization (`AUTH_*`, `RBAC_*`)
| Error Code | HTTP | User-Facing Message (English) | Trigger / Recovery |
| :--- | :---: | :--- | :--- |
| `AUTH_INVALID_CREDENTIALS` | 401 | Invalid email or password. | Wrong email/password (constant-time Argon2id check; identical message prevents user enumeration). |
| `AUTH_TOKEN_EXPIRED` | 401 | Your session has expired. Please refresh or sign in again. | Expired JWT access token; client calls `POST /api/v1/auth/refresh`. |
| `AUTH_TOKEN_INVALID` | 401 | Authentication token is invalid or revoked. | Malformed, wrong-signature, or revoked JWT/refresh token; clears cookie and redirects to login. |
| `AUTH_REFRESH_REUSED` | 401 | Session revoked due to suspicious token reuse. Please sign in again. | Refresh token rotation detected replay; invalidates entire user token family. |
| `AUTH_ACCOUNT_DISABLED` | 403 | This account has been disabled. Contact a system administrator. | User `is_active = false`. |
| `AUTH_RATE_LIMITED` | 429 | Too many authentication attempts. Please try again later. | Exceeded brute-force limit (5 attempts / 60 s per IP + email). |
| `RBAC_FORBIDDEN` | 403 | You do not have permission to perform this action. | Authenticated user lacks required `UserRole`. |
| `INTERNAL_SERVICE_UNAUTHORIZED` | 401 | Unauthorized internal service request. | Missing or invalid `X-Internal-Service-Key` on `services/ai-engine`. |

### 2.2 Validation & Generic (`VALIDATION_*`, `SYSTEM_*`)
| Error Code | HTTP | User-Facing Message (English) | Trigger / Recovery |
| :--- | :---: | :--- | :--- |
| `VALIDATION_FAILED` | 400 | Request validation failed. Check the highlighted fields. | Zod / Pydantic boundary validation failure. |
| `RESOURCE_NOT_FOUND` | 404 | The requested resource was not found. | Entity ID does not exist. |
| `CONFLICT_DUPLICATE` | 409 | A resource with the same unique identifier already exists. | Unique constraint violation (e.g., email, machine `code`, MQTT topic). |
| `RATE_LIMIT_EXCEEDED` | 429 | Rate limit exceeded. Slow down and retry after a moment. | Global/endpoint rate limiter triggered (`Retry-After` header included). |
| `UPLOAD_FILE_TOO_LARGE` | 413 | Uploaded file exceeds the maximum allowed size. | Exceeds cap (`.glb` ≤ 50 MB, PDF ≤ 50 MB, image ≤ 10 MB). |
| `UPLOAD_UNSUPPORTED_MIME` | 415 | Unsupported file format. | Magic-byte MIME verification failed (not genuine PDF/JPEG/PNG/GLB). |
| `SYSTEM_INTERNAL_ERROR` | 500 | An unexpected internal error occurred. Quote the request ID to support. | Unhandled server exception (details logged internally only). |

### 2.3 Machines, Telemetry & IoT (`MACHINE_*`, `TELEMETRY_*`)
| Error Code | HTTP | User-Facing Message (English) | Trigger / Recovery |
| :--- | :---: | :--- | :--- |
| `MACHINE_NOT_FOUND` | 404 | Machine not found. | Invalid `machine_id`. |
| `MACHINE_PHYSICAL_PARAMS_INVALID` | 400 | Physical parameters violate thermodynamic or mechanical bounds. | e.g., `thermal_capacity_j_per_k <= 0` or `heat_transfer_ha_w_per_k <= 0`. |
| `MACHINE_GLB_MISSING` | 404 | No 3D Digital Twin model is attached to this machine. | Attempted signed URL fetch when `glb_storage_key` is null. |
| `COMPONENT_MESH_DUPLICATE` | 409 | Component mesh node name already exists for this machine. | Duplicate `(machine_id, mesh_node_name)`. |
| `TELEMETRY_OUT_OF_RANGE` | 422 | Sensor reading values fall outside physically valid bounds. | e.g., `temp_c < -50` or `> 500`, `current_a < 0`, `NaN`/`Infinity`. |
| `TELEMETRY_DUPLICATE_FRAME` | 409 | Duplicate sensor reading timestamp for this machine. | Duplicate `(time, machine_id)` composite key (idempotent skip in MQTT). |
| `PRODUCTION_LINE_HAS_MACHINES` | 409 | Cannot delete a production line that still contains assigned machines. | Reassign or archive machines first (`ON DELETE RESTRICT`). |

### 2.4 AI Inference, PatchCore & Drift (`AI_*`, `VISUAL_*`)
| Error Code | HTTP | User-Facing Message (English) | Trigger / Recovery |
| :--- | :---: | :--- | :--- |
| `AI_ENGINE_UNAVAILABLE` | 503 | AI inference service is temporarily unavailable. | `services/ai-engine` timeout or circuit breaker open. |
| `AI_MODEL_NOT_ACTIVE` | 503 | No active trained model is registered for this machine and model family. | Trigger training or activate a valid `model_version`. |
| `AI_INSUFFICIENT_WINDOW` | 422 | Not enough telemetry history to compute a reliable prediction. | Fewer than required sliding-window readings available. |
| `AI_PHYSICS_CONSTRAINT_VIOLATION` | 422 | Prediction exceeded maximum allowed physics residual safety limit. | Diagnostic rejection flag during strict model validation. |
| `VISUAL_INSPECTION_FAILED` | 502 | Visual anomaly inference failed on the supplied frame. | Corrupt image payload or PatchCore runtime error. |
| `VISUAL_MODEL_MISSING` | 503 | PatchCore model artifact is not loaded for this machine. | Upload/train healthy baseline images and activate `PATCHCORE_VISUAL`. |

### 2.5 Maintenance Tickets & Alerts (`TICKET_*`, `ALERT_*`)
| Error Code | HTTP | User-Facing Message (English) | Trigger / Recovery |
| :--- | :---: | :--- | :--- |
| `TICKET_NOT_FOUND` | 404 | Maintenance ticket not found. | Invalid `ticket_id`. |
| `TICKET_INVALID_TRANSITION` | 409 | This status transition is not allowed for the current ticket state or your role. | Violates `TicketStatus` FSM or INV-06 two-step closure rule. |
| `TICKET_FEEDBACK_REQUIRED` | 400 | Technician feedback type and resolution notes are required before submitting for review. | Missing `technician_feedback` / `feedback_notes` on `IN_PROGRESS -> IN_REVIEW`. |
| `TICKET_REASON_REQUIRED` | 400 | A reason is required to reject or cancel a ticket. | Missing reason on `IN_REVIEW -> IN_PROGRESS` or `-> CANCELLED`. |
| `TICKET_TERMINAL_STATE` | 409 | Closed or cancelled tickets cannot be modified. | Attempted update on `CLOSED` or `CANCELLED` ticket. |
| `ALERT_ALREADY_ACKNOWLEDGED` | 409 | This alert has already been acknowledged. | Duplicate acknowledge attempt. |

### 2.6 Knowledge Graph, GraphRAG & LLM (`GRAPHRAG_*`, `LLM_*`)
| Error Code | HTTP | User-Facing Message (English) | Trigger / Recovery |
| :--- | :---: | :--- | :--- |
| `DOCUMENT_NOT_FOUND` | 404 | Knowledge document not found. | Invalid `document_id`. |
| `DOCUMENT_INDEXING_IN_PROGRESS` | 409 | Document is currently being indexed into the knowledge graph. | Duplicate re-index request while status is `INDEXING`. |
| `GRAPHRAG_NO_CONTEXT` | 422 | No relevant maintenance manual procedures were found for this machine symptom. | Neo4j returned 0 matching `:ProcedureStep` nodes (prevents hallucination per INV-08). |
| `GRAPHRAG_DB_UNAVAILABLE` | 503 | Knowledge graph database is temporarily unreachable. | Neo4j connectivity failure. |
| `LLM_PROVIDER_TIMEOUT` | 504 | AI agent report generation timed out. Retrying via fallback provider. | Exceeded configured timeout (Gemini primary -> Ollama fallback exhausted). |
| `LLM_PROVIDER_UNAVAILABLE` | 503 | No configured LLM provider is currently available. | Both Gemini API and Ollama are down/unconfigured. |
| `RETRAINING_ALREADY_RUNNING` | 409 | A retraining job for this model family is already in progress. | Concurrent retraining lock conflict. |
