/*
 * FERROSPHILE probe firmware v3 (as-built prototype)
 * Team Magic Monks, HackNation 2026
 *
 * Hardware (see "Ferrosphile Technical Handoff" spec):
 *   ESP32 DevKit V1
 *   Bottom compass + MPU6050  -> I2C bus 0: SDA D21, SCL D22
 *   Top compass               -> I2C bus 1: SDA D25, SCL D26
 *   Compass chips supported: QMC5883L (0x0D), QMC5883P (0x2C), HMC5883L (0x1E)
 *   74HC04 Pierce LC oscillator   -> VCC (pin 14) from D27, output 2Y (pin 4) to D34
 *   One push button               -> D14 to GND
 *
 * Button on D14:
 *   short press (50 ms to 1 s)  = ZERO (learn "nothing here", takes about 2 s)
 *   long press (1.2 s or more)  = RECORD on/off
 *
 * Serial monitor commands (115200 baud): z = zero, r = record on/off,
 *   i = info, s = scan I2C, d = compass debug, h = help
 *
 * Output: one CSV line per cycle (about 7 per second):
 *   timestamp_ms,dBx_nT,dBy_nT,dBz_nT,dB_mag_nT,freq_Hz,dfreq_Hz,tilt_deg,valid,ai_class,ai_conf,recording
 * Lines starting with '#' are status messages, not data.
 *
 * Only Wire.h is used. No sensor libraries needed.
 * Works on ESP32 Arduino core 2.x and 3.x.
 */

#include <Arduino.h>
#include <Wire.h>
#include <math.h>

#if __has_include("esp_arduino_version.h")
#include "esp_arduino_version.h"
#endif
#ifndef ESP_ARDUINO_VERSION_MAJOR
#define ESP_ARDUINO_VERSION_MAJOR 2
#endif

// Trained model from train_ferrosphile_ai.py (m2cgen).
// train_ferrosphile_ai.py writes "ferrosphile_rf_model.c" (a .c file, not .h). Put it in this
// sketch folder. m2cgen writes C code that does not compile as C++, so it must be a .c file.
// If the file is there it is used automatically. If not, the physics rules below are used.
#if __has_include("ferrosphile_rf_model.c")
#define HAVE_RF_MODEL 1
extern "C" void score(double *input, double *output);
extern "C" const int RF_CLASSES[];      // written by train_ferrosphile_ai.py
extern "C" const int RF_NUM_CLASSES;
#else
#define HAVE_RF_MODEL 0
#endif

// ===================== PINS (AS-BUILT) =====================
#define I2C0_SDA       21   // bus 0: bottom compass + MPU6050
#define I2C0_SCL       22
#define I2C1_SDA       25   // bus 1: top compass
#define I2C1_SCL       26
#define OSC_POWER_PIN  27   // powers 74HC04 pin 14 (VCC)
#define OSC_FREQ_PIN   34   // from 74HC04 pin 4 (2Y), input only
#define BTN_PIN        14   // push button to GND
#define TEST_CLK_PIN   32   // 1000 Hz bench test output

// ===================== SETTINGS =====================
#define BENCH_TEST_TONE   0        // 1 = output 1000 Hz on D32 (bench test without coil)

const uint32_t GATE_US          = 100000;  // frequency counting window (100 ms -> 10 Hz steps)
const uint32_t OSC_SETTLE_US    = 2500;    // wait after powering the oscillator
const uint32_t OSC_OFF_WAIT_US  = 1000;    // wait after switching the oscillator off
const int      MAG_AVG          = 2;       // compass samples averaged per cycle
const int      ZERO_CYCLES      = 16;      // cycles averaged when zeroing (about 2 s)
const float    MAX_TILT_DEV_DEG = 35.0f;   // reject readings tilted more than this from zero posture
const float    CONF_THRESHOLD   = 0.60f;   // below this the answer is "Uncertain" (-1)
const float    MIN_MAG_GATE_NT  = 300.0f;  // smallest magnetic change treated as real
const float    MIN_FREQ_GATE_HZ = 30.0f;   // smallest frequency change treated as real
const float    NOISE_SIGMAS     = 5.0f;    // gates = 5 x measured noise (if larger than the minimums)
const float    OSC_DEAD_HZ      = 5000.0f; // below this the oscillator is not running

static_assert(GATE_US <= 500000, "Gate too long: the 16-bit counter would overflow");

// ===================== I2C ADDRESSES =====================
#define QMC5883L_ADDR  0x0D
#define HMC5883L_ADDR  0x1E   // some GY-271 boards carry the older HMC5883L
#define QMC5883P_ADDR  0x2C   // newer QMC5883P chip (many new GY-271 boards)
#define MPU6050_ADDR   0x68   // 0x69 if the board pulls AD0 high (auto-detected)

// QMC5883L at +/-2 gauss: 12000 LSB per gauss -> 8.3333 nT per LSB
const float QMC_NT_PER_LSB = 8.3333f;
// QMC5883P at +/-8 gauss: 3750 LSB per gauss -> 26.667 nT per LSB
const float QMCP_NT_PER_LSB = 26.667f;
// HMC5883L at gain 1090 LSB per gauss -> 91.74 nT per LSB
const float HMC_NT_PER_LSB = 91.743f;

// ===================== COMPASS TYPES (declared before any function) =====================
enum MagType { MAG_NONE = 0, MAG_QMC, MAG_QMCP, MAG_HMC };

struct Mag {
  TwoWire *bus;
  const char *name;
  MagType type;
  bool noDrdy;      // chip never raises "data ready": read without waiting
  uint32_t fails;   // failed reads (for the 'd' debug command)
  uint8_t qmcpMode; // QMC5883P start-up that worked: 1 or 2, 0 = not measuring
};

Mag botMag = { &Wire, "Bottom compass (bus 0)", MAG_NONE, false, 0, 0 };
Mag topMag = { &Wire1, "Top compass (bus 1)", MAG_NONE, false, 0, 0 };

bool mpuOk = false;
uint8_t mpuAddr = MPU6050_ADDR;

// ===================== FREQUENCY COUNTER (PCNT hardware) =====================
#if ESP_ARDUINO_VERSION_MAJOR >= 3
#include "driver/pulse_cnt.h"
static pcnt_unit_handle_t pcntUnit = NULL;

static void counterInit() {
  pcnt_unit_config_t unitCfg = {};
  unitCfg.low_limit = -1;
  unitCfg.high_limit = 32767;
  pcnt_new_unit(&unitCfg, &pcntUnit);
  pcnt_glitch_filter_config_t filt = {};
  filt.max_glitch_ns = 1000;
  pcnt_unit_set_glitch_filter(pcntUnit, &filt);
  pcnt_chan_config_t chCfg = {};
  chCfg.edge_gpio_num = OSC_FREQ_PIN;
  chCfg.level_gpio_num = -1;
  pcnt_channel_handle_t ch = NULL;
  pcnt_new_channel(pcntUnit, &chCfg, &ch);
  pcnt_channel_set_edge_action(ch, PCNT_CHANNEL_EDGE_ACTION_INCREASE, PCNT_CHANNEL_EDGE_ACTION_HOLD);
  pcnt_unit_enable(pcntUnit);
  pcnt_unit_clear_count(pcntUnit);
  pcnt_unit_start(pcntUnit);
}
static void counterClear() { pcnt_unit_clear_count(pcntUnit); }
static int counterRead() {
  int c = 0;
  pcnt_unit_get_count(pcntUnit, &c);
  return c;
}
#else
#include "driver/pcnt.h"

static void counterInit() {
  pcnt_config_t cfg = {};
  cfg.pulse_gpio_num = OSC_FREQ_PIN;
  cfg.ctrl_gpio_num = PCNT_PIN_NOT_USED;
  cfg.channel = PCNT_CHANNEL_0;
  cfg.unit = PCNT_UNIT_0;
  cfg.pos_mode = PCNT_COUNT_INC;   // count rising edges
  cfg.neg_mode = PCNT_COUNT_DIS;
  cfg.lctrl_mode = PCNT_MODE_KEEP;
  cfg.hctrl_mode = PCNT_MODE_KEEP;
  cfg.counter_h_lim = 32767;
  cfg.counter_l_lim = 0;
  pcnt_unit_config(&cfg);
  pcnt_set_filter_value(PCNT_UNIT_0, 80);   // ignore pulses shorter than 1 us
  pcnt_filter_enable(PCNT_UNIT_0);
  pcnt_counter_pause(PCNT_UNIT_0);
  pcnt_counter_clear(PCNT_UNIT_0);
  pcnt_counter_resume(PCNT_UNIT_0);
}
static void counterClear() { pcnt_counter_clear(PCNT_UNIT_0); }
static int counterRead() {
  int16_t c = 0;
  pcnt_get_counter_value(PCNT_UNIT_0, &c);
  return c;
}
#endif

// ===================== COMPASS DRIVER (QMC5883L, QMC5883P, HMC5883L) =====================
static bool i2cPresent(TwoWire &bus, uint8_t addr) {
  bus.beginTransmission(addr);
  return bus.endTransmission() == 0;
}

static bool i2cWrite(TwoWire &bus, uint8_t addr, uint8_t reg, uint8_t val) {
  bus.beginTransmission(addr);
  bus.write(reg);
  bus.write(val);
  return bus.endTransmission() == 0;
}

static bool i2cRead(TwoWire &bus, uint8_t addr, uint8_t reg, uint8_t *buf, uint8_t n) {
  bus.beginTransmission(addr);
  bus.write(reg);
  if (bus.endTransmission(false) != 0) return false;
  if (bus.requestFrom((uint8_t)addr, n) != n) return false;
  for (uint8_t i = 0; i < n; i++) buf[i] = bus.read();
  return true;
}

// QMC5883P start-up. Same settings as Adafruit's tested driver:
// normal mode, 50 Hz, OSR 4, DSR 2 (control 1 = 0x55), +/-8 G with set/reset on (control 2 = 0x08).
// If the chip still reads all zeros, try continuous mode (0x57) after a soft reset.
static bool qmcpHasData(TwoWire &bus) {
  for (int i = 0; i < 6; i++) {                                  // wait up to about 120 ms
    delay(20);
    uint8_t b[6];
    if (i2cRead(bus, QMC5883P_ADDR, 0x01, b, 6)) {
      for (int k = 0; k < 6; k++) if (b[k]) return true;
    }
  }
  return false;
}

static bool qmcpStart(Mag &m) {
  TwoWire &bus = *m.bus;
  uint8_t id = 0;
  i2cRead(bus, QMC5883P_ADDR, 0x00, &id, 1);                     // chip ID, 0x80 expected
  // Attempt 1: exactly like Adafruit (mode first, then control 2)
  bool ok = i2cWrite(bus, QMC5883P_ADDR, 0x0A, 0x55);
  ok &= i2cWrite(bus, QMC5883P_ADDR, 0x0B, 0x08);
  if (ok && qmcpHasData(bus)) { m.qmcpMode = 1; return true; }
  // Attempt 2: soft reset, axis setup, continuous mode
  i2cWrite(bus, QMC5883P_ADDR, 0x0B, 0x80);
  delay(20);
  i2cWrite(bus, QMC5883P_ADDR, 0x29, 0x06);
  i2cWrite(bus, QMC5883P_ADDR, 0x0B, 0x08);
  ok = i2cWrite(bus, QMC5883P_ADDR, 0x0A, 0x57);
  if (ok && qmcpHasData(bus)) { m.qmcpMode = 2; return true; }
  m.qmcpMode = 0;
  Serial.printf("# %s: QMC5883P (ID 0x%02X) answers but does not measure (data stays 0)\n", m.name, id);
  return ok;                                                     // keep it so 'd' can show details
}

static bool magInit(Mag &m) {
  m.type = MAG_NONE;
  if (i2cPresent(*m.bus, QMC5883L_ADDR)) {
    bool ok = i2cWrite(*m.bus, QMC5883L_ADDR, 0x0B, 0x01);       // set/reset period
    ok &= i2cWrite(*m.bus, QMC5883L_ADDR, 0x09, 0x0D);           // OSR 512, 2 G, 200 Hz, continuous
    if (ok) m.type = MAG_QMC;
  } else if (i2cPresent(*m.bus, QMC5883P_ADDR)) {
    if (qmcpStart(m)) m.type = MAG_QMCP;
  } else if (i2cPresent(*m.bus, HMC5883L_ADDR)) {
    bool ok = i2cWrite(*m.bus, HMC5883L_ADDR, 0x00, 0x10);       // 1 sample, normal mode
    ok &= i2cWrite(*m.bus, HMC5883L_ADDR, 0x01, 0x20);           // gain 1090 LSB/G
    if (ok) m.type = MAG_HMC;
  }
  delay(10);
  return m.type != MAG_NONE;
}

// QMC5883L: wait for a new sample (DRDY), then read it. Returns false on timeout or overflow.
static bool qmcReadNew(Mag &m, float &x, float &y, float &z, uint32_t timeoutMs = 12) {
  uint32_t t0 = millis();
  uint8_t st = 0;
  while (!m.noDrdy) {
    if (!i2cRead(*m.bus, QMC5883L_ADDR, 0x06, &st, 1)) return false;
    if (st & 0x01) break;                                        // DRDY
    if (millis() - t0 > timeoutMs) { m.noDrdy = true; st = 0; break; }
    delayMicroseconds(300);
  }
  uint8_t b[6];
  if (!i2cRead(*m.bus, QMC5883L_ADDR, 0x00, b, 6)) return false;
  if (st & 0x02) return false;                                   // OVL: field out of range
  x = (int16_t)(b[0] | (b[1] << 8)) * QMC_NT_PER_LSB;
  y = (int16_t)(b[2] | (b[3] << 8)) * QMC_NT_PER_LSB;
  z = (int16_t)(b[4] | (b[5] << 8)) * QMC_NT_PER_LSB;
  return true;
}

// QMC5883P: status at 0x09 (bit 0 DRDY, bit 1 overflow), data X/Y/Z little-endian from 0x01.
static bool qmcpReadNew(Mag &m, float &x, float &y, float &z, uint32_t timeoutMs = 30) {
  uint32_t t0 = millis();
  uint8_t st = 0;
  while (!m.noDrdy) {
    if (!i2cRead(*m.bus, QMC5883P_ADDR, 0x09, &st, 1)) return false;
    if (st & 0x01) break;
    if (millis() - t0 > timeoutMs) { m.noDrdy = true; st = 0; break; }
    delayMicroseconds(300);
  }
  uint8_t b[6];
  if (!i2cRead(*m.bus, QMC5883P_ADDR, 0x01, b, 6)) return false;
  if (st & 0x02) return false;
  x = (int16_t)(b[0] | (b[1] << 8)) * QMCP_NT_PER_LSB;
  y = (int16_t)(b[2] | (b[3] << 8)) * QMCP_NT_PER_LSB;
  z = (int16_t)(b[4] | (b[5] << 8)) * QMCP_NT_PER_LSB;
  return true;
}

// HMC5883L: trigger one measurement, wait, read (data order is X, Z, Y, big-endian).
static bool hmcReadNew(Mag &m, float &x, float &y, float &z) {
  if (!i2cWrite(*m.bus, HMC5883L_ADDR, 0x02, 0x01)) return false;
  delay(7);
  uint8_t b[6];
  if (!i2cRead(*m.bus, HMC5883L_ADDR, 0x03, b, 6)) return false;
  int16_t rx = (int16_t)((b[0] << 8) | b[1]);
  int16_t rz = (int16_t)((b[2] << 8) | b[3]);
  int16_t ry = (int16_t)((b[4] << 8) | b[5]);
  if (rx == -4096 || ry == -4096 || rz == -4096) return false;   // overflow
  x = rx * HMC_NT_PER_LSB;
  y = ry * HMC_NT_PER_LSB;
  z = rz * HMC_NT_PER_LSB;
  return true;
}

static bool magReadRaw(Mag &m, float &x, float &y, float &z) {
  if (m.type == MAG_QMC) return qmcReadNew(m, x, y, z);
  if (m.type == MAG_QMCP) return qmcpReadNew(m, x, y, z);
  if (m.type == MAG_HMC) return hmcReadNew(m, x, y, z);
  return false;
}

static bool magReadNew(Mag &m, float &x, float &y, float &z) {
  bool ok = magReadRaw(m, x, y, z) && !(x == 0 && y == 0 && z == 0);   // all-zero = chip not measuring
  if (!ok) m.fails++;
  return ok;
}


// Throw away the sample that may have been measured while the coil was running.
static void magFlush(Mag &m) {
  if (m.type != MAG_QMC && m.type != MAG_QMCP) return;
  uint8_t b[6];
  float x, y, z;
  if (m.type == MAG_QMC) i2cRead(*m.bus, QMC5883L_ADDR, 0x00, b, 6);   // reading clears DRDY
  else i2cRead(*m.bus, QMC5883P_ADDR, 0x01, b, 6);
  magReadNew(m, x, y, z);                        // next sample may overlap the switch-off: discard
}

static const char *magLabel(const Mag &m) {
  switch (m.type) {
    case MAG_QMC: return " (QMC5883L at 0x0D)";
    case MAG_QMCP: return " (QMC5883P at 0x2C)";
    case MAG_HMC: return " (HMC5883L at 0x1E)";
    default: return "";
  }
}

// Debug: one read of a compass with its status register
static void magDebug(Mag &m) {
  uint8_t addr = m.type == MAG_QMC ? QMC5883L_ADDR : m.type == MAG_QMCP ? QMC5883P_ADDR :
                 m.type == MAG_HMC ? HMC5883L_ADDR : 0;
  if (!addr) { Serial.printf("# %s: not detected\n", m.name); return; }
  uint8_t st = 0;
  uint8_t streg = m.type == MAG_QMC ? 0x06 : m.type == MAG_QMCP ? 0x09 : 0x09;
  bool stOk = i2cRead(*m.bus, addr, streg, &st, 1);
  float x = 0, y = 0, z = 0;
  bool ok = magReadRaw(m, x, y, z);
  float b = sqrtf(x * x + y * y + z * z) / 1000.0f;
  Serial.printf("# %s%s: read %s, status 0x%02X%s, X=%.1f Y=%.1f Z=%.1f uT, |B|=%.1f uT, failed reads %lu%s\n",
                m.name, magLabel(m), ok ? "OK" : "FAIL", st, stOk ? "" : " (status read failed)",
                x / 1000.0f, y / 1000.0f, z / 1000.0f, b, (unsigned long)m.fails,
                m.noDrdy ? ", DRDY not used" : "");
  if (m.type == MAG_QMCP)
    Serial.printf("#   QMC5883P start-up: %s\n", m.qmcpMode == 1 ? "normal mode (Adafruit settings)" :
                  m.qmcpMode == 2 ? "continuous mode (fallback)" : "FAILED, chip not measuring");
}

// ===================== MPU6050 =====================
static bool mpuInit() {
  if (i2cPresent(Wire, 0x68)) mpuAddr = 0x68;
  else if (i2cPresent(Wire, 0x69)) mpuAddr = 0x69;
  else return false;
  bool ok = i2cWrite(Wire, mpuAddr, 0x6B, 0x00);        // wake up
  ok &= i2cWrite(Wire, mpuAddr, 0x1A, 0x03);            // low-pass filter about 44 Hz
  ok &= i2cWrite(Wire, mpuAddr, 0x1C, 0x00);            // +/-2 g
  delay(10);
  return ok;
}

static bool mpuReadAccel(float &ax, float &ay, float &az) {
  uint8_t b[6];
  if (!i2cRead(Wire, mpuAddr, 0x3B, b, 6)) return false;
  ax = (int16_t)((b[0] << 8) | b[1]);
  ay = (int16_t)((b[2] << 8) | b[3]);
  az = (int16_t)((b[4] << 8) | b[5]);
  return sqrtf(ax * ax + ay * ay + az * az) > 100.0f;
}

// ===================== STATE =====================
// Zero baseline
float zero_gx = 0, zero_gy = 0, zero_gz = 0, zero_freq = 0, zero_tilt = 0;
float zero_ax = 0, zero_ay = 0, zero_az = 1;        // gravity direction at zero (unit vector)
float magGate = MIN_MAG_GATE_NT, freqGate = MIN_FREQ_GATE_HZ;
float noiseMag = 0, noiseFreq = 0;
bool is_calibrated = false;

// Zeroing in progress (averaged over ZERO_CYCLES)
int zeroLeft = 0;
int zeroN = 0;
double zs_gx, zs_gy, zs_gz, zs_f, zs_t, zs_ax, zs_ay, zs_az;
double zq_gx, zq_gy, zq_gz, zq_f;

// Button
bool btnRawLast = false, btnDown = false, longDone = false;
uint32_t btnChangeMs = 0, btnDownMs = 0;
volatile bool zeroRequested = false;
uint8_t recording_flag = 0;

// ===================== BUTTON (short = zero, long = record) =====================
static void pollButton() {
  bool raw = (digitalRead(BTN_PIN) == LOW);
  uint32_t now = millis();
  if (raw != btnRawLast) { btnRawLast = raw; btnChangeMs = now; }
  if (now - btnChangeMs < 30) return;                   // debounce

  if (raw && !btnDown) {
    btnDown = true; btnDownMs = now; longDone = false;
  } else if (raw && btnDown) {
    if (!longDone && now - btnDownMs >= 1200) {
      recording_flag = recording_flag ? 0 : 1;
      longDone = true;
      Serial.printf("# RECORDING: %s\n", recording_flag ? "ON" : "OFF");
    }
  } else if (!raw && btnDown) {
    btnDown = false;
    uint32_t held = now - btnDownMs;
    if (!longDone) {
      if (held >= 50 && held <= 1000) zeroRequested = true;
      else if (held > 1000) Serial.println("# Button: press under 1 s to ZERO, hold 1.2 s to RECORD");
    }
  }
}

// ===================== FREQUENCY (oscillator ON for one gate) =====================
static float measureOscillatorHz() {
  digitalWrite(OSC_POWER_PIN, HIGH);
  delayMicroseconds(OSC_SETTLE_US);
  counterClear();
  int64_t t0 = esp_timer_get_time();
  while (esp_timer_get_time() - t0 < (int64_t)GATE_US) {
    pollButton();
  }
  int counts = counterRead();
  int64_t t1 = esp_timer_get_time();
  digitalWrite(OSC_POWER_PIN, LOW);
  if (counts <= 0) return 0.0f;
  return (float)((double)counts * 1e6 / (double)(t1 - t0));
}

// ===================== CLASSIFIER =====================
// Classes: 0 Background, 1 Steel, 2 Magnetite, 3 Non-ferrous, 4 Barren rock, -1 Uncertain
#if !HAVE_RF_MODEL
static float nearEdge(float v, float edge) {          // 0.8 if v sits within 15% of a threshold
  return (fabsf(v - edge) < 0.15f * edge) ? 0.8f : 1.0f;
}
#endif

static void predictMaterial(float dBx, float dBy, float dBz, float dB_mag, float dfreq,
                            int &out_class, float &out_conf) {
#if HAVE_RF_MODEL
  // Same feature order as FEATURES in train_ferrosphile_ai.py
  double in[7];
  in[0] = dBx; in[1] = dBy; in[2] = dBz; in[3] = dB_mag; in[4] = dfreq;
  in[5] = fabs(dfreq);
  in[6] = dB_mag / (fabs(dfreq) + 10.0);
  double out[8] = { 0 };                               // one probability per trained class
  score(in, out);
  int n = RF_NUM_CLASSES > 8 ? 8 : RF_NUM_CLASSES;
  int best = 0;
  for (int i = 1; i < n; i++) if (out[i] > out[best]) best = i;
  out_class = RF_CLASSES[best];                       // map position -> real label (0..4)
  out_conf = (float)out[best];
#else
  // Physics baseline. m and e are measured in "gates" (multiples of the noise-based threshold).
  float m = dB_mag / magGate;          // magnetic change
  float e = dfreq / freqGate;          // signed frequency change
  float ae = fabsf(e);
  bool magNone = m < 1.0f, magStrong = m >= 3.0f;
  bool eddy = ae >= 1.0f;

  if (magNone && !eddy) {
    out_class = 0; out_conf = (m < 0.7f && ae < 0.7f) ? 0.95f : 0.70f;
  } else if (magStrong && eddy && e < 0) {
    out_class = 1; out_conf = 0.88f;                 // steel: strong magnet + frequency drops
  } else if (magStrong && !eddy) {
    out_class = 2; out_conf = 0.84f;                 // magnetite: strong magnet, no eddy shift
  } else if (m < 1.5f && eddy && e > 0) {
    out_class = 3; out_conf = 0.86f;                 // copper/aluminium: frequency rises, little magnet
  } else if (!magNone && !magStrong && !eddy) {
    out_class = 4; out_conf = 0.68f;                 // weakly magnetic rock
  } else if (!magNone && !magStrong && eddy && e < 0) {
    out_class = 1; out_conf = 0.62f;                 // small or far steel
  } else {
    out_class = -1; out_conf = 0.45f;                // does not fit any pattern
  }
  // Lower confidence when a reading sits right on a threshold
  out_conf *= nearEdge(m, 1.0f) * nearEdge(m, 3.0f) * nearEdge(ae, 1.0f);
#endif
  if (out_conf < CONF_THRESHOLD) out_class = -1;
}

// ===================== INFO / HELP / SCAN =====================
static void scanBus(TwoWire &bus, const char *name) {
  Serial.printf("# I2C scan %s:", name);
  int n = 0;
  for (uint8_t a = 1; a < 127; a++) {
    if (i2cPresent(bus, a)) { Serial.printf(" 0x%02X", a); n++; }
  }
  Serial.println(n ? "" : " nothing found");
}

static void printHelp() {
  Serial.println("# Button D14: short press = ZERO, hold 1.2 s = RECORD on/off");
  Serial.println("# Serial: z = zero, r = record on/off, i = info, s = I2C scan, d = compass debug, h = help");
}

static void printInfo() {
  Serial.printf("# Firmware: Ferrosphile v3, ESP32 core %d.x, model: %s\n",
                ESP_ARDUINO_VERSION_MAJOR, HAVE_RF_MODEL ? "Random Forest" : "physics rules");
  Serial.printf("# Zero: %s, f0 = %.0f Hz, tilt0 = %.1f deg\n",
                is_calibrated ? "yes" : "no", zero_freq, zero_tilt);
  Serial.printf("# Noise: magnetic +/-%.0f nT, frequency +/-%.1f Hz\n", noiseMag, noiseFreq);
  Serial.printf("# Gates: magnetic %.0f nT, frequency %.0f Hz\n", magGate, freqGate);
  Serial.printf("# Recording: %s\n", recording_flag ? "ON" : "OFF");
}

static void startZero() {
  zeroLeft = ZERO_CYCLES;
  zeroN = 0;
  zs_gx = zs_gy = zs_gz = zs_f = zs_t = zs_ax = zs_ay = zs_az = 0;
  zq_gx = zq_gy = zq_gz = zq_f = 0;
  Serial.println("# ZEROING: hold the probe still, keep metal away (about 2 s)");
}

static void handleSerial() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == 'z' || c == 'Z') zeroRequested = true;
    else if (c == 'r' || c == 'R') {
      recording_flag = recording_flag ? 0 : 1;
      Serial.printf("# RECORDING: %s\n", recording_flag ? "ON" : "OFF");
    } else if (c == 'i' || c == 'I') printInfo();
    else if (c == 's' || c == 'S') { scanBus(Wire, "bus 0 (D21/D22)"); scanBus(Wire1, "bus 1 (D25/D26)"); }
    else if (c == 'd' || c == 'D') { magDebug(botMag); magDebug(topMag); }
    else if (c == 'h' || c == 'H' || c == '?') printHelp();
  }
}

// ===================== SETUP =====================
void setup() {
  Serial.begin(115200);
  delay(300);

  pinMode(OSC_POWER_PIN, OUTPUT);
  digitalWrite(OSC_POWER_PIN, LOW);      // coil off while sensors start
  pinMode(OSC_FREQ_PIN, INPUT);
  pinMode(BTN_PIN, INPUT_PULLUP);
  counterInit();

#if BENCH_TEST_TONE
  tone(TEST_CLK_PIN, 1000);
#endif

  Wire.begin(I2C0_SDA, I2C0_SCL, 100000);
  Wire1.begin(I2C1_SDA, I2C1_SCL, 100000);

  bool botOk = magInit(botMag);
  bool topOk = magInit(topMag);
  mpuOk = mpuInit();

  Serial.println();
  Serial.println("# ================ FERROSPHILE BOOT DIAGNOSTICS ================");
  Serial.printf("# Bottom Compass (Bus 0): %s%s\n", botOk ? "PASS" : "FAIL", magLabel(botMag));
  if (mpuOk) Serial.printf("# Tilt Sensor (Bus 0): PASS (MPU6050 at 0x%02X)\n", mpuAddr);
  else Serial.println("# Tilt Sensor (Bus 0): FAIL (MPU6050 not found at 0x68 or 0x69)");
  Serial.printf("# Top Compass (Bus 1): %s%s\n", topOk ? "PASS" : "FAIL", magLabel(topMag));
  if (botOk && topOk && botMag.type != topMag.type)
    Serial.println("# Note: the two compasses are different chips. Mount them facing the same way and zero often.");
  if (!botOk || !topOk || !mpuOk) {
    scanBus(Wire, "bus 0 (D21/D22)");
    scanBus(Wire1, "bus 1 (D25/D26)");
  }

  delay(50);
  magDebug(botMag);
  magDebug(topMag);

  float f = measureOscillatorHz();
  Serial.printf("# Oscillator (D27 -> D34): %.0f Hz %s\n", f, f >= OSC_DEAD_HZ ? "PASS" : "FAIL");
  if (f < OSC_DEAD_HZ)
    Serial.println("# Check: D27 to 74HC04 pin 14, pin 7 to GND, pin 4 to D34, coil leads, R1/R2/C1/C2");
#if BENCH_TEST_TONE
  Serial.println("# BENCH TEST: 1000 Hz on D32. Set BENCH_TEST_TONE 0 for real use.");
#endif
  printHelp();
  Serial.println("timestamp_ms,dBx_nT,dBy_nT,dBz_nT,dB_mag_nT,freq_Hz,dfreq_Hz,tilt_deg,valid,ai_class,ai_conf,recording");

  startZero();                           // auto-zero on startup
}

// ===================== MAIN LOOP =====================
void loop() {
  handleSerial();
  pollButton();
  if (zeroRequested) { zeroRequested = false; startZero(); }

  // ---- Phase 1: quiet phase, oscillator OFF, read compasses + tilt ----
  digitalWrite(OSC_POWER_PIN, LOW);
  delayMicroseconds(OSC_OFF_WAIT_US);
  magFlush(botMag);
  magFlush(topMag);

  float sb[3] = { 0, 0, 0 }, st[3] = { 0, 0, 0 };
  int nb = 0, nt = 0;
  for (int k = 0; k < MAG_AVG; k++) {
    float x, y, z;
    if (magReadNew(botMag, x, y, z)) { sb[0] += x; sb[1] += y; sb[2] += z; nb++; }
    if (magReadNew(topMag, x, y, z)) { st[0] += x; st[1] += y; st[2] += z; nt++; }
    pollButton();
  }
  bool r1 = nb > 0, r2 = nt > 0;
  float gx = 0, gy = 0, gz = 0;
  if (r1 && r2) {
    gx = sb[0] / nb - st[0] / nt;        // bottom minus top cancels Earth's field
    gy = sb[1] / nb - st[1] / nt;
    gz = sb[2] / nb - st[2] / nt;
  }

  float ax = 0, ay = 0, az = 0, tilt_deg = 0, tilt_dev = 0;
  bool r3 = mpuOk && mpuReadAccel(ax, ay, az);
  if (r3) {
    float a = sqrtf(ax * ax + ay * ay + az * az);
    ax /= a; ay /= a; az /= a;
    tilt_deg = acosf(constrain(az, -1.0f, 1.0f)) * 57.29578f;
    // Angle between now and the zero posture (catches tilt in any direction)
    float dot = ax * zero_ax + ay * zero_ay + az * zero_az;
    tilt_dev = acosf(constrain(dot, -1.0f, 1.0f)) * 57.29578f;
  }

  // ---- Phase 2: oscillator ON for one gate, count frequency ----
  float freq_hz = measureOscillatorHz();
  bool oscOk = freq_hz >= OSC_DEAD_HZ;

  // ---- Zeroing: average ZERO_CYCLES readings and measure noise ----
  if (zeroLeft > 0) {
    if (r1 && r2 && oscOk) {
      zeroN++;
      zs_gx += gx; zs_gy += gy; zs_gz += gz; zs_f += freq_hz; zs_t += tilt_deg;
      zq_gx += (double)gx * gx; zq_gy += (double)gy * gy; zq_gz += (double)gz * gz;
      zq_f += (double)freq_hz * freq_hz;
      zs_ax += ax; zs_ay += ay; zs_az += az;
    }
    zeroLeft--;
    if (zeroLeft == 0) {
      if (zeroN >= ZERO_CYCLES / 2) {
        double n = zeroN;
        zero_gx = zs_gx / n; zero_gy = zs_gy / n; zero_gz = zs_gz / n;
        zero_freq = zs_f / n; zero_tilt = zs_t / n;
        double vx = zq_gx / n - zero_gx * zero_gx;
        double vy = zq_gy / n - zero_gy * zero_gy;
        double vz = zq_gz / n - zero_gz * zero_gz;
        double vf = zq_f / n - (double)zero_freq * zero_freq;
        noiseMag = sqrt(fmax(0.0, vx) + fmax(0.0, vy) + fmax(0.0, vz));
        noiseFreq = sqrt(fmax(0.0, vf));
        magGate = fmaxf(NOISE_SIGMAS * noiseMag, MIN_MAG_GATE_NT);
        freqGate = fmaxf(NOISE_SIGMAS * noiseFreq, MIN_FREQ_GATE_HZ);
        if (r3) {
          float a = sqrtf(zs_ax * zs_ax + zs_ay * zs_ay + zs_az * zs_az);
          if (a > 0.1f) { zero_ax = zs_ax / a; zero_ay = zs_ay / a; zero_az = zs_az / a; }
        }
        is_calibrated = true;
        Serial.printf("# ZEROED: f0 = %.0f Hz, noise +/-%.0f nT and +/-%.1f Hz, gates %.0f nT / %.0f Hz\n",
                      zero_freq, noiseMag, noiseFreq, magGate, freqGate);
      } else {
        Serial.println("# ZERO FAILED: sensors or oscillator not reading. Check wiring, then press ZERO again.");
      }
    }
  }

  // ---- Features ----
  float dBx = gx - zero_gx;
  float dBy = gy - zero_gy;
  float dBz = gz - zero_gz;
  float dB_mag = sqrtf(dBx * dBx + dBy * dBy + dBz * dBz);
  float dfreq = oscOk ? freq_hz - zero_freq : 0.0f;

  static uint32_t lastWarn = 0;
  if ((!r1 || !r2 || !oscOk) && millis() - lastWarn > 3000) {
    lastWarn = millis();
    if (!r1 || !r2)
      Serial.printf("# WARNING: %s%s%s not reading, so dB columns are 0. Type d for details.\n",
                    !r1 ? "bottom compass" : "", (!r1 && !r2) ? " and " : "", !r2 ? "top compass" : "");
    if (!oscOk) Serial.println("# WARNING: coil oscillator not running (freq below 5 kHz). Run osc_test.ino.");
  }

  bool tiltOk = !r3 || tilt_dev <= MAX_TILT_DEV_DEG;
  int valid = (is_calibrated && zeroLeft == 0 && r1 && r2 && oscOk && tiltOk) ? 1 : 0;

  // ---- Phase 3: on-device answer ----
  int ai_class = -1;
  float ai_conf = 0.0f;
  if (valid) predictMaterial(dBx, dBy, dBz, dB_mag, dfreq, ai_class, ai_conf);

  // ---- Phase 4: CSV line ----
  Serial.printf("%lu,%.1f,%.1f,%.1f,%.1f,%.1f,%.1f,%.1f,%d,%d,%.2f,%d\n",
                (unsigned long)millis(), dBx, dBy, dBz, dB_mag, freq_hz, dfreq, tilt_deg,
                valid, ai_class, ai_conf, recording_flag);
}
