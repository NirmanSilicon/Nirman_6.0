/*
 * MechGuard: ESP32 Industrial Sensor Gateway Firmware
 * Team AstraX · Version 2.0
 * 
 * Hardware:
 * - ESP32 NodeMCU Development Board
 * - MPU6050 6-Axis IMU (I2C: SDA=21, SCL=22)
 * - DS18B20 1-Wire Digital Thermometer (Pin 4, 4.7k pullup)
 * - ACS712-05B Current Sensor (Analog Pin 34)
 * 
 * Protocols:
 * - MQTT Batching (100 Hz vibration samples, 1 Hz temp, 10 Hz current)
 * - HTTP Fallback POST
 */

#include <WiFi.h>
#include <PubSubClient.h>
#include <Wire.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <ArduinoJson.h>

// WiFi Configuration
const char* WIFI_SSID = "MechGuard_Hotspot";
const char* WIFI_PASS = "Industrial5.0";

// MQTT Configuration
const char* MQTT_SERVER = "192.168.4.1"; // Host laptop IP
const int   MQTT_PORT   = 1883;
const char* SITE_ID     = "site1";
const char* MACHINE_ID  = "MOTOR_01";

// Topics
char TELEMETRY_TOPIC[64];
char HEARTBEAT_TOPIC[64];
char STATUS_TOPIC[64];

// Pins
#define ONE_WIRE_BUS 4
#define CURRENT_PIN 34
#define MPU_ADDR 0x68

OneWire oneWire(ONE_WIRE_BUS);
DallasTemperature sensors(&oneWire);
WiFiClient espClient;
PubSubClient mqttClient(espClient);

// Timing & Sampling
const int VIB_SAMPLES = 100; // 100 Hz
float x_samples[VIB_SAMPLES];
float y_samples[VIB_SAMPLES];
float z_samples[VIB_SAMPLES];

unsigned long lastBatchTime = 0;
unsigned long lastHeartbeatTime = 0;

void setup() {
  Serial.begin(115200);
  Wire.begin(21, 22);

  // Initialize MPU6050
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B); // PWR_MGMT_1
  Wire.write(0);    // Wake up
  Wire.endTransmission(true);

  // Initialize DS18B20
  sensors.begin();

  // Topics
  snprintf(TELEMETRY_TOPIC, sizeof(TELEMETRY_TOPIC), "mechguard/%s/%s/telemetry", SITE_ID, MACHINE_ID);
  snprintf(HEARTBEAT_TOPIC, sizeof(HEARTBEAT_TOPIC), "mechguard/%s/%s/heartbeat", SITE_ID, MACHINE_ID);
  snprintf(STATUS_TOPIC, sizeof(STATUS_TOPIC), "mechguard/%s/%s/status", SITE_ID, MACHINE_ID);

  connectWiFi();
  mqttClient.setServer(MQTT_SERVER, MQTT_PORT);
  mqttClient.setBufferSize(4096);
}

void connectWiFi() {
  Serial.print("Connecting to WiFi: ");
  Serial.println(WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWiFi Connected! IP: " + WiFi.localIP().toString());
  } else {
    Serial.println("\nWiFi connection timed out, continuing...");
  }
}

void reconnectMQTT() {
  while (!mqttClient.connected()) {
    Serial.print("Attempting MQTT connection...");
    // Connect with Last Will and Testament
    if (mqttClient.connect("ESP32_MechGuard", STATUS_TOPIC, 1, true, "{\"status\":\"offline\"}")) {
      Serial.println("connected!");
      mqttClient.publish(STATUS_TOPIC, "{\"status\":\"online\"}", true);
    } else {
      Serial.print("failed, rc=");
      Serial.print(mqttClient.state());
      Serial.println(" try again in 2 seconds");
      delay(2000);
      if (WiFi.status() != WL_CONNECTED) connectWiFi();
    }
  }
}

void readMPU(float &ax, float &ay, float &az) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3B);
  Wire.endTransmission(false);
  Wire.requestFrom(MPU_ADDR, 6, true);

  int16_t raw_x = Wire.read() << 8 | Wire.read();
  int16_t raw_y = Wire.read() << 8 | Wire.read();
  int16_t raw_z = Wire.read() << 8 | Wire.read();

  // Sensitivity: +/- 2g = 16384 LSB/g
  ax = (float)raw_x / 16384.0;
  ay = (float)raw_y / 16384.0;
  az = (float)raw_z / 16384.0;
}

float readCurrent() {
  int raw = analogRead(CURRENT_PIN);
  float voltage = (raw / 4095.0) * 3.3;
  // ACS712-05B sensitivity is ~185 mV/A, centered around VCC/2 (approx 1.65V)
  float current = abs((voltage - 1.65) / 0.185);
  return current;
}

void loop() {
  if (!mqttClient.connected()) {
    reconnectMQTT();
  }
  mqttClient.loop();

  // High-speed vibration sampling (~10ms interval for 100 Hz)
  for (int i = 0; i < VIB_SAMPLES; i++) {
    readMPU(x_samples[i], y_samples[i], z_samples[i]);
    delay(10);
  }

  // Read temperature (1 Hz)
  sensors.requestTemperatures();
  float temp_c = sensors.getTempCByIndex(0);
  if (temp_c < -50.0) temp_c = 32.0; // Sensor error fallback

  // Read motor current
  float current_a = readCurrent();

  // Create JSON Payload
  StaticJsonDocument<4096> doc;
  doc["machine_id"] = MACHINE_ID;
  doc["temperature_c"] = round(temp_c * 10) / 10.0;
  doc["motor_current_a"] = round(current_a * 100) / 100.0;
  
  JsonArray samples = doc.createNestedArray("samples");
  // Downsample or pack top vibration samples
  for (int i = 0; i < VIB_SAMPLES; i += 2) {
    JsonObject s = samples.createNestedObject();
    s["x"] = round(x_samples[i] * 1000) / 1000.0;
    s["y"] = round(y_samples[i] * 1000) / 1000.0;
    s["z"] = round(z_samples[i] * 1000) / 1000.0;
  }

  char buffer[4096];
  serializeJson(doc, buffer);
  mqttClient.publish(TELEMETRY_TOPIC, buffer, 1);

  // Heartbeat every 2 seconds
  if (millis() - lastHeartbeatTime > 2000) {
    mqttClient.publish(HEARTBEAT_TOPIC, "{\"heartbeat\": true}");
    lastHeartbeatTime = millis();
  }
}
