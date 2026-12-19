# PhysioTwin — Yerel Canlı Demo Çalıştırma Rehberi

Bu rehber, **Docker Compose** (TimescaleDB, Neo4j, Redis, Mosquitto, MinIO), **Python AI Engine (FastAPI)**, **Core API (NestJS)**, **Web 3D Digital Twin (React + Three.js)** ve **NASA C-MAPSS MQTT Simülatörü**nü yerel Windows ortamınızda uçtan uca başlatmak için hazırlanmıştır.

> **Ön Kontrol:** Yerel `.env` dosyası güvenli rastgele (CSPRNG) anahtarlarla oluşturuldu ve `.gitignore` kapsamındadır (Git'e asla commit etmeyin). Demo hesap şifrelerinizi kendi terminalinizde `.env` içinden (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_DEMO_PASSWORD`) okuyabilirsiniz.

---

## 1. Docker Desktop'ı Başlatın & Altyapıyı Ayağa Kaldırın

1. **Docker Desktop** uygulamasını açın ve motorun hazır olmasını (`docker info`) bekleyin.
2. Ardından aşağıdaki komutlarla 5 altyapı servisini başlatın:

```powershell
docker compose --env-file .env -f infra/docker/docker-compose.yml up -d
docker compose -f infra/docker/docker-compose.yml ps
```

*(Opsiyonel: Mosquitto kullanıcı/şifresini `.env`'deki `MQTT_USERNAME`/`MQTT_PASSWORD` ile tanımlamak için)*:
```powershell
# Linux/container içinde passwd dosyası oluşturma:
docker exec -it physiotwin-mosquitto mosquitto_passwd -c -b /mosquitto/config/passwd physiotwin_api "<.env_MQTT_PASSWORD>"
```
> Not: `infra/mosquitto/mosquitto.conf` içinde `password_file` satırını açıp konteyneri yeniden başlatın.

---

## 2. Veritabanı Migrasyonlarını & Seed Verisini Uygulayın

```powershell
# .env değişkenlerini mevcut PowerShell oturumuna yükle
Get-Content .env | Where-Object { $_ -match '=' -and -not $_.StartsWith('#') } | ForEach-Object {
  $k, $v = $_ -split '=', 2
  [Environment]::SetEnvironmentVariable($k.Trim(), $v.Trim(), 'Process')
}

# TimescaleDB migrasyonlarını çalıştır
npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma

# Varsayılan 4 eşik profili + admin + dev demo hesapları + ESP32-DC-RIG makinesi
npx ts-node apps/api/prisma/seed.ts
```

---

## 3. Uygulama Servislerini Ayrı Terminallerde Başlatın

### Terminal A — Python AI Engine (`http://127.0.0.1:8000`)
```powershell
Get-Content .env | Where-Object { $_ -match '=' -and -not $_.StartsWith('#') } | ForEach-Object {
  $k, $v = $_ -split '=', 2; [Environment]::SetEnvironmentVariable($k.Trim(), $v.Trim(), 'Process')
}
Set-Location services/ai-engine
.\.venv\Scripts\python.exe -m uvicorn src.main:app --host 127.0.0.1 --port 8000 --reload
```

### Terminal B — Core API NestJS (`http://127.0.0.1:3000`)
```powershell
Get-Content .env | Where-Object { $_ -match '=' -and -not $_.StartsWith('#') } | ForEach-Object {
  $k, $v = $_ -split '=', 2; [Environment]::SetEnvironmentVariable($k.Trim(), $v.Trim(), 'Process')
}
npm run start --workspace=@physiotwin/api
```

### Terminal C — React + Three.js 3D Digital Twin (`http://localhost:5173`)
```powershell
npm run dev --workspace=@physiotwin/web
```

### Terminal D — NASA C-MAPSS FD001 MQTT Simülatörü (`10 Hz`)
```powershell
$env:MQTT_HOST="127.0.0.1"
$env:MQTT_PORT="1883"
$env:SIM_MQTT_TOPIC_KEY="esp32_dc_rig"
$env:SIM_RATE_HZ="10"
services\ai-engine\.venv\Scripts\python.exe services\simulator\simulator.py
```

---

## 4. Canlı Demo Akışı

1. Tarayıcıda **`http://localhost:5173`** adresini açın.
2. `.env` dosyasındaki **`SEED_ADMIN_EMAIL`** ve **`SEED_ADMIN_PASSWORD`** ile giriş yapın.
3. Üst çubuktan **Dark / Light** tema geçişini ve **USD / TRY / EUR** para birimi dönüşümünü deneyin.
4. **Fleet Command Center (`/`):** `ESP32-DC-RIG` kartından **3D Twin**, **Analytics** ve **Visual** ekranlarına geçin:
   - **3D Twin (`/machines/:id/twin`):** `stator`, `drive_end_bearing` veya `rotor_shaft` parçalarına tıklayın; **Exploded View** butonunu deneyin.
   - **Deep Diagnostics (`/machines/:id/analytics`):** Sıcaklık/titreşim grafikleri, TFT dikkat ağırlıkları ve SHAP risk sürücülerini inceleyin.
   - **PatchCore Visual (`/machines/:id/visual`):** Herhangi bir PNG/JPEG yükleyip ısı haritası maskesini ve saydamlık kaydırıcısını test edin.
   - **Tickets (`/tickets`):** İki adımlı bilet kapatma (`OPEN` → `IN_PROGRESS` → `IN_REVIEW` → `CLOSED`, `INV-06`) akışını deneyin.

## 5. Yerel Servis Portları Özeti

| Servis | Adres | Not |
| :--- | :--- | :--- |
| Web UI (3D Digital Twin) | `http://localhost:5173` | Tarayıcı arayüzü |
| Core API (NestJS) | `http://127.0.0.1:3000/api/v1/health` | REST + Socket.IO `/realtime` |
| Python AI Engine (FastAPI) | `http://127.0.0.1:8000/health` | Dahili API (`X-Internal-Service-Key`) |
| TimescaleDB (PostgreSQL 16) | `127.0.0.1:5432` | Hypertable & ilişkisel DB |
| Neo4j Browser | `http://127.0.0.1:7474` | GraphRAG bilgi grafı (`bolt://127.0.0.1:7687`) |
| MinIO Console | `http://127.0.0.1:9001` | Private S3 buckets (`9000`) |
| Mosquitto MQTT | `127.0.0.1:1883` | Yerel dev (prod'da TLS 1.3 `8883`) |
| Redis | `127.0.0.1:6379` | Kuyruk / önbellek |
