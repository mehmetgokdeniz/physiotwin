<div align="center">

<img src="./docs/assets/hero-banner.jpg" alt="PhysioTwin — 3D Dijital İkiz ve Kestirimci Bakım Platformu" width="100%" />

# PhysioTwin

**Fizik-Tabanlı 3D Dijital İkiz ve Kestirimci Bakım Platformu**  
*Physics-Informed 3D Digital Twin & Predictive Maintenance Platform*

**[English](./README.md)** · **[Türkçe](./README.tr.md)**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7%20strict-3178C6?logo=typescript&logoColor=white)](./tsconfig.base.json)
[![Python](https://img.shields.io/badge/Python-3.12%20mypy%20strict-3776AB?logo=python&logoColor=white)](./services/ai-engine/pyproject.toml)
[![React](https://img.shields.io/badge/React-18%20%2B%20R3F%203D-61DAFB?logo=react&logoColor=0B0F17)](./apps/web/package.json)
[![NestJS](https://img.shields.io/badge/NestJS-10%20API-E0234E?logo=nestjs&logoColor=white)](./apps/api/package.json)
[![FastAPI](https://img.shields.io/badge/FastAPI-AI%20Engine-009688?logo=fastapi&logoColor=white)](./services/ai-engine/src/main.py)
[![TimescaleDB](https://img.shields.io/badge/TimescaleDB-PG16-FDB515?logo=postgresql&logoColor=0B0F17)](./docs/04_DATABASE_SCHEMA.md)
[![Neo4j](https://img.shields.io/badge/Neo4j-5%20GraphRAG-4581C3?logo=neo4j&logoColor=white)](./infra/neo4j/init.cypher)
[![Testler](https://img.shields.io/badge/Birim%20Testler-68%2F68%20ba%C5%9Far%C4%B1l%C4%B1-10B981)](./docs/qa/TEST_FORGE_REPORT.md)
[![SAST](https://img.shields.io/badge/Statik%20SAST-100%2F100-10B981)](./docs/qa/TEST_FORGE_REPORT.md)
[![Dil](https://img.shields.io/badge/Aray%C3%BCz-TR%20%7C%20EN-3B82F6)](./apps/web/src/i18n/messages.ts)

</div>

---

## Proje Özeti

**PhysioTwin**, endüstriyel makinelerin (elektrik motoru, rulman, pompa, türbin) **ne zaman**, **nerede** ve **neden** arızalanacağını önceden tahmin eden, etkileşimli **X-Ray 3D Dijital İkiz** ile görselleştiren ve bakım onay sürecini uçtan uca yöneten kurumsal seviyede bir **Kestirimci Bakım Platformu**dur:

- **Gerçek Zamanlı IoT Telemetri & Sinyal İşleme:** `ESP32` / `NASA C-MAPSS` MQTT akışı → `Mosquitto` → `NestJS` → `FastAPI` FFT frekans analizi (`BPFO`/`BPFI` rulman kusurları) → `TimescaleDB` hipertablosu → canlı `Socket.IO` yayını.
- **Fizik-Tabanlı AI & Sensör Sapma Bastırma:** Termal ODE fizik denkleminden sapma kontrolü (`PINN`), güven aralıklı kalan ömür (**RUL**) tahmini, `TFT` dikkat ağırlıkları, `SHAP` risk sürücüleri ve tek sensör sapmasında sahte kritik alarmı engelleyen **`INV-05`** kuralı (kırmızı yerine **mor `#8B5CF6`**).
- **Etkileşimli X-Ray 3D Dijital İkiz (`React Three Fiber`):** 12 soğutma kanatçıklı gövde ve bakır sargılı `stator`, 10 bilyalı `drive_end_bearing`, dönen fanlı `rotor_shaft`; **en riskli parçaya otomatik yumuşak zoom**, **X-Ray şeffaf gövde** ve **Parçalara Ayır (Exploded View)** modu.
- **PatchCore Görsel Yüzey Muayenesi:** Magic-byte doğrulamalı RGB/termal görüntü yükleme, anomali ısı haritalarının özel `MinIO` bucket'ında tutulup 300 saniyelik imzalı URL ile sunulması (`INV-09`).
- **Maliyet Optimizasyonu (`INV-01`):** Tüm parasal hesapların tam sayı USD cent (`BIGINT`) olarak tutulup plansız arıza vs planlı bakım eğrisinin **USD / TRY / EUR** olarak gösterilmesi.
- **Uydurmasız GraphRAG & İki Adımlı Bilet Yönetişimi (`INV-06`, `INV-08`):** `Neo4j` bilgi grafında eşleşen kılavuz adımı yoksa yapay zeka uydurma yerine `INSUFFICIENT_MANUAL_CONTEXT` döndürür. Teknisyen bileti doğrudan kapatamaz (`IN_REVIEW` → mühendis/admin onayıyla `CLOSED`).
- **Çift Tema & Çift Dil Arayüz:** Koyu (varsayılan) / Açık tema, her ekranda **`TR | EN`** dil değiştirici, WCAG AA durum rozetleri, sıkı RBAC ve değiştirilemez `Audit Log`.

---

## Görsel Vitrin

### 3D Dijital İkiz — X-Ray İç Odak & Patlatılmış Motor *(temsili konsept görsel)*
<img src="./docs/assets/digital-twin-xray.jpg" alt="PhysioTwin 3D Elektrik Motoru X-Ray Odak Konsepti" width="100%" />

> Canlı uygulamada (`/machines/:id/twin`) **`Arızalı Parçaya Zoom`** butonuna basıldığında sistem `componentRiskJson` içindeki en yüksek riskli parçayı seçer, kanatçıklı stator gövdesini saydam (**X-Ray**) yapar ve kamerayı içerideki **bakır sargılara**, **10 bilyalı ön rulmana** ve **dönen rotor miline** yumuşakça odaklar.

### Derin Tanı, FFT, SHAP & PatchCore Isı Haritası *(örnek analitik mozaik)*
<img src="./docs/assets/analytics-showcase.jpg" alt="PhysioTwin Analitik — Trendler, FFT, SHAP ve PatchCore Isı Haritası" width="100%" />

> *Sol üst:* Uyarı/kritik eşikli sıcaklık ve titreşim RMS trendleri. *Sağ üst:* Rulman arıza tepelerini (`BPFO`/`BPFI`) yakalayan FFT frekans spektrumu. *Sol alt:* `SHAP` risk katkı sürücüleri. *Sağ alt:* `PatchCore` yüzey anomalisi segmentasyon ısı haritası (`INV-09`).

### ESP32 Uç Telemetri Düğümü *(donanım illüstrasyonu)*
<img src="./docs/assets/esp32-sensor-node.jpg" alt="12V DC Motora Bağlı ESP32 Sensör Kiti" width="100%" />

### Canlı Web Arayüzü — Güvenli Giriş (`SCR-01`, Koyu Tema)
<p align="center">
  <img src="./docs/assets/ui-login-dark.png" alt="PhysioTwin Canlı Giriş Ekranı" width="760" />
</p>

> *Not:* Yukarıdaki giriş ekranı görüntüsü doğrudan çalışan `http://localhost:5173/login` arayüzünden alınmıştır. 3D X-Ray, analitik mozaik ve ESP32 görselleri dokümantasyon için üretilmiş temsili görsellerdir.

---

## Sistem Mimarisi (UML Bileşen / Akış)

```mermaid
flowchart LR
  subgraph Edge["Uç / Simülasyon Katmanı"]
    ESP["ESP32 DevKit V1<br/>(MPU6050 · DS18B20 · INA219)"]
    SIM["NASA C-MAPSS<br/>MQTT Simülatörü"]
  end

  subgraph Broker["Veri Alımı"]
    MQ["Eclipse Mosquitto 2<br/>(ACL · Auth · Prod TLS 1.3)"]
  end

  subgraph Core["Çekirdek Platform"]
    API["NestJS 10 Core API<br/>(REST · RBAC · Socket.IO)"]
    AI["FastAPI AI Engine<br/>(FFT · PINN · Drift · PatchCore · GraphRAG)"]
    WEB["React 18 + R3F 3D Twin<br/>(TR/EN · Koyu/Açık · ECharts)"]
  end

  subgraph Data["Özel Veri Katmanı"]
    TS[("TimescaleDB PG16<br/>Hypertable + İlişkisel")]
    N4[("Neo4j 5<br/>Bilgi Grafı")]
    RD[("Redis 7<br/>Önbellek / Kuyruk")]
    S3[("MinIO S3<br/>Private Bucket'lar")]
  end

  ESP -->|"MQTT QoS 1"| MQ
  SIM -->|"MQTT QoS 1"| MQ
  MQ -->|"Subscribe"| API
  API <-->|"X-Internal-Service-Key"| AI
  API <--> TS
  API <--> RD
  API <-->|"300sn İmzalı URL"| S3
  AI <--> N4
  AI <--> S3
  API <-->|"REST + Socket.IO /realtime"| WEB
```

---

## UML Sınıf / Domain Modeli

```mermaid
classDiagram
  class ProductionLine {
    +UUID id
    +String code
    +String name
  }

  class Machine {
    +UUID id
    +String code
    +MachineModelType modelType
    +String mqttTopicKey
    +MachineStatus status
    +BigInt downtimeCostCents
    +BigInt sparePartCostCents
    +BigInt plannedLaborCostCents
  }

  class Component {
    +UUID id
    +String name
    +String meshNodeName
    +String componentType
  }

  class SensorReading {
    +DateTime time
    +Float tempC
    +Float vibX
    +Float vibY
    +Float vibZ
    +Float vibRmsG
    +Float fftPeakHz
    +Float currentA
    +QualityFlag qualityFlag
  }

  class Prediction {
    +UUID id
    +Float predictedRul
    +Float physicsResidual
    +DriftFlag driftFlag
    +Float riskScore
    +Json componentRiskJson
    +Json tftAttentionJson
    +Json shapJson
    +BigInt optimalTotalCostCents
  }

  class VisualInspection {
    +UUID id
    +String sourceImageKey
    +String heatmapMaskKey
    +Float visualAnomalyScore
    +Boolean isAnomaly
  }

  class Alert {
    +UUID id
    +AlertSeverity severity
    +String alertType
    +String message
    +DateTime acknowledgedAt
  }

  class MaintenanceTicket {
    +UUID id
    +TicketStatus status
    +AlertSeverity severity
    +String rootCauseKey
    +String checklistMarkdown
    +TechnicianFeedbackType feedback
  }

  class User {
    +UUID id
    +String email
    +UserRole role
    +Boolean isActive
  }

  class AuditLog {
    +UUID id
    +String action
    +String entityType
    +DateTime createdAt
  }

  ProductionLine "1" --> "*" Machine
  Machine "1" --> "*" Component
  Machine "1" --> "*" SensorReading
  Machine "1" --> "*" Prediction
  Machine "1" --> "*" VisualInspection
  Machine "1" --> "*" Alert
  Machine "1" --> "*" MaintenanceTicket
  User "1" --> "*" MaintenanceTicket : atanan / onaylayan
  User "1" --> "*" AuditLog
```

---

## UML Sıra Diyagramı — Canlı Telemetriden X-Ray 3D Tanıya

```mermaid
sequenceDiagram
  autonumber
  participant E as ESP32 / Simülatör
  participant M as Mosquitto Broker
  participant A as NestJS Core API
  participant P as FastAPI AI Engine
  participant D as TimescaleDB
  participant W as React + R3F 3D Twin

  E->>M: physiotwin/{topic}/telemetry yayınla (sıcaklık, vib_x/y/z, akım)
  M->>A: Mesajı ilet (QoS 1)
  A->>P: POST /internal/v1/signal/fft (X-Internal-Service-Key)
  P-->>A: vib_rms_g, fft_peak_hz (BPFO/BPFI), bearing_fault_class
  A->>D: INSERT sensor_readings (append-only hypertable)
  A->>W: Socket.IO /realtime push (gecikme ms)
  Note over W: Canlı ECharts güncellenir ve 3D motor döner
  A->>P: POST /internal/v1/predict (PINN ODE + KS Drift + RUL + Maliyet)
  P-->>A: predictedRul, componentRiskJson, SHAP, TFT, optimalCostCents
  A->>D: INSERT predictions + alerts (eşik aşıldıysa)
  W->>W: Stator / rulman / rotor renklendir ve X-Ray zoom yap
```

---

## UML Durum Makineleri

### Bakım Bileti İki Adımlı Kapatma (`INV-06`)

```mermaid
stateDiagram-v2
  [*] --> OPEN : Uyarı / Manuel Oluşturma
  OPEN --> IN_PROGRESS : Teknisyen üzerine alır
  IN_PROGRESS --> IN_REVIEW : Geri bildirim (TRUE_FAULT / FALSE_ALARM / SENSOR_DRIFT)
  IN_REVIEW --> CLOSED : Mühendis / Admin onaylar
  IN_REVIEW --> IN_PROGRESS : İnceleme reddi (gerekçe zorunlu)
  OPEN --> CANCELLED : Mühendis / Admin iptal eder
  IN_PROGRESS --> CANCELLED : Mühendis / Admin iptal eder
  CLOSED --> [*]
  CANCELLED --> [*]
```

### Makine Sağlığı & Sensör Sapması Bastırma (`INV-05`)

```mermaid
stateDiagram-v2
  [*] --> HEALTHY
  HEALTHY --> SENSOR_DRIFT : Tek kanal KS sapması (mor, kritik değil)
  SENSOR_DRIFT --> HEALTHY : Sensör kalibre edildi / stabil
  HEALTHY --> WARNING : Korelasyonlu bozulma veya RUL <= 40
  WARNING --> CRITICAL : RUL <= 15 veya çoklu kritik aşım
  CRITICAL --> MAINTENANCE : Bilet alındı
  WARNING --> MAINTENANCE : Planlı optimum bakım
  MAINTENANCE --> HEALTHY : Doğrulanmış kapatma
  HEALTHY --> OFFLINE : 10sn üzeri veri yok
  OFFLINE --> HEALTHY : Heartbeat geri geldi
```

---

## Neo4j GraphRAG Bilgi Grafı Şeması (`INV-08`)

```mermaid
flowchart LR
  MM[":MachineModel"] --> C[":Component"]
  C --> S[":Symptom"]
  S --> R[":RootCause"]
  R --> PS[":ProcedureStep"]
  DOC[":KnowledgeDocument (MinIO PDF)"] -.->|"sayfa ve bölüm kaynağı"| PS
```

Neo4j eşleşen `:ProcedureStep` düğümü bulamadığında LangGraph iş akışı **halüsinasyon üretmeyi reddeder** ve açıkça `INSUFFICIENT_MANUAL_CONTEXT` döndürür.

---

## Temel Matematiksel Model

- **Termal ODE Artık Hatası (`PINN`):**
  $$C \frac{dT}{dt} = I^2 R - h A (T - T_{\text{amb}})$$
- **Beklenen Maliyet Optimizasyonu (`INV-01`, tam sayı USD cent):**
  $$E[\text{TotalCost}(t)] = P_{\text{fail}}(t) \cdot C_{\text{downtime}} + (1 - P_{\text{fail}}(t)) \cdot C_{\text{planned}}$$
- **Rulman Karakteristik Arıza Frekansları:** FFT titreşim penceresinden `BPFO` / `BPFI` tepe frekansı çıkarımı (`services/ai-engine/src/signal/fft.py`).

---

## 9 Küresel Değişmez Kural (`INV-01`–`INV-09`)

| ID | Kural |
| :--- | :--- |
| **`INV-01`** | Tüm parasal değerler yalnızca işaretli tam sayı USD cent (`BIGINT` / `BigInt` / `int`) olarak tutulur. |
| **`INV-02`** | İstemci hiçbir zaman yetkili RUL, fizik sapması, drift bayrağı veya maliyet hesaplamaz. |
| **`INV-03`** | Tüm zaman damgaları ISO-8601 UTC (`Z`) formatında saklanır ve iletilir. |
| **`INV-04`** | `predicted_rul >= 0` sunucu tarafında sınırlandırılır. |
| **`INV-05`** | Tek kanal `SUSPECTED_SENSOR_DRIFT` **mor (`#8B5CF6`)** görünür ve mekanik `CRITICAL` alarmına yükselmez. |
| **`INV-06`** | İki adımlı kapatma: `FIELD_TECHNICIAN` yalnızca `IN_REVIEW` yapar; `MAINTENANCE_ENGINEER` / `SYSTEM_ADMIN` `CLOSED` onaylar. |
| **`INV-07`** | `sensor_readings`, `predictions` ve `audit_log` tabloları yalnızca eklenebilir (*append-only*). |
| **`INV-08`** | Kılavuz yoksa `INSUFFICIENT_MANUAL_CONTEXT` üretilir; markdown `rehype-sanitize` ile güvenli render edilir. |
| **`INV-09`** | `MVTec AD` ağırlıkları/verisi yalnızca ticari olmayan (`CC BY-NC-SA 4.0`) kullanım içindir. |

---

## Donanım Prototipi (`ESP32` Parça Listesi)

İlgili kodlar: [firmware/esp32/src/main.cpp](./firmware/esp32/src/main.cpp) ve [firmware/esp32/platformio.ini](./firmware/esp32/platformio.ini).

| Parça | Görevi | Bağlantı |
| :--- | :--- | :--- |
| **`ESP32 DevKit V1`** | Wi-Fi + MQTT uç düğüm | USB besleme |
| **`MPU6050`** | 3 eksen titreşim / ivme | `SDA → GPIO 21`, `SCL → GPIO 22`, `3.3V`, `GND` |
| **`DS18B20` + `4.7kΩ`** | Motor / rulman yüzey sıcaklığı | `DATA → GPIO 4` (`4.7kΩ` pull-up → `3.3V`) |
| **`INA219`** | Düşük voltaj DC akım (~3.2A'ya kadar) | Paylaşımlı I2C (`0x40`), motor `+` hattına seri |

> **Güvenlik Uyarısı:** `INA219` modülünü **asla** 220V/380V şebeke AC motorlarına bağlamayın; AC için temassız akım trafosu (`SCT-013`) kullanın.

---

## Depo Yapısı

```text
├── apps/
│   ├── api/                 # NestJS 10 REST API, Prisma ORM, Socket.IO, MQTT Consumer
│   └── web/                 # React 18, Vite, Tailwind, R3F 3D Twin, ECharts, TR/EN i18n
├── packages/
│   └── shared/              # Ortak Zod şemaları, enum'lar, DTO'lar, hata kataloğu
├── services/
│   ├── ai-engine/           # FastAPI (mypy --strict), FFT, PINN, Drift, PatchCore, GraphRAG
│   └── simulator/           # Deterministik NASA C-MAPSS FD001 MQTT simülatörü
├── firmware/
│   └── esp32/               # PlatformIO ESP32 DevKit V1 firmware iskeleti
├── infra/
│   ├── docker/              # Dev ve sıkılaştırılmış prod Dockerfile + Compose dosyaları
│   ├── mosquitto/           # Broker ayarları (prod TLS 1.3; passwd/acl git-ignored)
│   ├── neo4j/               # GraphRAG kısıtları ve indeksleri
│   └── scripts/             # verify.ps1, verify.sh, init-minio-buckets.mjs, backup-db.sh
└── docs/                    # 14 SpecForge dokümanı, ADR, QA raporu ve görseller
```

---

## Hızlı Başlangıç (Yerel Kurulum)

> **Güvenlik Notu:** `.env`, `infra/mosquitto/passwd`, `infra/mosquitto/acl`, sertifikalar ve `data/raw/` veri setleri `.gitignore` ile dışarıda tutulur. **Gerçek şifreleri asla Git'e yüklemeyin.**

1. **Ortam şablonunu kopyalayın ve güçlü rastgele anahtarlar girin:**
   ```bash
   cp .env.example .env
   # Tüm CHANGE_ME_* değerlerini güçlü rastgele anahtarlarla değiştirin
   ```
   *(Bilgisayarınızda `5432`, `6379` veya `9000/9001` portları doluysa `.env` içinde `POSTGRES_HOST_PORT`, `REDIS_HOST_PORT`, `MINIO_API_HOST_PORT`, `MINIO_CONSOLE_HOST_PORT` tanımlayabilirsiniz.)*

2. **Docker servislerini başlatın ve özel MinIO bucket'larını oluşturun:**
   ```bash
   docker compose --env-file .env -f infra/docker/docker-compose.yml up -d
   node infra/scripts/init-minio-buckets.mjs
   ```

3. **TimescaleDB migrasyonlarını ve seed verisini uygulayın:**
   ```bash
   npm install
   npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma
   npx tsx apps/api/prisma/seed.ts
   ```

4. **Servisleri başlatın:**
   ```bash
   # Terminal 1 — Python AI Engine (port 8000)
   cd services/ai-engine && uvicorn src.main:app --host 127.0.0.1 --port 8000

   # Terminal 2 — NestJS Core API (port 3000)
   npm run start --workspace=@physiotwin/api

   # Terminal 3 — React + 3D Twin Web UI (port 5173)
   npm run dev --workspace=@physiotwin/web

   # Terminal 4 — NASA C-MAPSS MQTT Simülatörü
   python services/simulator/simulator.py
   ```

5. **`http://localhost:5173`** adresini açın ve kendi `.env` dosyanızdaki `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` değerleriyle giriş yapın.

Detaylı Windows PowerShell adımları için: [docs/LOCAL_DEMO_GUIDE.md](./docs/LOCAL_DEMO_GUIDE.md).

---

## Doğrulama & Kalite Kapısı

```powershell
# Windows
.\infra\scripts\verify.ps1

# Linux / macOS
./infra/scripts/verify.sh
```

| Kontrol | Sonuç |
| :--- | :--- |
| TypeScript (`shared`, `api`, `web`) | `strict` — **0 hata** |
| ESLint (`no-explicit-any`) | **0 hata, 0 uyarı** |
| Python `ruff` & `mypy --strict` | **27 kaynak dosya temiz** |
| Birim Testler (`Vitest` + `pytest`) | **68 / 68 başarılı** (`shared` 4, `api` 31, `web` 13, `ai-engine` 20) |
| Statik Güvenlik Taraması | **100 / 100** (`195 dosya`, `P0–P3: 0`) |

Detaylı denetim ve bağımlılık takibi: [docs/qa/TEST_FORGE_REPORT.md](./docs/qa/TEST_FORGE_REPORT.md).

---

## Dokümantasyon Dizini

| Doküman | Amaç |
| :--- | :--- |
| [docs/01_PRD.md](./docs/01_PRD.md) | Ürün gereksinimleri, `INV-01`–`INV-09`, formüller |
| [docs/02_TRD_TECHNICAL_SPEC.md](./docs/02_TRD_TECHNICAL_SPEC.md) | Mimari, REST/MQTT/WS kontratları ve ortam matrisi |
| [docs/03_APPFLOW.md](./docs/03_APPFLOW.md) | Ekranlar (`SCR-01`–`SCR-13`), Mermaid FSM ve akışlar |
| [docs/04_DATABASE_SCHEMA.md](./docs/04_DATABASE_SCHEMA.md) | TimescaleDB DDL ve Neo4j Cypher şeması |
| [docs/05_UI_UX_DESIGN.md](./docs/05_UI_UX_DESIGN.md) | Çift tema tasarım token'ları ve 3D İkiz kuralları |
| [docs/09_RBAC_PERMISSIONS.md](./docs/09_RBAC_PERMISSIONS.md) | Rol izin matrisi ve IDOR önleme kuralları |
| [docs/PROD_CONFIG.md](./docs/PROD_CONFIG.md) | Üretim güvenliği, yedekleme ve lisans kontrol listesi |
| [docs/adr/0001-stack-and-architecture.md](./docs/adr/0001-stack-and-architecture.md) | Mimari Karar Kaydı (ADR) |

---

## Veri Seti Atfı & Lisans Bildirimi

- Kıyas veri setleri (`NASA C-MAPSS`, `CWRU`, `FEMTO/PRONOSTIA`) `.gitignore` (`data/raw/`) ile Git dışındadır.
- **`MVTec AD`** değerlendirme desteği **`CC BY-NC-SA 4.0`** lisansı gereği kesinlikle **ticari olmayan** kullanım içindir (`INV-09`). Ticari kurulumdan önce benchmark ağırlıklarını kendi saha görüntülerinizle değiştirin.
