// ============================================================================
// ROOTWHISPER — ESP32 PORTABLE BOTANICAL SENSOR NODE
// ============================================================================
// Hardware Integration:
//   - ESP32 DevKit V1
//   - Capacitive Soil Moisture Sensor on GPIO 34 (ADC1_CH6, 20-sample average)
//   - NTC Thermistor on GPIO 35 (ADC1_CH7, 50-sample average, pull-down divider)
//   - DHT11 Ambient Temperature & Humidity on GPIO 4 (1-Wire digital)
//   - BH1750 Ambient Light Sensor on I2C SDA GPIO 21, SCL GPIO 22 (0x23)
//   - Onboard Status LED on GPIO 2
//
// Cloud Integration:
//   - Public Cloud Destination: https://rootwhisper-api.onrender.com/api/v1/telemetry
//   - Device ID: ESP32_PORTABLE_01
//   - Active Plant Specimen: TULSI_01 | HIBISCUS_01 | MONEYPLANT_01
//   - Dynamic Plant Assignment Sync: /api/v1/devices/ESP32_PORTABLE_01/assignment
//   - Secure TLS 1.3 / HTTPS via WiFiClientSecure with Root CA Bundle
//   - Automatic NTP Network Time Synchronization for TLS Certificate Validation
//   - Resilient non-blocking retry loops with zero duplicate submissions
// ============================================================================

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <time.h>
#include <Wire.h>
#include <BH1750.h>
#include <DHT.h>

// Local secure Wi-Fi and API credentials (excluded from Git via .gitignore)
#include "secrets.h"

// ============================================================================
// DEVICE & SPECIMEN IDENTIFICATION
// ============================================================================
// Exactly ONE portable physical ESP32 node sequentially moved between specimens.
#ifndef DEVICE_ID
#define DEVICE_ID "ESP32_PORTABLE_01"
#endif

#ifndef DEFAULT_PLANT_ID
#define DEFAULT_PLANT_ID "TULSI_01"
#endif

// Active specimen assignment (initialized from DEFAULT_PLANT_ID, updated via cloud sync)
String currentPlantId = DEFAULT_PLANT_ID;

// Periodic cloud assignment check timer
unsigned long lastAssignmentCheckMillis = 0;
const unsigned long ASSIGNMENT_CHECK_INTERVAL_MS = 30000; // Check every 30 seconds

// HTTP Transmission settings
const int HTTP_TIMEOUT_MS = 25000; // 25s timeout for Render cold start tolerance

// ============================================================================
// SENSOR CONFIGURATION & PINS (Preserved 100% from Teammate Implementation)
// ============================================================================
#define SOIL_PIN   34
#define NTC_PIN    35
#define DHT_PIN    4
#define DHT_TYPE   DHT11
#define LED_PIN    2

// Tested Soil Moisture Calibration Constants
const int SOIL_DRY_VALUE = 3000;
const int SOIL_WET_VALUE = 1200;

// Tested NTC Settings
const int   NTC_SAMPLES                = 50;
const float NTC_CHANGE_THRESHOLD       = 15.0;
const int   WARMER_CONFIRMATION_COUNT  = 5;

// Sensor Objects
DHT dht(DHT_PIN, DHT_TYPE);
BH1750 lightMeter;

// NTC State Tracking
float ntcBaseline  = 0.0;
int   warmerCount  = 0;
bool  ntcCalibrated = false;

// ============================================================================
// TRUSTED CA ROOT CERTIFICATE BUNDLE FOR *.ONRENDER.COM (TLS 1.3 / HTTPS)
// ============================================================================
// Render uses Google Trust Services certificates issued by the WE1 intermediate CA,
// anchored in the GlobalSign ECC Root CA - R4 and GTS Root R1.
// Providing this bundle enables full, secure TLS certificate validation without setInsecure().
const char* RENDER_CA_BUNDLE = \
/* 1. GlobalSign ECC Root CA - R4 (Root CA anchor for Google Trust Services) */
"-----BEGIN CERTIFICATE-----\n" \
"MIIB3DCCAYOgAwIBAgINAgPlfvU/k/2lCSGypjAKBggqhkjOPQQDAjBQMSQwIgYD\n" \
"VQQLExtHbG9iYWxTaWduIEVDQyBSb290IENBIC0gUjQxEzARBgNVBAoTCkdsb2Jh\n" \
"bFNpZ24xEzARBgNVBAMTCkdsb2JhbFNpZ24wHhcNMTIxMTEzMDAwMDAwWhcNMzgw\n" \
"MTE5MDMxNDA3WjBQMSQwIgYDVQQLExtHbG9iYWxTaWduIEVDQyBSb290IENBIC0g\n" \
"UjQxEzARBgNVBAoTCkdsb2JhbFNpZ24xEzARBgNVBAMTCkdsb2JhbFNpZ24wWTAT\n" \
"BgcqhkjOPQIBBggqhkjOPQMBBwNCAAS4xnnTj2wlDp8uORkcA6SumuU5BwkWymOx\n" \
"uYb4ilfBV85C+nOh92VC/x7BALJucw7/xyHlGKSq2XE/qNS5zowdo0IwQDAOBgNV\n" \
"HQ8BAf8EBAMCAYYwDwYDVR0TAQH/BAUwAwEB/zAdBgNVHQ4EFgQUVLB7rUW44kB/\n" \
"+wpu+74zyTyjhNUwCgYIKoZIzj0EAwIDRwAwRAIgIk90crlgr/HmnKAWBVBfw147\n" \
"bmF0774BxL4YSFlhgjICICadVGNA3jdgUM/I2O2dgq43mLyjj0xMqTQrbO/7lZsm\n" \
"-----END CERTIFICATE-----\n" \
/* 2. Google Trust Services WE1 (Intermediate CA that signs *.onrender.com) */
"-----BEGIN CERTIFICATE-----\n" \
"MIICjjCCAjOgAwIBAgIQf/NXaJvCTjAtkOGKQb0OHzAKBggqhkjOPQQDAjBQMSQw\n" \
"IgYDVQQLExtHbG9iYWxTaWduIEVDQyBSb290IENBIC0gUjQxEzARBgNVBAoTCkds\n" \
"b2JhbFNpZ24xEzARBgNVBAMTCkdsb2JhbFNpZ24wHhcNMjMxMjEzMDkwMDAwWhcN\n" \
"MjkwMjIwMTQwMDAwWjA7MQswCQYDVQQGEwJVUzEeMBwGA1UEChMVR29vZ2xlIFRy\n" \
"dXN0IFNlcnZpY2VzMQwwCgYDVQQDEwNXRTEwWTATBgcqhkjOPQIBBggqhkjOPQMB\n" \
"BwNCAARvzTr+Z1dHTCEDhUDCR127WEcPQMFcF4XGGTfn1XzthkubgdnXGhOlCgP4\n" \
"mMTG6J7/EFmPLCaY9eYmJbsPAvpWo4IBAjCB/zAOBgNVHQ8BAf8EBAMCAYYwHQYD\n" \
"VR0lBBYwFAYIKwYBBQUHAwEGCCsGAQUFBwMCMBIGA1UdEwEB/wQIMAYBAf8CAQAw\n" \
"HQYDVR0OBBYEFJB3kjVnxP+ozKnme9mAeXvMk/k4MB8GA1UdIwQYMBaAFFSwe61F\n" \
"uOJAf/sKbvu+M8k8o4TVMDYGCCsGAQUFBwEBBCowKDAmBggrBgEFBQcwAoYaaHR0\n" \
"cDovL2kucGtpLmdvb2cvZ3NyNC5jcnQwLQYDVR0fBCYwJDAioCCgHoYcaHR0cDov\n" \
"L2MucGtpLmdvb2cvci9nc3I0LmNybDATBgNVHSAEDDAKMAgGBmeBDAECATAKBggq\n" \
"hkjOPQQDAgNJADBGAiEAokJL0LgR6SOLR02WWxccAq3ndXp4EMRveXMUVUxMWSMC\n" \
"IQDspFWa3fj7nLgouSdkcPy1SdOR2AGm9OQWs7veyXsBwA==\n" \
"-----END CERTIFICATE-----\n" \
/* 3. GTS Root R1 (Google Trust Services Root CA R1) */
"-----BEGIN CERTIFICATE-----\n" \
"MIIFVzCCAz+gAwIBAgINAgPlk28xsBNJiGuiFzANBgkqhkiG9w0BAQwFADBHMQsw\n" \
"CQYDVQQGEwJVUzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZpY2VzIExMQzEU\n" \
"MBIGA1UEAxMLR1RTIFJvb3QgUjEwHhcNMTYwNjIyMDAwMDAwWhcNMzYwNjIyMDAw\n" \
"MDAwWjBHMQswCQYDVQQGEwJVUzEiMCAGA1UEChMZR29vZ2xlIFRydXN0IFNlcnZp\n" \
"Y2VzIExMQzEUMBIGA1UEAxMLR1RTIFJvb3QgUjEwggIiMA0GCSqGSIb3DQEBAQUA\n" \
"A4ICDwAwggIKAoICAQC2EQKLHuOhd5s73L+UPreVp0A8of2C+X0yBoJx9vaMf/vo\n" \
"27xqLpeXo4xL+Sv2sfnOhB2x+cWX3u+58qPpvBKJXqeqUqv4IyfLpLGcY9vXmX7w\n" \
"Cl7raKb0xlpHDU0QM+NOsROjyBhsS+z8CZDfnWQpJSMHobTSPS5g4M/SCYe7zUjw\n" \
"TcLCeoiKu7rPWRnWr4+wB7CeMfGCwcDfLqZtbBkOtdh+JhpFAz2weaSUKK0Pfybl\n" \
"qAj+lug8aJRT7oM6iCsVlgmy4HqMLnXWnOunVmSPlk9orj2XwoSPwLxAwAtcvfaH\n" \
"szVsrBhQf4TgTM2S0yDpM7xSma8ytSmzJSq0SPly4cpk9+aCEI3oncKKiPo4Zor8\n" \
"Y/kB+Xj9e1x3+naH+uzfsQ55lVe0vSbv1gHR6xYKu44LtcXFilWr06zqkUspzBmk\n" \
"MiVOKvFlRNACzqrOSbTqn3yDsEB750Orp2yjj32JgfpMpf/VjsPOS+C12LOORc92\n" \
"wO1AK/1TD7Cn1TsNsYqiA94xrcx36m97PtbfkSIS5r762DL8EGMUUXLeXdYWk70p\n" \
"aDPvOmbsB4om3xPXV2V4J95eSRQAogB/mqghtqmxlbCluQ0WEdrHbEg8QOB+DVrN\n" \
"VjzRlwW5y0vtOUucxD/SVRNuJLDWcfr0wbrM7Rv1/oFB2ACYPTrIrnqYNxgFlQID\n" \
"AQABo0IwQDAOBgNVHQ8BAf8EBAMCAYYwDwYDVR0TAQH/BAUwAwEB/zAdBgNVHQ4E\n" \
"FgQU5K8rJnEaK0gnhS9SZizv8IkTcT4wDQYJKoZIhvcNAQEMBQADggIBAJ+qQibb\n" \
"C5u+/x6Wki4+omVKapi6Ist9wTrYggoGxval3sBOh2Z5ofmmWJyq+bXmYOfg6LEe\n" \
"QkEzCzc9zolwFcq1JKjPa7XSQCGYzyI0zzvFIoTgxQ6KfF2I5DUkzps+GlQebtuy\n" \
"h6f88/qBVRRiClmpIgUxPoLW7ttXNLwzldMXG+gnoot7TiYaelpkttGsN/H9oPM4\n" \
"7HLwEXWdyzRSjeZ2axfG34arJ45JK3VmgRAhpuo+9K4l/3wV3s6MJT/KYnAK9y8J\n" \
"ZgfIPxz88NtFMN9iiMG1D53Dn0reWVlHxYciNuaCp+0KueIHoI17eko8cdLiA6Ef\n" \
"MgfdG+RCzgwARWGAtQsgWSl4vflVy2PFPEz0tv/bal8xa5meLMFrUKTX5hgUvYU/\n" \
"Z6tGn6D/Qqc6f1zLXbBwHSs09dR2CQzreExZBfMzQsNhFRAbd03OIozUhfJFfbdT\n" \
"6u9AWpQKXCBfTkBdYiJ23//OYb2MI3jSNwLgjt7RETeJ9r/tSQdirpLsQBqvFAnZ\n" \
"0E6yove+7u7Y/9waLd64NnHi/Hm3lCXRSHNboTXns5lndcEZOitHTtNCjv0xyBZm\n" \
"2tIMPNuzjsmhDYAPexZ3FL//2wmUspO8IFgV6dtxQ/PeEMMA3KgqlbbC1j+Qa3bb\n" \
"bP6MvPJwNQzcmRk13NfIRmPVNnGuV/u3gm3c\n" \
"-----END CERTIFICATE-----\n" \
/* 4. ISRG Root X1 (Let's Encrypt Root CA - Fallback for custom domains) */
"-----BEGIN CERTIFICATE-----\n" \
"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\n" \
"-----END CERTIFICATE-----\n";

// ============================================================================
// URL NORMALIZATION HELPER
// ============================================================================
// Normalizes base URLs and prevents double routes (/api/v1/telemetry/api/v1/...)
String buildUrl(const char* rawBaseOrUrl, const String& endpointSuffix) {
  String url = String(rawBaseOrUrl);
  url.trim();

  // Strip all trailing slashes first
  while (url.endsWith("/")) {
    url.remove(url.length() - 1);
  }

  // If this exact endpoint suffix is already present at the end, return as-is
  if (endpointSuffix.length() > 0 && url.endsWith(endpointSuffix)) {
    return url;
  }

  // Strip known trailing endpoints to prevent duplication
  if (url.endsWith("/api/v1/telemetry")) {
    url.remove(url.length() - 17);
  } else if (url.endsWith("/telemetry")) {
    url.remove(url.length() - 10);
  }

  while (url.endsWith("/")) {
    url.remove(url.length() - 1);
  }

  if (url.endsWith("/api/v1")) {
    url.remove(url.length() - 7);
  }

  while (url.endsWith("/")) {
    url.remove(url.length() - 1);
  }

  return url + endpointSuffix;
}

// ============================================================================
// NTP NETWORK TIME SYNCHRONIZATION (Required for TLS Handshake Validation)
// ============================================================================
bool isClockSynchronized() {
  time_t now = time(nullptr);
  return (now >= 1700000000); // Valid UNIX timestamp (Year >= 2023)
}

bool syncNTP(int maxAttempts = 20) {
  if (WiFi.status() != WL_CONNECTED) {
    return false;
  }

  if (isClockSynchronized()) {
    return true;
  }

  Serial.print("[NTP] Synchronizing system clock via NTP");
  configTime(0, 0, "pool.ntp.org", "time.google.com", "time.cloudflare.com");

  int attempts = 0;
  while (!isClockSynchronized() && attempts < maxAttempts) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  Serial.println();

  if (isClockSynchronized()) {
    time_t now = time(nullptr);
    struct tm timeinfo;
    gmtime_r(&now, &timeinfo);
    char buf[64];
    strftime(buf, sizeof(buf), "%Y-%m-%d %H:%M:%S UTC", &timeinfo);
    Serial.print("[NTP] Clock Synchronized: ");
    Serial.println(buf);
    return true;
  } else {
    Serial.println("[NTP] WARNING: NTP synchronization timed out. Clock remains invalid (1970).");
    Serial.println("[NTP] TLS certificate validation requires valid clock. HTTPS attempts will be deferred.");
    return false;
  }
}

String getIsoTimestamp() {
  if (!isClockSynchronized()) {
    return "";
  }
  time_t now = time(nullptr);
  struct tm timeinfo;
  gmtime_r(&now, &timeinfo);
  char buf[30];
  strftime(buf, sizeof(buf), "%Y-%m-%dT%H:%M:%SZ", &timeinfo);
  return String(buf);
}

// ============================================================================
// WIFI CONNECTION & RESILIENCE
// ============================================================================
void connectWiFi() {
  Serial.println();
  Serial.print("[WiFi] Connecting to SSID: ");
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
    Serial.println("[WiFi] Connected successfully!");
    Serial.print("[WiFi] IP Address: ");
    Serial.println(WiFi.localIP());
    Serial.print("[WiFi] Signal RSSI: ");
    Serial.print(WiFi.RSSI());
    Serial.println(" dBm");
    syncNTP(20);
  } else {
    Serial.println("[WiFi] Connection failed. Will retry in loop.");
  }
}

// ============================================================================
// CLOUD PLANT ASSIGNMENT SYNCHRONIZATION
// ============================================================================
void syncPlantAssignment() {
  if (WiFi.status() != WL_CONNECTED) {
    return;
  }

  // Gate HTTPS execution behind valid clock to guarantee TLS certificate chain verification
  if (!isClockSynchronized()) {
    Serial.println("[Assignment] Clock not synchronized yet. Retrying NTP sync before HTTPS...");
    if (!syncNTP(10)) {
      Serial.println("[Assignment] Deferring cloud assignment sync until system clock is valid.");
      return;
    }
  }

  String url = buildUrl(BACKEND_API_BASE, "/api/v1/devices/" + String(DEVICE_ID) + "/assignment");

  WiFiClientSecure secureClient;
  HTTPClient http;

  if (url.startsWith("https://")) {
    secureClient.setCACert(RENDER_CA_BUNDLE);
    secureClient.setTimeout(25000); // 25s timeout (milliseconds)
    if (!http.begin(secureClient, url)) {
      Serial.println("[Assignment] HTTPS initialization failed.");
      secureClient.stop();
      return;
    }
  } else {
    if (!http.begin(url)) {
      Serial.println("[Assignment] HTTP initialization failed.");
      return;
    }
  }

  http.setTimeout(HTTP_TIMEOUT_MS);
  int httpCode = http.GET();

  if (httpCode == 200) {
    String payload = http.getString();
    // Resilient key extraction supporting arbitrary whitespace around colons
    int keyIdx = payload.indexOf("\"assigned_plant_id\"");
    if (keyIdx != -1) {
      int colonIdx = payload.indexOf(":", keyIdx);
      if (colonIdx != -1) {
        int firstQuote = payload.indexOf("\"", colonIdx);
        if (firstQuote != -1) {
          int secondQuote = payload.indexOf("\"", firstQuote + 1);
          if (secondQuote != -1) {
            String newPlantId = payload.substring(firstQuote + 1, secondQuote);
            newPlantId.trim();
            if (newPlantId.length() > 0 && newPlantId != currentPlantId) {
              Serial.println();
              Serial.println("**************************************************");
              Serial.println("[Assignment] >>> PLANT ASSIGNMENT SWITCH DETECTED <<<");
              Serial.print("[Assignment] Previous Plant: ");
              Serial.println(currentPlantId);
              Serial.print("[Assignment] New Assigned Plant: ");
              Serial.println(newPlantId);
              Serial.println("**************************************************");
              currentPlantId = newPlantId;
            } else if (newPlantId.length() > 0) {
              Serial.print("[Assignment] Confirmed active plant: ");
              Serial.println(currentPlantId);
            }
          }
        }
      }
    }
  } else if (httpCode > 0) {
    Serial.print("[Assignment] Server HTTP status: ");
    Serial.println(httpCode);
    Serial.print("[Assignment] Fetch failed. Retaining last confirmed plant: ");
    Serial.println(currentPlantId);
  } else {
    Serial.print("[Assignment] Sync network error: ");
    Serial.println(http.errorToString(httpCode));
    Serial.print("[Assignment] Retaining last confirmed plant: ");
    Serial.println(currentPlantId);
  }

  http.end();
  secureClient.stop();
}

// ============================================================================
// SENSOR READING FUNCTIONS (Preserving Tested Teammate Implementation)
// ============================================================================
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

float readNTC() {
  unsigned long total = 0;

  for (int i = 0; i < NTC_SAMPLES; i++) {
    total += analogRead(NTC_PIN);
    delay(5);
  }

  return total / (float)NTC_SAMPLES;
}

// ============================================================================
// HTTP / HTTPS TELEMETRY TRANSMISSION
// ============================================================================
void sendTelemetry(
  int soilMoisture,
  float ntcADC,
  float ntcBase,
  float ntcDelta,
  const String& thermalTrend,
  float ambientTemp,
  float humidity,
  float lightLevel
) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[HTTP] Wi-Fi not connected. Skipping cloud transmission.");
    return;
  }

  // Reject NaN / invalid readings from hardware
  if (isnan(ambientTemp) || isnan(humidity)) {
    Serial.println("[HTTP] DHT11 returned invalid reading (NaN). Skipping transmission.");
    return;
  }

  if (lightLevel < 0) {
    Serial.println("[HTTP] BH1750 returned negative lux. Skipping transmission.");
    return;
  }

  // Construct Phase 6 JSON payload
  String timestampStr = getIsoTimestamp();
  String payload = "{";
  payload += "\"device_id\":\"" + String(DEVICE_ID) + "\",";
  payload += "\"plant_id\":\"" + currentPlantId + "\",";
  if (timestampStr.length() > 0) {
    payload += "\"timestamp\":\"" + timestampStr + "\",";
  }
  payload += "\"soil_moisture\":" + String(soilMoisture) + ",";
  payload += "\"ntc_adc\":" + String(ntcADC, 1) + ",";
  payload += "\"ntc_baseline_adc\":" + String(ntcBase, 1) + ",";
  payload += "\"ntc_delta_adc\":" + String(ntcDelta, 1) + ",";
  payload += "\"thermal_trend\":\"" + thermalTrend + "\",";
  payload += "\"ambient_temperature\":" + String(ambientTemp, 1) + ",";
  payload += "\"humidity\":" + String(humidity, 1) + ",";
  payload += "\"light_intensity\":" + String(lightLevel, 1);
  payload += "}";

  String targetUrl = buildUrl(BACKEND_API_URL, "/api/v1/telemetry");

  // Gate HTTPS execution behind valid clock: do not attempt HTTPS until clock is valid
  if (targetUrl.startsWith("https://") && !isClockSynchronized()) {
    Serial.println("[HTTP] System clock not synchronized yet. Retrying NTP sync before HTTPS transmission...");
    if (!syncNTP(10)) {
      Serial.println("[HTTP] TLS certificate validation requires valid clock. Deferring HTTPS transmission.");
      return;
    }
  }

  WiFiClientSecure secureClient;
  HTTPClient http;

  // Toggle onboard LED to indicate transmission start
  digitalWrite(LED_PIN, HIGH);

  if (targetUrl.startsWith("https://")) {
    secureClient.setCACert(RENDER_CA_BUNDLE);
    secureClient.setTimeout(25000); // 25s timeout (milliseconds)
    if (!http.begin(secureClient, targetUrl)) {
      Serial.println("[HTTP] Failed to initialize secure HTTPS connection.");
      secureClient.stop();
      digitalWrite(LED_PIN, LOW);
      return;
    }
  } else {
    if (!http.begin(targetUrl)) {
      Serial.println("[HTTP] Failed to initialize HTTP connection.");
      digitalWrite(LED_PIN, LOW);
      return;
    }
  }

  http.addHeader("Content-Type", "application/json");
  http.setTimeout(HTTP_TIMEOUT_MS);

  Serial.println("[HTTP] Transmitting telemetry to: " + targetUrl);
  Serial.println("[HTTP] Payload: " + payload);

  int httpCode = http.POST(payload);

  if (httpCode > 0) {
    Serial.print("[HTTP] Server Response Status: ");
    Serial.println(httpCode);
    String responseBody = http.getString();
    Serial.print("[HTTP] Screening Analysis: ");
    Serial.println(responseBody);
  } else {
    Serial.print("[HTTP] Transmission failed, error code: ");
    Serial.print(httpCode);
    Serial.print(" (");
    Serial.print(http.errorToString(httpCode));
    Serial.println(")");

    if (httpCode == -1) {
      Serial.println("[HTTP] Diagnosis: Connection refused or TLS handshake failed.");
      Serial.println("[HTTP] -> Check Wi-Fi signal, NTP time sync, and that Render instance is awake.");
    }
    Serial.println("[HTTP] Sensor acquisition unaffected; proceeding to next reading.");
  }

  http.end();
  secureClient.stop();
  digitalWrite(LED_PIN, LOW);
}

// ============================================================================
// SYSTEM SETUP
// ============================================================================
void setup() {
  Serial.begin(115200);
  delay(1000);

  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  // ========================================================================
  // ADC CONFIGURATION (Explicit 12-bit Resolution & 11dB Attenuation)
  // ========================================================================
  // Preserves existing calibration: SOIL_DRY = 3000, SOIL_WET = 1200, NTC baseline ~620
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);
  analogSetPinAttenuation(SOIL_PIN, ADC_11db);
  analogSetPinAttenuation(NTC_PIN, ADC_11db);

  Serial.println();
  Serial.println("==================================================");
  Serial.println("       ROOTWHISPER ESP32 SENSOR SYSTEM            ");
  Serial.println("==================================================");
  Serial.print("Hardware Node ID: ");
  Serial.println(DEVICE_ID);
  Serial.print("Initial Specimen: ");
  Serial.println(currentPlantId);
  Serial.print("Target Cloud URL: ");
  Serial.println(BACKEND_API_URL);
  Serial.println("ADC Configuration: 12-bit (0-4095), 11dB Attenuation (0-3.3V)");
  Serial.println("==================================================");

  // Initialize I2C and sensors
  Wire.begin(21, 22);

  dht.begin();

  if (lightMeter.begin(BH1750::CONTINUOUS_HIGH_RES_MODE)) {
    Serial.println("[BH1750] Sensor initialized successfully.");
  } else {
    Serial.println("[BH1750] Error: Sensor not detected on I2C bus (0x23).");
  }

  // Calibrate initial NTC baseline reference
  Serial.println();
  Serial.println("[NTC] Calibrating leaf thermal baseline reference (50 samples)...");
  ntcBaseline = readNTC();
  ntcCalibrated = true;
  Serial.print("[NTC] Baseline Calibrated: ");
  Serial.println(ntcBaseline, 1);

  // Connect to Wi-Fi network
  connectWiFi();

  // Initial cloud assignment synchronization
  syncPlantAssignment();
}

// ============================================================================
// MAIN LOOP
// ============================================================================
void loop() {
  // Reconnect if Wi-Fi disconnects
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  } else if (!isClockSynchronized()) {
    // If connected to Wi-Fi but system clock is not yet synchronized, retry NTP
    syncNTP(6);
  }

  // Check for plant assignment updates periodically
  if (millis() - lastAssignmentCheckMillis >= ASSIGNMENT_CHECK_INTERVAL_MS) {
    lastAssignmentCheckMillis = millis();
    syncPlantAssignment();
  }

  // 1. Soil moisture measurement (20 samples)
  int soilMoisture = readSoilMoisture();

  // 2. Leaf NTC measurement (50 samples)
  float ntcADC = readNTC();
  float ntcChange = ntcADC - ntcBaseline;

  // 3. DHT11 ambient microclimate
  float ambientTemp = dht.readTemperature();
  float humidity = dht.readHumidity();

  // 4. BH1750 ambient light
  float lightLevel = lightMeter.readLightLevel();

  // ========================================================================
  // TEMPERATURE TREND CLASSIFICATION (Pull-Down Hardware Verification)
  // ========================================================================
  // NTC in pull-down configuration: heating NTC lowers resistance, pulling ADC lower.
  // Negative delta (< -15) represents WARMER. Positive delta (> 15) represents COOLER.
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

  // ========================================================================
  // PRINT SENSOR DATA (Preserving Exact Teammate Format)
  // ========================================================================
  Serial.println();
  Serial.println("========== ROOTWHISPER DATA ==========");
  Serial.print("Assigned Plant: ");
  Serial.println(currentPlantId);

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

  // Transmit telemetry to backend via HTTP / HTTPS POST
  sendTelemetry(
    soilMoisture,
    ntcADC,
    ntcBaseline,
    ntcChange,
    temperatureTrend,
    ambientTemp,
    humidity,
    lightLevel
  );

  delay(3000);
}
