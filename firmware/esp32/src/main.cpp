// PhysioTwin ESP32 DevKit V1 Firmware (TLS 1.3 MQTT Telemetry Node)
// Sensors: MPU6050 (3-axis vib, I2C), DS18B20 (temp, OneWire), INA219 (current, I2C)
// Configure WiFi / MQTT credentials via build flags or secrets.h (NEVER commit secrets!).

#include <Arduino.h>
#include <ArduinoJson.h>
#include <PubSubClient.h>
#include <WiFiClientSecure.h>
#include <time.h>

// Define in untracked include/secrets.h before flashing hardware:
#ifndef WIFI_SSID
#define WIFI_SSID "REPLACE_WITH_PLANT_WIFI"
#define WIFI_PASS "REPLACE_WITH_WIFI_PASS"
#define MQTT_HOST "192.168.1.10"
#define MQTT_PORT 8883
#define MQTT_USER "esp32_dc_rig"
#define MQTT_PASS "REPLACE_WITH_DEVICE_PASS"
#define MACHINE_TOPIC_KEY "esp32_dc_rig"
#endif

static WiFiClientSecure tlsClient;
static PubSubClient mqttClient(tlsClient);
static unsigned long lastTelemetryMs = 0;
static unsigned long lastHeartbeatMs = 0;

static String utcIsoNow() {
  struct tm timeinfo;
  if (!getLocalTime(&timeinfo)) {
    return "2026-01-01T00:00:00.000Z";
  }
  char buf[32];
  strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%S.000Z", &timeinfo);
  return String(buf);
}

void setup() {
  Serial.begin(115200);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) {
    delay(250);
  }
  configTime(0, 0, "pool.ntp.org");
  // Load CA cert via tlsClient.setCACert(ROOT_CA_PEM) in production!
  mqttClient.setServer(MQTT_HOST, MQTT_PORT);
}

void loop() {
  if (!mqttClient.connected()) {
    mqttClient.connect(MACHINE_TOPIC_KEY, MQTT_USER, MQTT_PASS);
  }
  mqttClient.loop();

  unsigned long now = millis();
  if (now - lastTelemetryMs >= 100) {  // 10 Hz scalar telemetry
    lastTelemetryMs = now;
    JsonDocument doc;
    doc["time"] = utcIsoNow();
    doc["temp_c"] = 48.0;       // Replace with DS18B20 readTempC()
    doc["vib_x"] = 0.05;        // Replace with MPU6050 accel X (g)
    doc["vib_y"] = -0.04;       // Replace with MPU6050 accel Y (g)
    doc["vib_z"] = 0.99;        // Replace with MPU6050 accel Z (g)
    doc["current_a"] = 1.25;    // Replace with INA219 getCurrent_mA() / 1000.0

    char payload[256];
    serializeJson(doc, payload);
    String topic = String("physiotwin/") + MACHINE_TOPIC_KEY + "/telemetry";
    mqttClient.publish(topic.c_str(), payload, false);
  }

  if (now - lastHeartbeatMs >= 3000) {
    lastHeartbeatMs = now;
    JsonDocument hb;
    hb["time"] = utcIsoNow();
    hb["firmware_version"] = "1.0.0";
    hb["rssi_dbm"] = WiFi.RSSI();
    char payload[128];
    serializeJson(hb, payload);
    String topic = String("physiotwin/") + MACHINE_TOPIC_KEY + "/heartbeat";
    mqttClient.publish(topic.c_str(), payload, false);
  }
}
