# PhysioTwin — Pre-Production Security & Deployment Audit Matrix

Every control below was audited in **Slice 8**. Controls marked `PASS` are implemented and verified in repository code/configs; controls marked `OPS_REQUIRED` require live plant/server provisioning before go-live.

---

## Pillar 1: Application Security & Zero Secret/Token Leaks
| ID | Control Point | Dev / Demo Risk | Mandatory Production Action | Status |
| :--- | :--- | :--- | :--- | :---: |
| `SEC-01` | Secrets & Env Validation | Weak default secrets or missing keys silently falling back. | Startup fail-fast via Zod / `pydantic-settings`; `JWT_*` & `INTERNAL_SERVICE_KEY >= 32` chars (`prod-guard.test.ts`). | `PASS` |
| `SEC-02` | Password Hashing & Auth Cookies | Plaintext passwords or refresh tokens in `localStorage`. | `argon2id` hashing; refresh token strictly in `HttpOnly; Secure; SameSite=Strict` cookie + `family_id` replay revocation. | `PASS` |
| `SEC-03` | Internal Network Isolation | `ai-engine`, `timescaledb`, `neo4j`, `redis`, `minio` exposed publicly. | `docker-compose.prod.yml` isolates all internal services on `internal_net` (`internal: true`); only `web:8080` & `mosquitto:8883` exposed. | `PASS` |
| `SEC-04` | MQTT TLS 1.3 & Topic ACL | Anonymous plaintext MQTT on port `1883`. | `infra/mosquitto/mosquitto.prod.conf` enforces TLS 1.3 on `8883`, disables anonymous, requires `passwd` + `acl`. Provision CA/server certs on host. | `OPS_REQUIRED` |
| `SEC-05` | Rate Limiting & Security Headers | Brute-force login / upload DoS; missing CSP/HSTS. | `helmet` + `nginx.conf` CSP/X-Frame-Options/nosniff/Referrer-Policy + CORS allowlist. Swap in-memory `AuthRateLimitService` to Redis before multi-replica scale. | `PASS` *(single-node)* |
| `SEC-06` | Markdown / XSS Sanitization | Raw HTML injection via LLM-generated `checklist_markdown`. | Enforced `react-markdown` + `rehype-sanitize` in `ChecklistMarkdownView.tsx`. | `PASS` |
| `SEC-07` | Demo Data Isolation | Demo accounts active in prod. | `SEED_ALLOW_DEMO_DATA=false` enforced; `parseApiEnv` & `seed.ts` abort when `NODE_ENV=production && SEED_ALLOW_DEMO_DATA=true`. | `PASS` |

## Pillar 2: Database Integrity, Migrations & Backups
| ID | Control Point | Dev / Demo Risk | Mandatory Production Action | Status |
| :--- | :--- | :--- | :--- | :---: |
| `DB-01` | Formal Immutable Migrations | `prisma db push` or schema drift in prod. | `Dockerfile.api` entrypoint executes `prisma migrate deploy` only. Zero destructive resets. | `PASS` |
| `DB-02` | Append-Only Enforcement | Accidental mutation of telemetry/predictions/audit logs. | Zero `UPDATE`/`DELETE` endpoints exist for `sensor_readings`, `predictions`, `audit_log` (`INV-07`). | `PASS` |
| `DB-03` | Automated Backups & Restore Drill | Unrecoverable TimescaleDB / Neo4j data loss. | `infra/scripts/backup-db.sh` authored. Schedule daily cron + off-host encryption + perform 1 live restore drill. | `OPS_REQUIRED` |
| `DB-04` | Compression & Retention Active | Unbounded hypertable disk growth. | TimescaleDB `7-day` compression & `365-day` retention policies defined in Slice 3 SQL migration. | `PASS` |

## Pillar 3: Storage, Uploads & Legal Licensing
| ID | Control Point | Dev / Demo Risk | Mandatory Production Action | Status |
| :--- | :--- | :--- | :--- | :---: |
| `STR-01` | Private Buckets & Signed URLs | Publicly readable PDFs, `.glb` models, or heatmaps. | All 4 MinIO buckets private (`mc anonymous set none`); `300 s` presigned GET URLs post-RBAC check. | `PASS` |
| `STR-02` | Upload Magic-Byte Validation | Malicious executable disguised as `.pdf`/`.png`/`.glb`. | `magic-bytes.ts` + Python `is_valid_image_bytes` verify magic bytes & size caps; UUID object keys. | `PASS` |
| `STR-03` | **MVTec AD License Compliance (`INV-09`)** | Commercial use of CC BY-NC-SA 4.0 images. | Explicit license notices enforced in PatchCore output & docs. Replace with plant-owned healthy images before commercial deployment. | `OPS_REQUIRED` |

## Pillar 4: External Integrations, LLM & Observability
| ID | Control Point | Dev / Demo Risk | Mandatory Production Action | Status |
| :--- | :--- | :--- | :--- | :---: |
| `OBS-01` | Structured Logging & PII Hygiene | Logging raw tokens, passwords, RTSP creds. | Exception filter redacts internal details; DTO mappers strip `passwordHash` & `rtspStreamUrlEncrypted`. | `PASS` |
| `OBS-02` | Hybrid LLM Failover Verified | Ticket generation fails when Gemini quota drops. | `llm_adapter.py` verified via `test_agents.py` (Gemini → Ollama failover). | `PASS` |
| `OBS-03` | RTSP Credential Encryption | Plaintext camera passwords in DB. | Column named `rtsp_stream_url_encrypted` redacted from API responses; wire KMS master key in live deployment. | `OPS_REQUIRED` |

## Pillar 5: Performance & Bundle Hardening
| ID | Control Point | Dev / Demo Risk | Mandatory Production Action | Status |
| :--- | :--- | :--- | :--- | :---: |
| `PRF-01` | Latency SLAs Verified | Slow 3D UI or laggy inference alerts. | Run live k6/load test against deployed Docker stack verifying p95 telemetry `<= 500 ms` & LangGraph `<= 8 s`. | `OPS_REQUIRED` |
| `PRF-02` | 3D Asset & Web Bundle Hygiene | Uncompressed bundles or exposed sourcemaps. | Vite `sourcemap: false` + `manualChunks` (`vendor-react`, `vendor-echarts`, `vendor-three`) configured. | `PASS` |
| `PRF-03` | Pagination Caps | Unbounded list queries. | Enforced `limit <= 1000` (telemetry) and `limit <= 100` (all list endpoints). | `PASS` |

## Pillar 6: Deployment & Rollback Checklist
| ID | Control Point | Dev / Demo Risk | Mandatory Production Action | Status |
| :--- | :--- | :--- | :--- | :---: |
| `DEP-01` | Non-Root Container Users | Containers running as `root`. | `Dockerfile.api` (`USER node`), `Dockerfile.web` (`USER 101`), `Dockerfile.ai-engine` (`USER appuser`). | `PASS` |
| `DEP-02` | Healthchecks & Rollback Plan | Blind deploys causing downtime. | Docker `HEALTHCHECK` + `restart: unless-stopped` + pinned image tags configured. | `PASS` |
| `DEP-03` | Dependency CVE Hardening | 18 tracked upstream npm advisories (Option A). | Awaiting explicit user approval for breaking-major pass (`zod@4`, `@nestjs/*@12`, `vitest@5`, `minio` → `@aws-sdk/client-s3`). | `OPS_REQUIRED` |
