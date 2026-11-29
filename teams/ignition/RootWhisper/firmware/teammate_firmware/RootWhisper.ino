
#include <WiFi.h>
#include <Wire.h>
#include <BH1750.h>
#include <DHT.h>

// =====================================
// ROOTWHISPER - ESP32 SENSOR SYSTEM
// =====================================

// WiFi credentials
const char* WIFI_SSID = "ohm_Prakash";
const char* WIFI_PASSWORD = "ohm@1805";

// Sensor pins
#define SOIL_PIN 34
#define NTC_PIN 35
#define DHT_PIN 4
#define DHT_TYPE DHT11

// Soil calibration placeholders
const int SOIL_DRY_VALUE = 3000;
const int SOIL_WET_VALUE = 1200;

// NTC settings
const int NTC_SAMPLES = 50;
const float NTC_CHANGE_THRESHOLD = 15.0;
const int WARMER_CONFIRMATION_COUNT = 5;

// Sensor objects
DHT dht(DHT_PIN, DHT_TYPE);
BH1750 lightMeter;

// NTC variables
float ntcBaseline = 0;
int warmerCount = 0;

// =====================================
// WIFI CONNECTION
// =====================================

void connectWiFi() {
  Serial.println();
  Serial.print("Connecting to WiFi: ");
  Serial.println(WIFI_SSID);

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;

  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("WiFi connected successfully!");

    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());

    Serial.print("Signal Strength: ");
    Serial.print(WiFi.RSSI());
    Serial.println(" dBm");
  } else {
    Serial.println("WiFi connection failed. Will retry.");
  }
}

// =====================================
// READ SOIL MOISTURE
// =====================================

int readSoilMoisture() {
  const int samples = 20;
  unsigned long total = 0;

  for (int i = 0; i < samples; i++) {
    total += analogRead(SOIL_PIN);
    delay(5);
  }

  int soilADC = total / samples;

  int moisture = map(
    soilADC,
    SOIL_DRY_VALUE,
    SOIL_WET_VALUE,
    0,
    100
  );

  return constrain(moisture, 0, 100);
}

// =====================================
// READ NTC SENSOR
// =====================================

float readNTC() {
  unsigned long total = 0;

  for (int i = 0; i < NTC_SAMPLES; i++) {
    total += analogRead(NTC_PIN);
    delay(5);
  }

  return total / (float)NTC_SAMPLES;
}

// =====================================
// SETUP
// =====================================

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println();
  Serial.println("================================");
  Serial.println("       ROOTWHISPER SYSTEM");
  Serial.println("================================");

  // ADC configuration
  analogReadResolution(12);
  analogSetPinAttenuation(SOIL_PIN, ADC_11db);
  analogSetPinAttenuation(NTC_PIN, ADC_11db);

  // Start DHT11
  dht.begin();
  Serial.println("DHT11 initialized");

  // Start BH1750
  Wire.begin(21, 22);

  if (lightMeter.begin(BH1750::CONTINUOUS_HIGH_RES_MODE)) {
    Serial.println("BH1750 initialized");
  } else {
    Serial.println("BH1750 initialization failed!");
  }

  // NTC baseline calibration
  Serial.println();
  Serial.println("Calibrating NTC baseline...");
  Serial.println("Keep NTC bead untouched.");

  delay(2000);

  float total = 0;

  for (int i = 0; i < 5; i++) {
    total += readNTC();
    delay(500);
  }

  ntcBaseline = total / 5.0;

  Serial.print("NTC baseline ADC: ");
  Serial.println(ntcBaseline, 1);

  // Connect WiFi
  connectWiFi();

  Serial.println();
  Serial.println("ROOTWHISPER READY!");
  Serial.println("================================");
}

// =====================================
// MAIN LOOP
// =====================================

void loop() {

  // Reconnect if WiFi disconnects
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  // Soil moisture
  int soilMoisture = readSoilMoisture();

  // NTC
  float ntcADC = readNTC();
  float ntcChange = ntcADC - ntcBaseline;

  // DHT11
  float ambientTemp = dht.readTemperature();
  float humidity = dht.readHumidity();

  // BH1750
  float lightLevel = lightMeter.readLightLevel();

  // =================================
  // TEMPERATURE TREND CLASSIFICATION
  // =================================

  String temperatureTrend;

  if (ntcChange < -NTC_CHANGE_THRESHOLD) {

    warmerCount++;

    if (warmerCount >= WARMER_CONFIRMATION_COUNT) {
      temperatureTrend = "CONSISTENTLY WARMER";
    } else {
      temperatureTrend = "SLIGHTLY WARMER";
    }

  } else if (ntcChange > NTC_CHANGE_THRESHOLD) {

    warmerCount = 0;
    temperatureTrend = "COOLER";

  } else {

    warmerCount = 0;
    temperatureTrend = "STABLE";
  }

  // =================================
  // PRINT SENSOR DATA
  // =================================

  Serial.println();
  Serial.println("========== ROOTWHISPER DATA ==========");

  Serial.print("Soil Moisture: ");
  Serial.print(soilMoisture);
  Serial.println("%");

  Serial.print("NTC ADC: ");
  Serial.println(ntcADC, 1);

  Serial.print("NTC Change: ");
  Serial.println(ntcChange, 1);

  Serial.print("Leaf Temperature Trend: ");
  Serial.println(temperatureTrend);

  if (!isnan(ambientTemp)) {
    Serial.print("Ambient Temperature: ");
    Serial.print(ambientTemp, 1);
    Serial.println(" °C");
  } else {
    Serial.println("Ambient Temperature: DHT ERROR");
  }

  if (!isnan(humidity)) {
    Serial.print("Humidity: ");
    Serial.print(humidity, 1);
    Serial.println(" %");
  } else {
    Serial.println("Humidity: DHT ERROR");
  }

  if (lightLevel >= 0) {
    Serial.print("Light Intensity: ");
    Serial.print(lightLevel, 1);
    Serial.println(" lux");
  } else {
    Serial.println("Light Sensor: BH1750 ERROR");
  }

  Serial.println("======================================");

  delay(3000);
}
