# Yazılım Gereksinim Belirtimi (SRS)

## Proje Adı: PhysioTwin — Fizik Destekli Sinir Ağı (PINN) + IoT/Görüntü Füzyonlu Kestirimci Bakım ve Endüstriyel Dijital İkiz Platformu

**Belge Sürümü:** 1.0\
**Standart Referansı:** ISO/IEC/IEEE 29148\
**Hedef Alan:** Endüstri 4.0, Kestirimci Bakım (PdM), Fizik Destekli Derin Öğrenme (PINN), Agentic AI, IoT & Dijital İkiz

---

## 1. Giriş (Introduction)

### 1.1 Amaç

Bu belge, endüstriyel makinelerin (elektrik motorları, rulmanlar, pompalar, türbinler vb.) sağlık durumunu gerçek zamanlı izleyen, fizik kurallarına aykırı tahminler üretmeyen **Fizik Destekli Sinir Ağları (PINN)**, çok kanallı zaman serisi modelleri (**TFT**), görsel anomali tespiti (**PatchCore**), hayatta kalma analizi (**Survival ML**) ve **GraphRAG destekli otonom bakım ajanı** bileşenlerini tek bir 3D Dijital İkiz platformunda birleştiren **PhysioTwin** sisteminin tüm fonksiyonel, fonksiyonel olmayan, donanımsal ve algoritmik gereksinimlerini tanımlar.

### 1.2 Proje Ne Yapar ve Ne İşe Yarar? (Problem Tanımı ve Kapsam)

Geleneksel sanayi tesislerinde bakım iki verimsiz yöntemle yapılır:

1. **Reaktif Bakım:** Makine bozulduktan sonra tamir edilir (yüksek plansız duruş maliyeti).
2. **Periyodik Bakım:** Makine sağlamsa bile belirli aralıklarla parça değiştirilir (gereksiz yedek parça israfı).

Mevcut yapay zeka tabanlı kestirimci bakım sistemleri ise 3 büyük sorun yaşar:

* **Veri Kıtlığı:** Gerçek fabrikalarda makineler nadir bozulduğu için arıza verisi çok azdır; standart derin öğrenme modelleri (LSTM, CNN) az veriyle ezberleme (overfitting) yapar.
* **Fiziksel Tutarsızlık:** Saf veri odaklı modeller, sıcaklık artarken sürtünmenin azaldığı gibi fizik kanunlarına aykırı tahminler üretebilir.
* **Yorumlanamayan Alarmlar:** Sistem sadece *"Anomali Skoru: 0.91"* der; sahadaki teknisyen ne yapacağını, hangi kılavuza bakacağını ve sensörün mü yoksa makinenin mi bozulduğunu anlayamaz.

**PhysioTwin'in Çözümü:**

* Fiziksel diferansiyel denklemleri (ısı transferi, mekanik titreşim sönümlemesi) doğrudan sinir ağının kayıp fonksiyonuna gömerek **çok az veriyle bile fiziksel olarak tutarlı Kalan Faydalı Ömür (RUL)** tahmini yapar.
* Makine arızası ile **kalibrasyonu kaymış bozuk sensörü (Sensor Drift)** birbirinden ayırır.
* Makinenin teknik PDF kılavuzlarını ve geçmiş arıza kayıtlarını **GraphRAG + Multi-Agent** yapısıyla tarayarak teknisyene doğrudan adım adım **bakım reçetesi** üretir.
* Tüm bu verileri tarayıcı üzerinde çalışan **3D Dijital İkiz** modeli üzerinde canlı ısı ve titreşim haritası olarak görselleştirir.

### 1.3 Kısaltmalar ve Terimler

* **PINN:** Physics-Informed Neural Network (Fizik Destekli Sinir Ağı)
* **RUL:** Remaining Useful Life (Kalan Faydalı Ömür)
* **TFT:** Temporal Fusion Transformer (Zamansal Füzyon Dönüştürücüsü)
* **XAI:** Explainable Artificial Intelligence (Açıklanabilir Yapay Zeka)
* **GraphRAG:** Bilgi Grafı Destekli Erişim Artırmalı Üretim (Graph Retrieval-Augmented Generation)
* **MQTT:** Message Queuing Telemetry Transport (Hafif IoT Mesajlaşma Protokolü)
* **Drift:** Sensör veya veri dağılımının zamanla kayması

---

## 2. Genel Tanım ve Sistem Mimarisi

### 2.1 Üç Katmanlı Hibrit Zeka Mimarisi

```text
[IoT Sensörler / Kamera] ──(MQTT / RTSP)──► [Veri Toplama & TimescaleDB]
                                                      │
         ┌────────────────────────────────────────────┼───────────────────────────────────────────┐
         ▼                                            ▼                                           ▼
[KATMAN 1: DERİN ÖĞRENME (DL)]            [KATMAN 2: MAKİNE ÖĞRENMESİ (ML)]          [KATMAN 3: AGENTIC AI]
• PINN (Fizik Kısıtlı RUL)                • ADWIN / KS-Test (Sensör Drift)           • LangGraph Orkestrasyon
• TFT (Çoklu Sensör Dikkat)               • Random Survival Forest (Bakım Zamanı)    • GraphRAG (Neo4j + PDF Kılavuz)
• PatchCore (Görsel Anomali)              • LightGBM + SHAP (Maliyet Optimizasyonu)  • Eylem Planı & Rapor Üretimi
         │                                            │                                           │
         └────────────────────────────────────────────┼───────────────────────────────────────────┘
                                                      ▼
                            [Ana Backend: Spring Boot + PostgreSQL + WebSocket]
                                                      │
                                                      ▼
                           [İstemci: React + Three.js 3D Dijital İkiz Paneli]
```

### 2.2 Kullanıcı Rolleri

1. **Saha Teknisyeni:** Canlı alarmları görür, 3D modelde ısınan/titreyen parçayı inceler, AI bakım asistanının ürettiği adım adım tamir reçetesini uygular ve işlem sonunda geri bildirim (gerçek arıza / yanlış alarm) girer.
2. **Bakım Mühendisi / Yönetici:** Filodaki tüm makinelerin RUL tahminlerini, maliyet-risk matrisini, bakım takvimini ve model performans metriklerini izler.
3. **Sistem / AI Yöneticisi:** Yeni makine 3D modelleri (`.glb`/`.gltf`), teknik PDF kılavuzları yükler, sensör eşiklerini ve model yeniden eğitim (retraining) süreçlerini yönetir.

---

## 3. Fonksiyonel Gereksinimler (Functional Requirements)

### FR-01: IoT Veri Toplama ve Ön İşleme Hattı

* **FR-01.1:** Sistem, ESP32/Arduino düğümlerinden veya endüstriyel PLC simülatörlerinden MQTT protokolü üzerinden saniyede en az $10 \text{ Hz}$ (titreşim için FFT özetli $1 \text{ kHz}$ pencereleme) hızında sıcaklık, titreşim (3 eksen ivmeölçer), akım ve gaz/nem verilerini almalıdır.
* **FR-01.2:** Gelen ham veriler doğrulanmalı, eksik değerler zaman serisi interpolasyonu ile doldurulmalı ve **TimescaleDB** hiper-tablolarına (hypertables) yazılmalıdır.
* **FR-01.3:** Titreşim sinyalleri üzerinde gerçek zamanlı **Hızlı Fourier Dönüşümü (FFT)** uygulanarak baskın frekans bileşenleri ve RMS (Root Mean Square) enerji değerleri çıkarılmalıdır.

### FR-02: Derin Öğrenme (DL) Analiz Motoru

* **FR-02.1 (PINN RUL Tahmini):** Sistem, sensör verilerini ve makinenin fiziksel aşınma/ısı denklemlerini kullanarak her makine için saat/döngü bazında **Kalan Faydalı Ömür (RUL)** tahmini üretmelidir.
* **FR-02.2 (TFT Çoklu Sensör Yorumlama):** Temporal Fusion Transformer modeli, RUL düşüşüne hangi sensörün ve hangi geçmiş zaman penceresinin yüzde kaç etki ettiğini dikkat (attention) ağırlıkları olarak döndürmelidir.
* **FR-02.3 (Görsel Anomali - PatchCore):** Opsiyonel RGB/Termal kamera akışından alınan kareler, yalnızca sağlıklı makine görüntüleriyle eğitilmiş PatchCore modelinden geçirilerek yüzey çatlağı, yağ sızıntısı veya aşırı ısınma bölgeleri ısı haritası (segmentation mask) olarak işaretlenmelidir.

### FR-03: Makine Öğrenmesi (ML) Karar ve Drift Katmanı

* **FR-03.1 (Sensör Drift vs. Gerçek Arıza Ayrımı):** Sistem, **ADWIN** ve **Kolmogorov-Smirnov (KS)** testlerini kullanarak tek bir sensörde fiziksel korelasyon olmadan oluşan ani sapmaları *"Sensör Kalibrasyon Hatası"* olarak etiketlemeli, yanlış makine durdurmalarını önlemelidir.
* **FR-03.2 (Bakım Penceresi Optimizasyonu):** Random Survival Forest ve LightGBM modelleri; PINN'den gelen RUL tahminini, yedek parça tedarik süresini ve plansız duruş maliyetini birleştirerek en ekonomik bakım tarihini önermelidir.
* **FR-03.3 (Açıklanabilirlik - SHAP):** Her risk skoru için SHAP değerleri hesaplanıp arayüzde insan tarafından okunabilir grafikle sunulmalıdır.

### FR-04: Agentic AI ve GraphRAG Bakım Asistanı

* **FR-04.1 (Bilgi Grafı Oluşturma):** Sisteme yüklenen makine bakım kılavuzları (PDF), parça listeleri ve geçmiş arıza logları parçalanarak (chunking) **Neo4j** üzerinde `Makine -> Bileşen -> Semptom -> Kök Neden -> Çözüm Adımı` ilişkileriyle bilgi grafına dönüştürülmelidir.
* **FR-04.2 (Çoklu Ajan Orkestrasyonu - LangGraph):** Kritik bir anomali tetiklendiğinde;
  * *Teşhis Ajanı:* PINN, TFT ve PatchCore çıktılarını birleştirerek kök neden hipotezi kurar.
  * *Kılavuz Ajanı:* GraphRAG üzerinden ilgili makinenin tam sayfa/bölüm referanslı bakım prosedürünü çeker.
  * *Planlama Ajanı:* Teknisyene gerekli alet listesi, güvenlik uyarıları ve adım adım kontrol listesi (checklist) içeren yapılandırılmış JSON/Markdown raporu sunar.

### FR-05: 3D Dijital İkiz ve Yönetim Paneli

* **FR-05.1:** Web arayüzü, makinenin 3D modelini (**Three.js / React Three Fiber**) tarayıcıda akıcı ($60 \text{ FPS}$) şekilde göstermelidir.
* **FR-05.2:** WebSocket üzerinden gelen canlı sıcaklık ve titreşim değerlerine göre 3D modeldeki ilgili alt bileşenlerin (ör. rulman, stator) rengi yeşilden kırmızıya dinamik olarak değişmeli ve tıklanınca bileşenin canlı grafikleri açılmalıdır.

---

## 4. Fonksiyonel Olmayan Gereksinimler (Non-Functional Requirements)

* **Performans (Gecikme):** Sensör verisinin sisteme girip ML/DL anomali skorunun üretilmesi ve WebSocket ile 3D panele yansıması toplamda $\le 500 \text{ ms}$ olmalıdır. Agentic AI rapor üretimi ise asenkron çalışmalı ve $\le 8 \text{ saniye}$ içinde tamamlanmalıdır.
* **Fiziksel Tutarlılık:** PINN modelinin tahmin ettiği sıcaklık/aşınma eğrileri, termodinamik ve mekanik sınır koşullarını (ör. negatif aşınma veya enerjinin korunumuna aykırı sıçrama) %99 oranında ihlal etmemelidir.
* **Güvenlik:** MQTT haberleşmesi TLS 1.3 ile şifrelenmeli; REST API ve WebSocket uç noktaları JWT (JSON Web Token) ve Rol Tabanlı Erişim Kontrolü (RBAC) ile korunmalıdır.
* **Ölçeklenebilirlik:** Mikroservis mimarisi Docker Compose / Kubernetes üzerinde konteynerize edilmeli, her makine düğümü yatayda yeni bir MQTT topic'i olarak sisteme kod değiştirmeden eklenebilmelidir.

---

## 5. Matematiksel Modelleme, Veri Setleri ve Beklenen Doğruluk

### 5.1 PINN Matematiksel Formülasyonu

Standart bir sinir ağı yalnızca veri kaybını ($\mathcal{L}_{\text{data}}$) minimize eder. PhysioTwin'deki PINN mimarisi, toplam kayıp fonksiyonunu 3 bileşenden oluşturur:

$$
\mathcal{L}_{\text{total}}(\theta) = \lambda_1 \mathcal{L}_{\text{data}}(\theta) + \lambda_2 \mathcal{L}_{\text{physics}}(\theta) + \lambda_3 \mathcal{L}_{\text{monotonic}}(\theta)
$$

* **Veri Kaybı ($\mathcal{L}_{\text{data}}$):** Gerçek sensör/RUL ölçümleri ile model tahmini arasındaki hata:

  $$
  \mathcal{L}_{\text{data}} = \frac{1}{N} \sum_{i=1}^{N} \left( \hat{y}(t_i; \theta) - y_i \right)^2
  $$
* **Fiziksel Artık Kaybı ($\mathcal{L}_{\text{physics}}$):** Örneğin bir rulman veya motordaki ısı transferi ve mekanik aşınma (Paris-Erdogan / termal denge) diferansiyel denkleminin ihlal cezası:

  $$
  \mathcal{L}_{\text{physics}} = \frac{1}{M} \sum_{j=1}^{M} \left| C \frac{d\hat{T}(t_j)}{dt} - \left( P_{\text{loss}}(t_j) - h A (\hat{T}(t_j) - T_{\text{env}}) \right) \right|^2
  $$

  *(Burada $C$ ısıl kapasite, $P_{\text{loss}}$ sürtünme/elektriksel güç kaybı, $h A$ ısı transfer katsayısı, $T_{\text{env}}$ ortam sıcaklığıdır.)*
* **Monotoniklik / Aşınma Kısıtı ($\mathcal{L}_{\text{monotonic}}$):** Bakım yapılmadığı sürece fiziksel aşınma ($D(t)$) zamanla azalamaz ($\frac{dD}{dt} \ge 0$):

  $$
  \mathcal{L}_{\text{monotonic}} = \frac{1}{M} \sum_{j=1}^{M} \max\left(0, -\frac{d\hat{D}(t_j)}{dt}\right)^2
  $$

Ağırlık katsayıları ($\lambda_1, \lambda_2, \lambda_3$), eğitim sırasında gradyan dengesizliğini önlemek için **Adaptive Loss Weighting (GradNorm)** yöntemiyle dinamik olarak güncellenir.

### 5.2 Kullanılacak Açık Veri Setleri

| Veri Seti | Kullanım Amacı | Veri İçeriği ve Boyutu | Erişim Kaynağı |
| --- | --- | --- | --- |
| **NASA C-MAPSS (FD001–FD004)** | PINN & TFT ile Kalan Faydalı Ömür (RUL) eğitimi | 21 sensör kanalı, 3 çalışma koşulu, yüzlerce motorun sıfırdan arızaya kadar tam yaşam döngüsü | NASA Open Data Portal / Kaggle |
| **CWRU Bearing Dataset** | FFT + Titreşim tabanlı rulman arıza sınıflandırması | $12 \text{ kHz}$ ve $48 \text{ kHz}$ örnekleme hızlı normal, iç bilezik, dış bilezik ve bilya arızalı ivmeölçer verileri | Case Western Reserve University |
| **FEMTO / PRONOSTIA** | Rulman degradasyon eğrisi ve fiziksel aşınma modellemesi | Hızlandırılmış ömür testlerinden elde edilen yatay/dikey titreşim ve sıcaklık zaman serileri | IEEE PHM Data Challenge |
| **MVTec AD** | PatchCore görsel anomali tespiti | Endüstriyel metal yüzeyler, kablolar, dişliler için yüksek çözünürlüklü sağlıklı ve kusurlu görüntüler | MVTec Software |
| **Kendi IoT Prototip Verisi** | Canlı demo, drift testi ve uçtan uca entegrasyon | ESP32 + MPU6050 + DS18B20 üzerinden toplanan canlı motor/fan titreşim ve sıcaklık akışı | Yerel Donanım Düğümü |

### 5.3 Beklenen Doğruluk ve Performans Metrikleri (Literatür Kıyaslamalı Hedefler)

| Modül / Görev | Değerlendirme Metriği | Standart Baseline (LSTM/CNN) | PhysioTwin Hedef Performansı |
| --- | --- | --- | --- |
| **PINN + TFT (NASA C-MAPSS FD001 RUL)** | RMSE (Döngü / Cycle) | $14.5 - 16.5$ | $\le 11.5 - 13.0$ (Az veride %20–30 daha düşük hata) |
| **RUL Asimetrik Skor (NASA PHM Score)** | Geç tahmin cezalı skor | $350 - 450$ | $\le 250$ |
| **CWRU Titreşim Arıza Sınıflandırma** | Macro F1-Skoru | $\%94 - \%96$ | $\ge \%98.0$ |
| **PatchCore Görsel Anomali (MVTec AD)** | Image-level AUROC | $\%88 - \%92$ (Autoencoder) | $\ge \%97.5$ |
| **Sensör Drift Tespiti (ADWIN/KS)** | Yanlış Alarm Oranı (FPR) | $\%12 - \%18$ | $\le \%3.0$ |
| **GraphRAG Bakım Ajanı** | Sadakat (Faithfulness / RAGAS) | $\%70 - \%78$ (Standart RAG) | $\ge \%90.0$ (Kılavuz referanslı, halüsinasyonsuz) |

---

## 6. Gereken Donanım, Yazılım ve Teknoloji Yığını

### 6.1 Yazılım ve Kütüphane Yığını

* **AI / DL / ML Servisi (Python 3.11+):**
  * Çerçeveler: `PyTorch`, `DeepXDE` (veya saf PyTorch Autograd ile PINN), `PyTorch Forecasting` (TFT), `anomalib` (PatchCore), `Scikit-learn`, `LightGBM`, `scikit-survival`, `SHAP`, `River` (Online Drift).
  * Agentic AI: `LangGraph`, `LangChain`, `Neo4j GraphRAG`, LLM olarak `Gemini API` / `OpenAI API` veya lokal gizlilik için `Ollama (Llama 3.1 / Qwen 2.5)`.
  * API Sunucusu: `FastAPI`, `Uvicorn`, `Pydantic`.
* **Ana Backend ve Mesajlaşma:**
  * `Java Spring Boot 3.x` (veya `Node.js/NestJS`) — İş mantığı, kullanıcı yönetimi, alarm kuralları, WebSocket sunucusu.
  * `Eclipse Mosquitto` — MQTT Broker.
* **Veritabanları:**
  * `TimescaleDB` (PostgreSQL eklentisi) — Yüksek hızlı sensör zaman serileri.
  * `PostgreSQL` — Makine envanteri, kullanıcılar, bakım kayıtları.
  * `Neo4j` — Teknik kılavuz ve arıza ilişkileri Bilgi Grafı (GraphRAG).
* **Frontend (3D Dijital İkiz):**
  * `React 18+` (TypeScript), `Tailwind CSS`, `Three.js` / `React Three Fiber`, `Recharts` veya `Apache ECharts` (canlı sensör grafikleri).
* **DevOps:** `Docker`, `Docker Compose`, `GitHub Actions`.

### 6.2 Fiziksel IoT Prototip Donanım Listesi (Opsiyonel Canlı Demo İçin)

Gerçek bir sanayi motoru yerine masaüstü bir **12V DC Fırçalı/Fırçasız Motor veya Fan** düzeneği ile çok etkileyici canlı demo yapılabilir (toplam maliyet oldukça düşüktür):

1. **Mikrodenetleyici:** 1x `ESP32 DevKit V1` (Dahili Wi-Fi + çift çekirdek).
2. **Titreşim Sensörü:** 1x `MPU6050` veya `ADXL345` (3 eksenli ivmeölçer/jiroskop, I2C).
3. **Sıcaklık Sensörü:** 1x `DS18B20` (Su geçirmez metal problu) veya `MLX90614` (Temassız kızılötesi sıcaklık sensörü).
4. **Akım Sensörü:** 1x `ACS712` veya `INA219` (Motor yüklenmesini ve sürtünme artışını anlık ölçmek için).
5. **Test Düzeneği:** 1x 12V DC Motor + PWM hız kontrolcü (motora fiziksel yük/sürtünme veya dengesiz ağırlık ekleyerek canlı arıza simülasyonu yapmak için).
6. **Geliştirme Bilgisayarı:** En az 16 GB RAM, tercihen NVIDIA RTX 3060 / 4060 (6–8 GB VRAM) GPU. (PINN ve zaman serisi modelleri orta seviye GPU'da dakikalar içinde eğitilir.)

### 6.3 Temel Veritabanı Şeması (Özet)

* `machines (id, name, model_type, glb_model_url, physical_params_json, status)`
* `sensor_readings (time, machine_id, temp_c, vib_x, vib_y, vib_z, current_a, fft_peak_hz)` *(TimescaleDB Hypertable)*
* `predictions (id, machine_id, time, predicted_rul, confidence_low, confidence_high, physics_residual, drift_flag, shap_json)`
* `maintenance_tickets (id, machine_id, severity, root_cause_ai, checklist_markdown, technician_feedback, created_at)`

---

## 7. Adım Adım Geliştirme Yol Haritası (10 Haftalık Uygulama Planı)

### Faz 1: Altyapı ve Veri Hattı (Hafta 1–2)

1. Docker Compose ile `TimescaleDB`, `PostgreSQL`, `Neo4j` ve `Mosquitto MQTT` servislerini ayağa kaldır.
2. NASA C-MAPSS ve CWRU veri setlerini indir; veri temizleme, normalizasyon ve kayan pencere (sliding window) betiklerini yaz.
3. Gerçek donanım yoksa bile Python ile NASA verisini saniye saniye MQTT'ye basan bir **Canlı Sensör Simülatörü** yaz (böylece tüm sistem ilk günden canlı akar).

### Faz 2: Derin Öğrenme (PINN + TFT) Geliştirme (Hafta 3–4)

1. PyTorch üzerinde NASA C-MAPSS için önce standart bir LSTM/MLP baseline modeli eğit ve RMSE skorunu kaydet.
2. Aynı veri seti üzerinde `torch.autograd` kullanarak monotonik aşınma ve fiziksel degradasyon kısıtlarını kayıp fonksiyonuna ekle (**PINN**); az veri (%20 eğitim verisi) senaryosunda PINN'in standart modele üstünlüğünü deneysel olarak kanıtla.
3. Çoklu sensör dikkat ağırlıkları için **TFT** (veya hafifletilmiş Attention-TCN) modelini eğitip FastAPI servisine bağla.

### Faz 3: Makine Öğrenmesi (Drift + Survival + XAI) (Hafta 5)

1. `River` kütüphanesi ile akış verisi üzerinde **ADWIN** sensör drift dedektörünü kur; tek sensöre yapay gürültü vererek sistemin bunu "sensör hatası" olarak yakalamasını test et.
2. `LightGBM` + `SHAP` ile maliyet ve risk skorlama servisini FastAPI'ye ekle.
3. Opsiyonel: `anomalib` ile MVTec AD üzerinde PatchCore görsel anomali uç noktasını (endpoint) hazırla.

### Faz 4: Agentic AI ve GraphRAG Entegrasyonu (Hafta 6–7)

1. Örnek bir elektrik motoru/rulman bakım kılavuzu PDF'ini (açık kaynak SKF/Siemens kılavuzları) Neo4j'ye bilgi grafı olarak aktar.
2. **LangGraph** ile 3 düğümlü (Teşhis → Kılavuz Arama → Eylem Planı) ajan akışını kur.
3. Kritik RUL eşiği aşıldığında otomatik bakım bileti (ticket) ve adım adım kontrol listesi üretmesini sağla.

### Faz 5: 3D Dijital İkiz, Donanım ve Test (Hafta 8–10)

1. `Spring Boot` ana backend'ini ve WebSocket canlı veri yayınını tamamla.
2. `React + Three.js` ile ücretsiz bir 3D motor/türbin modelini (Sketchfab `.glb`) sahneye yükle; sensör sıcaklığına göre parçaların renk değiştirmesini ve canlı RUL/SHAP grafiklerini bağla.
3. (Varsa) ESP32 + MPU6050 + DS18B20 devresini MQTT'ye bağlayıp gerçek motor üzerinde canlı arıza/sürtünme testi yap.
4. Tüm metrikleri (RMSE, F1, Gecikme, Drift FPR, RAGAS) ölçüp nihai teknik raporu tamamla.