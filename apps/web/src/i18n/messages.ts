import type { AlertSeverity, MachineStatus, TicketStatus } from '@physiotwin/shared';
import type { AppLanguage } from '../stores/preferences.store';

export interface TranslationDict {
  common: {
    light: string;
    dark: string;
    toggleTheme: string;
    toggleSidebar: string;
    currencyLabel: string;
    languageLabel: string;
    all: string;
    loading: string;
    error: string;
    clear: string;
    action: string;
    status: string;
    severity: string;
    utcTime: string;
    name: string;
    email: string;
    role: string;
    title: string;
    type: string;
    code: string;
    state: string;
  };
  nav: {
    fleetCenter: string;
    alerts: string;
    tickets: string;
    knowledge: string;
    machines: string;
    thresholds: string;
    usersAudit: string;
    settings: string;
    signOut: string;
  };
  status: Record<MachineStatus, string>;
  severity: Record<AlertSeverity, string>;
  ticketStatus: Record<TicketStatus, string>;
  login: {
    subtitle: string;
    email: string;
    password: string;
    signIn: string;
    signingIn: string;
    unexpectedError: string;
  };
  fleet: {
    title: string;
    monitoredSuffix: string;
    total: string;
    allLines: string;
    loadingMachines: string;
    loadError: string;
    emptyTitle: string;
    emptySubtitle: string;
    mqttTopicKey: string;
    twinAsset: string;
    attached: string;
    missing: string;
    downtimeCostHr: string;
    twin3d: string;
    analytics: string;
    visual: string;
  };
  twin: {
    studioSuffix: string;
    loading: string;
    notFound: string;
    clickHint: string;
    sensorDriftLegend: string;
    explode: string;
    assemble: string;
    xRayOn: string;
    xRayOff: string;
    focusFaulty: string;
    resetView: string;
    riskScore: string;
    live: string;
    inspectorTitle: string;
    selectNode: string;
    partStator: string;
    partBearing: string;
    partRotor: string;
    temp: string;
    vibRms: string;
    rul: string;
    liveTempChart: string;
    deepAnalytics: string;
    patchCoreVisual: string;
    openTickets: string;
  };
  analytics: {
    title: string;
    predictedRul: string;
    physicsResidual: string;
    driftStatus: string;
    optimalCost: string;
    tempChart: string;
    vibChart: string;
    shapTitle: string;
    tftTitle: string;
  };
  visual: {
    title: string;
    upload: string;
    inspecting: string;
    historyTitle: string;
    emptyHistory: string;
    anomaly: string;
    healthy: string;
    heatmapTitle: string;
    thresholdNote: string;
    scoreLabel: string;
    emptyPrompt: string;
    maskOpacity: string;
  };
  alerts: {
    title: string;
    loading: string;
    loadError: string;
    empty: string;
    message: string;
    acknowledge: string;
    acked: string;
  };
  tickets: {
    title: string;
    loading: string;
    loadError: string;
    empty: string;
    feedback: string;
    createdUtc: string;
    loadingOne: string;
    notFound: string;
    workflowTitle: string;
    claim: string;
    resolutionPlaceholder: string;
    submitReview: string;
    approvalPlaceholder: string;
    approveClose: string;
    rejectReview: string;
    awaitingEngineer: string;
  };
  knowledge: {
    title: string;
    subtitle: string;
    loading: string;
    loadError: string;
    empty: string;
    machineModel: string;
    nodes: string;
  };
  settings: {
    title: string;
    profile: string;
    appearance: string;
    darkMode: string;
    lightMode: string;
    displayCurrency: string;
    currencyNote: string;
    language: string;
    languageNote: string;
  };
  admin: {
    machinesTitle: string;
    newLine: string;
    lineCodePlaceholder: string;
    lineNamePlaceholder: string;
    createLine: string;
    registerMachine: string;
    machineCodePlaceholder: string;
    machineNamePlaceholder: string;
    mqttKey: string;
    lineCreated: string;
    machineCreated: string;
    thresholdsTitle: string;
    thresholdsTab: string;
    modelsTab: string;
    loadingProfiles: string;
    profilesError: string;
    loadingModels: string;
    noModels: string;
    family: string;
    version: string;
    dataset: string;
    active: string;
    inactive: string;
    promote: string;
    usersTitle: string;
    usersTab: string;
    auditTab: string;
    createUser: string;
    fullNamePlaceholder: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    createAccount: string;
    creating: string;
    loadingUsers: string;
    usersError: string;
    disabled: string;
    disable: string;
    enable: string;
    loadingAudit: string;
    auditError: string;
    entity: string;
  };
}

const TR: TranslationDict = {
  common: {
    light: 'Açık',
    dark: 'Koyu',
    toggleTheme: 'Tema değiştir',
    toggleSidebar: 'Menüyü daralt/aç',
    currencyLabel: 'Para birimi',
    languageLabel: 'Dil seçimi',
    all: 'TÜMÜ',
    loading: 'Yükleniyor...',
    error: 'Bir hata oluştu.',
    clear: 'Temizle',
    action: 'İşlem',
    status: 'Durum',
    severity: 'Önem',
    utcTime: 'UTC Zaman',
    name: 'Ad',
    email: 'E-posta',
    role: 'Rol',
    title: 'Başlık',
    type: 'Tür',
    code: 'Kod',
    state: 'Durum'
  },
  nav: {
    fleetCenter: 'Filo Merkezi',
    alerts: 'Uyarılar',
    tickets: 'Bakım Biletleri',
    knowledge: 'Kılavuzlar',
    machines: 'Makineler',
    thresholds: 'Eşikler ve Modeller',
    usersAudit: 'Kullanıcı ve Denetim',
    settings: 'Ayarlar',
    signOut: 'Çıkış Yap'
  },
  status: {
    HEALTHY: 'SAĞLIKLI',
    WARNING: 'UYARI',
    CRITICAL: 'KRİTİK',
    SENSOR_DRIFT: 'SENSÖR SAPMASI',
    MAINTENANCE: 'BAKIMDA',
    OFFLINE: 'ÇEVRİMDIŞI'
  },
  severity: {
    INFO: 'BİLGİ',
    WARNING: 'UYARI',
    CRITICAL: 'KRİTİK'
  },
  ticketStatus: {
    OPEN: 'AÇIK',
    IN_PROGRESS: 'İŞLEMDE',
    IN_REVIEW: 'İNCELEMEDE',
    CLOSED: 'KAPALI',
    CANCELLED: 'İPTAL'
  },
  login: {
    subtitle: 'Endüstriyel 3D Dijital İkiz & Kestirimci Bakım',
    email: 'E-posta',
    password: 'Şifre',
    signIn: 'Giriş Yap',
    signingIn: 'Giriş yapılıyor...',
    unexpectedError: 'Giriş sırasında beklenmeyen bir hata oluştu.'
  },
  fleet: {
    title: 'Filo Komuta Merkezi',
    monitoredSuffix: 'izlenen makine',
    total: 'Toplam',
    allLines: 'Tüm Hatlar',
    loadingMachines: 'Makineler yükleniyor...',
    loadError: 'Filo envanteri yüklenemedi.',
    emptyTitle: 'Henüz kayıtlı makine yok',
    emptySubtitle: 'SYSTEM_ADMIN rolüyle Makineler sayfasından hat ve makine ekleyebilirsiniz.',
    mqttTopicKey: 'MQTT Konu Anahtarı',
    twinAsset: '3D İkiz Modeli',
    attached: 'EKLİ',
    missing: 'EKSİK',
    downtimeCostHr: 'Duruş Maliyeti / saat',
    twin3d: '3D İkiz',
    analytics: 'Analiz',
    visual: 'Görsel'
  },
  twin: {
    studioSuffix: '3D Dijital İkiz Stüdyosu',
    loading: '3D Dijital İkiz yükleniyor...',
    notFound: 'Makine bulunamadı.',
    clickHint: 'İncelemek için bir parçaya tıklayın',
    sensorDriftLegend: 'Sensör Sapması (INV-05)',
    explode: 'Parçalara Ayır',
    assemble: 'Birleştir',
    xRayOn: 'X-Ray Kapat',
    xRayOff: 'X-Ray Gövde',
    focusFaulty: 'Arızalı Parçaya Zoom',
    resetView: 'Genel Bakış',
    riskScore: 'Risk Skoru',
    live: 'CANLI',
    inspectorTitle: 'Parça İnceleyici',
    selectNode: '3D parça seçin',
    partStator: 'Stator / Gövde',
    partBearing: 'Ön Rulman',
    partRotor: 'Rotor / Mil',
    temp: 'Sıcaklık',
    vibRms: 'Titreşim RMS',
    rul: 'Kalan Ömür',
    liveTempChart: 'Canlı Sıcaklık',
    deepAnalytics: 'Detaylı Analiz',
    patchCoreVisual: 'PatchCore Görsel',
    openTickets: 'Bakım Biletlerini Aç'
  },
  analytics: {
    title: 'Derin Tanı ve PINN Analizi',
    predictedRul: 'Tahmini Kalan Ömür (RUL)',
    physicsResidual: 'Fizik Sapması (ODE)',
    driftStatus: 'Sapma Durumu',
    optimalCost: 'Optimum Bakım Maliyeti',
    tempChart: 'Sıcaklık',
    vibChart: 'Titreşim RMS',
    shapTitle: 'SHAP Risk Katkı Sürücüleri',
    tftTitle: 'TFT Çoklu Sensör Dikkat Ağırlıkları'
  },
  visual: {
    title: 'PatchCore Görsel Muayene Laboratuvarı',
    upload: 'RGB / Termal Kare Yükle',
    inspecting: 'Analiz ediliyor...',
    historyTitle: 'Muayene Geçmişi',
    emptyHistory: 'Henüz kayıtlı görsel muayene yok.',
    anomaly: 'ANOMALİ',
    healthy: 'SAĞLIKLI',
    heatmapTitle: 'PatchCore Segmentasyon Isı Haritası',
    thresholdNote: 'Eşik 0.50 uyarı · 0.75 kritik (MVTec AD CC BY-NC-SA 4.0 — INV-09)',
    scoreLabel: 'Skor',
    emptyPrompt: 'Yüzey anomalilerini incelemek için bir RGB veya termal kare yükleyin.',
    maskOpacity: 'Maske Saydamlığı'
  },
  alerts: {
    title: 'Canlı Uyarı Akışı',
    loading: 'Uyarılar yükleniyor...',
    loadError: 'Uyarılar yüklenemedi.',
    empty: 'Seçili filtreye uyan uyarı yok.',
    message: 'Mesaj',
    acknowledge: 'Onayla',
    acked: 'ONAYLANDI'
  },
  tickets: {
    title: 'Bakım Biletleri',
    loading: 'Biletler yükleniyor...',
    loadError: 'Biletler yüklenemedi.',
    empty: 'Bu durumda bakım bileti bulunamadı.',
    feedback: 'Geri Bildirim',
    createdUtc: 'Oluşturulma (UTC)',
    loadingOne: 'Bilet yükleniyor...',
    notFound: 'Bilet bulunamadı.',
    workflowTitle: 'İş Akışı İşlemleri (INV-06)',
    claim: 'Üzerine Al (→ İŞLEMDE)',
    resolutionPlaceholder: 'Zorunlu çözüm notları (en az 5 karakter)...',
    submitReview: 'Geri Bildirim Gönder (→ İNCELEMEDE)',
    approvalPlaceholder: 'Onay notu veya ret gerekçesi...',
    approveClose: 'Onayla ve Kapat (→ KAPALI)',
    rejectReview: 'İncelemeyi Reddet (→ İŞLEMDE)',
    awaitingEngineer: 'MAINTENANCE_ENGINEER onayı bekleniyor (INV-06 iki adımlı kapatma).'
  },
  knowledge: {
    title: 'GraphRAG Kılavuz Kütüphanesi',
    subtitle:
      'Neo4j içine indekslenen üretici PDF kılavuzları uydurmasız bakım kontrol listelerini besler (INV-08).',
    loading: 'Kılavuzlar yükleniyor...',
    loadError: 'Kılavuz belgeleri yüklenemedi.',
    empty: 'Henüz kılavuz yüklenmedi. SYSTEM_ADMIN, POST /api/v1/documents ile PDF yükleyebilir.',
    machineModel: 'Makine Modeli',
    nodes: 'Düğüm'
  },
  settings: {
    title: 'Tercihler',
    profile: 'Profil',
    appearance: 'Görünüm',
    darkMode: 'Koyu Tema',
    lightMode: 'Açık Tema',
    displayCurrency: 'Görüntüleme Para Birimi',
    currencyNote: 'Tüm arka plan tutarları tam sayı USD cent olarak saklanır (INV-01).',
    language: 'Arayüz Dili',
    languageNote: 'Değişiklikler tarayıcınızda saklanır; kod ve API anahtarları İngilizce kalır.'
  },
  admin: {
    machinesTitle: 'Varlık ve Makine Yönetimi',
    newLine: 'Yeni Üretim Hattı',
    lineCodePlaceholder: 'Kod (ör. LINE-A)',
    lineNamePlaceholder: 'Hat adı',
    createLine: 'Hat Oluştur',
    registerMachine: 'Makine Kaydet',
    machineCodePlaceholder: 'Makine kodu',
    machineNamePlaceholder: 'Makine adı',
    mqttKey: 'MQTT Anahtarı',
    lineCreated: 'Üretim hattı oluşturuldu.',
    machineCreated: 'Makine kaydedildi.',
    thresholdsTitle: 'Eşikler ve Model Kaydı',
    thresholdsTab: 'Eşik Profilleri',
    modelsTab: 'Model Kaydı',
    loadingProfiles: 'Eşik profilleri yükleniyor...',
    profilesError: 'Eşik profilleri yüklenemedi.',
    loadingModels: 'Modeller yükleniyor...',
    noModels: 'Henüz kayıtlı model sürümü yok.',
    family: 'Aile',
    version: 'Sürüm',
    dataset: 'Veri Seti',
    active: 'AKTİF',
    inactive: 'PASİF',
    promote: 'Aktif Et',
    usersTitle: 'Kullanıcılar ve Denetim Kaydı',
    usersTab: 'Kullanıcılar',
    auditTab: 'Denetim Kaydı',
    createUser: 'Kullanıcı Oluştur',
    fullNamePlaceholder: 'Ad soyad',
    emailPlaceholder: 'E-posta adresi',
    passwordPlaceholder: 'Şifre (en az 12 karakter)',
    createAccount: 'Hesap Oluştur',
    creating: 'Oluşturuluyor...',
    loadingUsers: 'Kullanıcılar yükleniyor...',
    usersError: 'Kullanıcılar yüklenemedi.',
    disabled: 'PASİF',
    disable: 'Pasifleştir',
    enable: 'Etkinleştir',
    loadingAudit: 'Denetim kayıtları yükleniyor...',
    auditError: 'Denetim kayıtları yüklenemedi.',
    entity: 'Varlık'
  }
};

const EN: TranslationDict = {
  common: {
    light: 'Light',
    dark: 'Dark',
    toggleTheme: 'Toggle color theme',
    toggleSidebar: 'Toggle sidebar',
    currencyLabel: 'Display currency',
    languageLabel: 'Interface language',
    all: 'ALL',
    loading: 'Loading...',
    error: 'Something went wrong.',
    clear: 'Clear',
    action: 'Action',
    status: 'Status',
    severity: 'Severity',
    utcTime: 'UTC Time',
    name: 'Name',
    email: 'Email',
    role: 'Role',
    title: 'Title',
    type: 'Type',
    code: 'Code',
    state: 'State'
  },
  nav: {
    fleetCenter: 'Fleet Center',
    alerts: 'Alerts',
    tickets: 'Tickets',
    knowledge: 'Knowledge',
    machines: 'Machines',
    thresholds: 'Thresholds',
    usersAudit: 'Users & Audit',
    settings: 'Settings',
    signOut: 'Sign Out'
  },
  status: {
    HEALTHY: 'HEALTHY',
    WARNING: 'WARNING',
    CRITICAL: 'CRITICAL',
    SENSOR_DRIFT: 'SENSOR_DRIFT',
    MAINTENANCE: 'MAINTENANCE',
    OFFLINE: 'OFFLINE'
  },
  severity: {
    INFO: 'INFO',
    WARNING: 'WARNING',
    CRITICAL: 'CRITICAL'
  },
  ticketStatus: {
    OPEN: 'OPEN',
    IN_PROGRESS: 'IN_PROGRESS',
    IN_REVIEW: 'IN_REVIEW',
    CLOSED: 'CLOSED',
    CANCELLED: 'CANCELLED'
  },
  login: {
    subtitle: 'Industrial 3D Digital Twin & Predictive Maintenance',
    email: 'Email',
    password: 'Password',
    signIn: 'Sign In',
    signingIn: 'Signing in...',
    unexpectedError: 'Unexpected error while signing in.'
  },
  fleet: {
    title: 'Fleet Command Center',
    monitoredSuffix: 'monitored machines',
    total: 'Total',
    allLines: 'All Lines',
    loadingMachines: 'Loading machines...',
    loadError: 'Failed to load fleet inventory.',
    emptyTitle: 'No machines registered yet',
    emptySubtitle: 'Ask a SYSTEM_ADMIN to onboard production lines and machines in Admin → Machines.',
    mqttTopicKey: 'MQTT Topic Key',
    twinAsset: '3D Twin Asset',
    attached: 'ATTACHED',
    missing: 'MISSING',
    downtimeCostHr: 'Downtime Cost / hr',
    twin3d: '3D Twin',
    analytics: 'Analytics',
    visual: 'Visual'
  },
  twin: {
    studioSuffix: '3D Digital Twin Studio',
    loading: 'Loading 3D Digital Twin...',
    notFound: 'Machine not found.',
    clickHint: 'Click component to inspect',
    sensorDriftLegend: 'Sensor Drift (INV-05)',
    explode: 'Exploded View',
    assemble: 'Assemble',
    xRayOn: 'Exit X-Ray',
    xRayOff: 'X-Ray Shell',
    focusFaulty: 'Focus Faulty Part',
    resetView: 'Reset View',
    riskScore: 'Risk Score',
    live: 'LIVE',
    inspectorTitle: 'Component Inspector',
    selectNode: 'Select a 3D mesh node',
    partStator: 'Stator Housing',
    partBearing: 'Drive-End Bearing',
    partRotor: 'Rotor & Shaft',
    temp: 'Temp',
    vibRms: 'Vib RMS',
    rul: 'RUL',
    liveTempChart: 'Live Temperature',
    deepAnalytics: 'Deep Analytics',
    patchCoreVisual: 'PatchCore Visual',
    openTickets: 'Open Maintenance Tickets'
  },
  analytics: {
    title: 'Deep Diagnostics & PINN Analytics',
    predictedRul: 'Predicted RUL',
    physicsResidual: 'Physics Residual',
    driftStatus: 'Drift Status',
    optimalCost: 'Optimal Cost',
    tempChart: 'Temperature',
    vibChart: 'Vibration RMS',
    shapTitle: 'SHAP Risk Attribution Drivers',
    tftTitle: 'TFT Multi-Sensor Attention Weights'
  },
  visual: {
    title: 'PatchCore Visual Inspection Lab',
    upload: 'Upload RGB / Thermal Frame',
    inspecting: 'Inspecting...',
    historyTitle: 'Inspection History',
    emptyHistory: 'No inspections recorded yet.',
    anomaly: 'ANOMALY',
    healthy: 'OK',
    heatmapTitle: 'PatchCore Segmentation Heatmap',
    thresholdNote: 'Threshold 0.50 warning · 0.75 critical (MVTec AD CC BY-NC-SA 4.0 — INV-09)',
    scoreLabel: 'Score',
    emptyPrompt: 'Upload an RGB or thermal frame to inspect surface anomalies.',
    maskOpacity: 'Mask Opacity'
  },
  alerts: {
    title: 'Live Alert Feed',
    loading: 'Loading alerts...',
    loadError: 'Failed to load alerts.',
    empty: 'No alerts matching the selected filter.',
    message: 'Message',
    acknowledge: 'Acknowledge',
    acked: 'ACK'
  },
  tickets: {
    title: 'Maintenance Tickets',
    loading: 'Loading tickets...',
    loadError: 'Failed to load tickets.',
    empty: 'No maintenance tickets found for this status.',
    feedback: 'Feedback',
    createdUtc: 'Created (UTC)',
    loadingOne: 'Loading ticket...',
    notFound: 'Ticket not found.',
    workflowTitle: 'Workflow Actions (INV-06)',
    claim: 'Claim Ticket (→ IN_PROGRESS)',
    resolutionPlaceholder: 'Mandatory resolution notes (min 5 chars)...',
    submitReview: 'Submit Feedback (→ IN_REVIEW)',
    approvalPlaceholder: 'Approval note or rejection reason...',
    approveClose: 'Approve & Close (→ CLOSED)',
    rejectReview: 'Reject Review (→ IN_PROGRESS)',
    awaitingEngineer: 'Awaiting MAINTENANCE_ENGINEER sign-off (two-step closure per INV-06).'
  },
  knowledge: {
    title: 'GraphRAG Manual Library',
    subtitle: 'OEM PDF manuals indexed into Neo4j power grounded repair checklists (INV-08).',
    loading: 'Loading documents...',
    loadError: 'Failed to load knowledge documents.',
    empty: 'No manuals uploaded yet. SYSTEM_ADMIN can upload PDFs via POST /api/v1/documents.',
    machineModel: 'Machine Model',
    nodes: 'Nodes'
  },
  settings: {
    title: 'Preferences',
    profile: 'Profile',
    appearance: 'Appearance',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    displayCurrency: 'Display Currency',
    currencyNote: 'All backend values are stored strictly as integer USD cents (INV-01).',
    language: 'Interface Language',
    languageNote: 'Saved in your browser; code and API identifiers remain English.'
  },
  admin: {
    machinesTitle: 'Asset Onboarding Console',
    newLine: 'New Production Line',
    lineCodePlaceholder: 'Code (e.g. LINE-A)',
    lineNamePlaceholder: 'Line name',
    createLine: 'Create Line',
    registerMachine: 'Register Machine',
    machineCodePlaceholder: 'Machine code',
    machineNamePlaceholder: 'Machine name',
    mqttKey: 'MQTT Key',
    lineCreated: 'Production line created.',
    machineCreated: 'Machine registered.',
    thresholdsTitle: 'Thresholds & Model Registry',
    thresholdsTab: 'Thresholds',
    modelsTab: 'Model Registry',
    loadingProfiles: 'Loading profiles...',
    profilesError: 'Failed to load threshold profiles.',
    loadingModels: 'Loading models...',
    noModels: 'No registered model versions yet.',
    family: 'Family',
    version: 'Version',
    dataset: 'Dataset',
    active: 'ACTIVE',
    inactive: 'INACTIVE',
    promote: 'Promote',
    usersTitle: 'Users & Audit Trail',
    usersTab: 'Users',
    auditTab: 'Audit Log',
    createUser: 'Create User',
    fullNamePlaceholder: 'Full name',
    emailPlaceholder: 'Email address',
    passwordPlaceholder: 'Password (min 12 chars)',
    createAccount: 'Create Account',
    creating: 'Creating...',
    loadingUsers: 'Loading users...',
    usersError: 'Failed to load users.',
    disabled: 'DISABLED',
    disable: 'Disable',
    enable: 'Enable',
    loadingAudit: 'Loading audit log...',
    auditError: 'Failed to load audit logs.',
    entity: 'Entity'
  }
};

export const MESSAGES: Record<AppLanguage, TranslationDict> = { tr: TR, en: EN };
