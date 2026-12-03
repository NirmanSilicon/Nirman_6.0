# SmartPPE — Warden's Eye

### AI & IoT-Based Workplace Safety Monitoring System

**SmartPPE — Warden's Eye** is an AI and IoT-based workplace and industrial safety monitoring system designed to improve employee safety through camera-based Personal Protective Equipment (PPE) detection, RFID-based worker identification, supplementary environmental hazard monitoring, and centralized incident management.

The system integrates ESP32 IoT hardware, computer vision, backend services, a database, and role-based monitoring dashboards to provide a unified workplace safety solution across industrial facilities, warehouses, construction sites, laboratories, and restricted operational zones.

> **Important Prototype Disclaimer:**
> - SmartPPE uses **camera-based PPE detection** and **station/checkpoint RFID worker identification**. It does **not** use smart helmets or helmet-mounted sensors.
> - The smoke and flame sensors included in the hardware prototype are **supplementary prototype demonstration components** and must not be described or relied upon as certified industrial life-safety instruments.

---

## 1. Problem Statement & Project Objectives

### Problem Statement
Industrial and workplace environments require continuous compliance with Personal Protective Equipment (PPE) rules, controlled zone access, rapid awareness of environmental anomalies, and accountable incident verification. Manual supervision alone cannot continuously monitor every entry checkpoint or operational zone, and unverified alerts can lead to either missed hazards or alert fatigue.

### Project Objectives
- **RFID Worker Identification:** Identify workers at workplace checkpoints and zones using 13.56 MHz RFID cards and ESP32 + MFRC522 readers.
- **Camera-Based PPE Detection:** Detect missing or properly worn safety equipment (such as safety helmets and high-visibility vests) using a computer vision model.
- **Supplementary Hazard Monitoring:** Demonstrate environmental hazard alerts using ESP32-connected smoke and flame sensor modules.
- **Centralized Incident Management:** Automatically generate, deduplicate, and track safety incidents from PPE violations, environmental alerts, and unknown RFID scans.
- **Role-Based Dashboards & Verification:** Enforce a three-tier role hierarchy (`WORKER`, `SUPERVISOR`, `ADMINISTRATOR`) where supervisors verify and resolve incidents within their assigned zones and administrators maintain system-wide oversight.
- **Tamper-Evident Incident Records:** Maintain verifiable incident integrity using canonical SHA-256 cryptographic hashing and hash chaining (with blockchain anchoring planned as a future extension).
- **Scalable Multi-Device & Multi-Camera Architecture:** Support multiple ESP32 units and multiple camera feeds across workplace zones.

---

## 2. Three User Roles

SmartPPE enforces a three-tier role hierarchy (detailed in [`docs/SECURITY_AND_ROLES.md`](docs/SECURITY_AND_ROLES.md)):

| Role | Scope | Core Responsibilities |
|---|---|---|
| **`WORKER`** | Personal (Self) | View own worker profile, assigned workplace zone, personal PPE compliance status, safety notifications, and personal incident history. |
| **`SUPERVISOR`** | Assigned Workplace Zones | Monitor assigned zones, view workers and active RFID presence in assigned zones, receive live zone alerts, review incident evidence, and verify, reject, or resolve incidents in assigned zones. Read-only access to assigned-zone workers (cannot create/delete workers). |
| **`ADMINISTRATOR`** *(Higher Authority)* | System-Wide | Full system overview, create/manage workers and supervisors, manage workplace zones and supervisor-zone assignments, register and monitor ESP32 devices and cameras, view all incidents and advanced analytics, verify record integrity, and review system audit logs. |

---

## 3. Core System Modules & Seven Main Capabilities

### System Modules

| Module | Description |
|---|---|
| **RFID Identification** | Identifies registered workers via MFRC522 RFID readers and records zone scan logs |
| **Camera PPE Detection** | Processes camera frames via the ML pipeline and submits structured PPE detection events |
| **Environmental Monitoring** | Monitors supplementary smoke and flame sensors via ESP32 |
| **Backend & API Layer** | Authenticates users/devices/services, validates payloads, applies incident rules, and serves REST/real-time APIs |
| **Database Layer** | Stores users, workers, zones, zone assignments, devices, cameras, logs, detections, incidents, evidence, and audit trails |
| **Role-Based Dashboards** | Provides dedicated views for Workers, Supervisors, and Administrators |
| **Tamper-Evident Integrity Layer** | Proposed SHA-256 canonical incident hashing and hash chaining (with optional future blockchain anchoring) |

### Core Project Capabilities & Verification Status

All core capabilities across Phases 1–15, MongoDB Atlas Cloud Sync, Dual-Camera YOLOv11 Streaming, Role-Based Access (`Higher Authority` & `Supervisor`), Historical Archive, and Real-Time Mobile Phone Push + Loud Fire Siren Alerts are **implemented and verified**:

| # | Core Project Capability | Current Repository Status | Verified Implementation |
|---|---|---|---|
| 1 | **Real-Time Dashboard & Mobile Alerts** | `IMPLEMENTED & VERIFIED` | Socket.IO zone-isolated rooms (`socket.server.js`), Web Push (`push.service.js`), self-hosted mobile SSE + `ntfy` push relay (`mobileAlert.service.js`), and zero-install mobile fire siren receiver (`frontend/phone.html`). |
| 2 | **Advanced Safety Analytics & History** | `IMPLEMENTED & VERIFIED` | Compliance trends, zone risk breakdown (`/api/dashboard/*`), Recorded AI Detections (`#rec-videos`), RFID Attendance Summary + CSV (`#rec-attendance`), and Incident & Audit Archive (`#rec-reports`). |
| 3 | **Simultaneous Multi-Camera YOLOv11 AI** | `IMPLEMENTED & VERIFIED` | `app/video/web_streamer.py` streams `CAM_001` (Laptop Webcam) and `CAM_002` (Smartphone Wi-Fi IP Camera) simultaneously at ~26 FPS with 6-stage false-detection reduction (`ml-model/src/reliability_pipeline.py`). |
| 4 | **Multiple ESP32 Device Support** | `IMPLEMENTED & VERIFIED` | Complete ESP32 C++ firmware (`hardware/esp32/smartppe_node/smartppe_node.ino`) for MFRC522 RFID + MQ-2 Smoke + IR Flame + 30s heartbeat + NVS offline queue, authenticated via `X-Device-Key`. |
| 5 | **Role-Based Access Control (Higher Authority & Supervisor)** | `IMPLEMENTED & VERIFIED` | Higher Authority (`ADMINISTRATOR`) creates custom Supervisor IDs & Passwords (`/api/admin/supervisors`, `#supervisors`), assigns workplace zones, and enforces strict zone-level data isolation. |
| 6 | **Tamper-Evident Incident Records & Manual SOS** | `IMPLEMENTED & VERIFIED` | Canonical SHA-256 hash chain (`recordHash` + `previousHash`), `/api/incidents/:id/verify-integrity`, 120-second grace self-resolution timer (`warningEscalation.service.js`), and honest Manual SOS summary (`/api/incidents/:id/sos`). |
| 7 | **Hybrid Cloud + Offline-First MongoDB Architecture** | `IMPLEMENTED & VERIFIED` | MongoDB Atlas Cloud primary connection with public DNS SRV resolution, automatic Local MongoDB (`127.0.0.1:27017`) fallback (`db.js`), and `SyncOutbox` idempotent edge-to-cloud synchronization (`cloudSync.service.js`). |

---

## 4. Hardware Components

Detailed wiring and hardware safety notes are documented in [`docs/HARDWARE_SETUP.md`](docs/HARDWARE_SETUP.md) and [`hardware/circuit-diagrams/ESP32_PINOUT.md`](hardware/circuit-diagrams/ESP32_PINOUT.md).

- **ESP32 Development Board** (Wi-Fi-enabled microcontroller node running `hardware/esp32/smartppe_node/smartppe_node.ino`)
- **MFRC522 (RC522) 13.56 MHz RFID Reader** (connected via 3.3V SPI)
- **Compatible 13.56 MHz ISO/IEC 14443A RFID Cards / Tags**
- **Smoke Sensor Module (MQ-2)** (supplementary prototype demonstration component with voltage divider on GPIO 34)
- **IR Flame Sensor Module** (supplementary prototype demonstration component on GPIO 35)
- **Dual Camera Inputs** (`CAM_001` Laptop Webcam + `CAM_002` Smartphone Wi-Fi IP Stream)

---

## 5. Technology Stack Status

| Component | Technology | Current Verification Status |
|---|---|---|
| **Microcontroller Firmware** | ESP32 (Arduino / C++ with MFRC522, ArduinoJson, Preferences NVS) | `IMPLEMENTED` (`hardware/esp32/smartppe_node/smartppe_node.ino`) |
| **ML / Computer Vision** | Ultralytics YOLOv11 (`ppe_best.pt`, `yolo11n.pt`, `fire_smoke_best.pt`) + 6-Stage Reliability Pipeline | `IMPLEMENTED & VERIFIED` (`app/*`, `ml-model/src/reliability_pipeline.py`) |
| **Backend API** | Node.js + Express 5 + Zod + Helmet + CORS + Rate Limiting | `IMPLEMENTED & VERIFIED` (`48/48` automated tests passing across 8 suites) |
| **Database & Cloud Sync** | MongoDB Atlas Cloud + Local MongoDB 7.0 Fallback + Mongoose + `SyncOutbox` | `IMPLEMENTED & VERIFIED` (`backend/src/config/db.js`, `cloudSync.service.js`) |
| **Authentication & RBAC** | JWT (`Bearer`) + `bcryptjs` + Higher Authority Supervisor Provisioning + Zone Isolation | `IMPLEMENTED & VERIFIED` (`/api/auth/*`, `/api/admin/supervisors`) |
| **Real-Time & Mobile Alerts** | Socket.IO + Web Push (VAPID) + `ntfy` Mobile Push + Live Mobile Fire Siren PWA (`phone.html`) | `IMPLEMENTED & VERIFIED` (`socket.server.js`, `mobileAlert.service.js`, `frontend/phone.html`) |
| **Frontend Web Console** | Responsive React 18 SPA (`frontend/index.html`, `frontend/sw.js`, `frontend/phone.html`) | `IMPLEMENTED & VERIFIED` (Served directly on `http://localhost:5000`) |
| **Tamper-Evident Ledger** | Canonical SHA-256 Hash Chain (`recordHash` / `previousHash`) + Simulated Cloud Anchor | `IMPLEMENTED & VERIFIED` (`integrity.service.js`, `saas.routes.js`) |
| **Version Control** | Git & GitHub (`blankheads` team branch) | `VERIFIED` |

---

## 6. System Workflow

1. **Worker Identification:** A worker taps an RFID card on an RC522 reader connected to an ESP32 node.
2. **RFID Ingestion:** The ESP32 sends `POST /api/rfid/scan` with `deviceCode` and `rfidUid` (authenticated via `X-Device-Key`).
3. **Worker Resolution & Cooldown:** The backend resolves the registered worker, enforces a duplicate-scan cooldown window, records the scan in `rfidLogs`, and flags unknown cards.
4. **Camera PPE Detection:** The ML inference service processes camera frames and submits structured detections to `POST /api/detections` (authenticated via `X-ML-Service-Key`).
5. **Environmental Monitoring:** The ESP32 samples smoke and flame sensors and sends threshold events to `POST /api/sensors/events`.
6. **Incident Generation & Deduplication:** When a PPE violation, smoke/flame hazard, or repeated unknown RFID event meets configured rules (and is outside the deduplication cooldown window), the backend creates or updates an incident record.
7. **Real-Time Notification:** Connected Supervisor and Administrator dashboards receive instant updates for their permitted workplace zones.
8. **Supervisor Verification & Integrity Hashing:** An authorized supervisor reviews incident details and evidence, then verifies (`VERIFIED`), rejects (`REJECTED`), or resolves (`RESOLVED`) the incident. Upon verification, the backend computes a canonical SHA-256 `recordHash` chained to `previousHash` and records an audit log entry.

---

## 7. Repository Directory Structure

### 7.1 Actual Current Repository Files (Verified)

```text
Warden-s-Eye/
├── app/                              # Python Desktop ML Safety App & Backend Bridge
│   ├── detection/
│   │   ├── fire_detector.py          # YOLOv11 fire & smoke inference engine
│   │   └── ppe_detector.py           # YOLOv11 PPE & person tracking engine (custom PPE + fallback support)
│   ├── events/
│   │   ├── backend_client.py         # Non-blocking HTTP bridge to POST /api/detections & /api/cameras/heartbeat
│   │   └── manager.py                # Violation cooldown & snapshot evidence capture manager
│   ├── safety/
│   │   └── engine.py                 # Frame-level safety level evaluation (SAFE / WARNING / CRITICAL)
│   ├── ui/
│   │   ├── overlay.py                # OpenCV bounding-box & HUD overlay renderer
│   │   └── window.py                 # Tkinter desktop UI (Webcam, Video File, Smartphone Wi-Fi Stream)
│   ├── utils/
│   │   └── logger.py                 # Console & file logging utility
│   ├── video/
│   │   └── source.py                 # Multi-source video capture (Webcam, File, Smartphone HTTP/RTSP stream)
│   └── config.py                     # Canonical model paths (ml-model/models/) & backend API configuration
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                 # Primary Local MongoDB connection & graceful shutdown
│   │   │   └── env.js                # Environment variable loader
│   │   ├── controllers/
│   │   │   ├── admin.controller.js   # Admin overview, zone/supervisor CRUD & audit logs
│   │   │   ├── auth.controller.js    # Register, login, getMe, logout
│   │   │   ├── camera.controller.js  # Camera registry, Wi-Fi stream probe & camera heartbeat
│   │   │   ├── detection.controller.js # POST /api/detections (SAFE/UNCERTAIN/VIOLATION & RFID correlation)
│   │   │   ├── device.controller.js  # ESP32 device registration, key rotation & heartbeat
│   │   │   ├── rfid.controller.js    # POST /api/rfid/scan & worker zone presence
│   │   │   ├── sensor.controller.js  # POST /api/sensors/events (supplementary smoke & flame)
│   │   │   ├── worker.controller.js  # Role/zone-scoped worker queries & Admin write CRUD
│   │   │   └── zone.controller.js    # Role/zone-scoped workplace zone queries
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js    # JWT verification, RBAC & zone context
│   │   │   ├── deviceAuth.middleware.js # Constant-time SHA-256 X-Device-Key verification
│   │   │   ├── error.middleware.js   # Centralized error & 404 handler
│   │   │   ├── mlAuth.middleware.js  # Constant-time X-ML-Service-Key verification
│   │   │   └── validate.middleware.js# Zod request schema validator
│   │   ├── models/                   # All 12 canonical Mongoose models (User, Zone, Worker, ZoneAssignment,
│   │   │                             # AuditLog, Device, Camera, RfidLog, PpeDetection, SensorEvent, Incident, IncidentEvidence)
│   │   ├── routes/                   # Express route modules (/api/auth, /api/users, /api/workers, /api/zones,
│   │   │                             # /api/admin, /api/devices, /api/rfid, /api/sensors, /api/cameras, /api/detections)
│   │   ├── scripts/
│   │   │   ├── seed-demo.js          # Seeds Local MongoDB with Admin, Supervisor, Workers, Zones, ESP32_001 & CAM_001
│   │   │   ├── smartphone-camera-mock-runner.js # Smartphone Wi-Fi stream probe & mock detection runner
│   │   │   ├── start-local-mongo.js  # Local MongoDB 7.0 daemon launcher (127.0.0.1:27017)
│   │   │   └── verify-db-connection.js # Local MongoDB diagnostic script
│   │   ├── services/
│   │   │   ├── audit.service.js      # Append-only audit logger with recursive secret redaction
│   │   │   ├── heartbeatMonitor.service.js # 90-second offline timeout monitor for ESP32 devices & cameras
│   │   │   └── mockMl.service.js     # Clearly labelled [MOCK_ML_DETECTION] generator
│   │   ├── utils/
│   │   │   ├── AppError.js           # Custom operational HTTP error class
│   │   │   └── apiResponse.js        # Canonical JSON response envelope
│   │   ├── validators/               # Strict Zod schemas for auth, admin, worker, device, rfid, sensor, camera & detection
│   │   ├── app.js                    # Express app, Helmet, CORS, rate limiters & routes
│   │   └── server.js                 # HTTP server bootstrap, heartbeat monitor & SIGINT/SIGTERM handling
│   ├── tests/
│   │   ├── admin-crud.test.js        # Phase 2: 7 tests for all 12 models, Admin CRUD & audit redaction
│   │   ├── foundation.test.js        # Phase 1: 10 tests for Auth, RBAC & zone isolation
│   │   ├── hardware-ingestion.test.js# Phase 3: 7 tests for ESP32 auth, RFID scans, sensors & 90s heartbeat timeout
│   │   └── ml-detection.test.js      # Phase 4: 5 tests for Smartphone Wi-Fi stream, X-ML-Service-Key, SAFE/UNCERTAIN/VIOLATION & mock ML
│   ├── .env.example
│   ├── .gitignore
│   └── package.json
├── docs/                             # Canonical project specification, architecture, API, DB, hardware, ML & testing docs
│   └── plan.md                       # Master 15-phase roadmap & implementation tracker
├── ml-model/                         # Canonical AI/ML Model Weights & Prototype Experiments
│   ├── experiments/                  # 11 standalone prototype & training verification scripts
│   ├── models/
│   │   ├── fire_smoke_best.pt        # Trained YOLOv11 fire & smoke weights ({0: 'smoke', 1: 'fire'})
│   │   └── yolo11n.pt                # Base YOLOv11n person/COCO weights (fallback until ppe_best.pt is added)
│   ├── README.md                     # Model inventory, architecture integration & setup instructions
│   └── requirements.txt              # Python ML dependencies (ultralytics, opencv-python, pillow, numpy)
├── .env.example                      # Placeholder environment variable template (no secrets)
├── .gitignore                        # Git ignore rules protecting secrets, builds, __pycache__ & local DB data
├── IMPLEMENTATION_PLAN.md            # Root phase-wise implementation checklist & architecture blueprint
├── README.md                         # Project overview and documentation index
├── SMARTPPE_TECHNICAL_AUDIT.md       # Complete technical & documentation audit report
└── run.py                            # Main entry point for the SmartPPE Python Desktop ML application
```

### 7.2 Frontend, Hardware & Mobile Alert Modules (Implemented)

```text
Nirman_6.0/
├── frontend/
│   ├── index.html                    # Complete Role-Based Web Console (Higher Authority & Supervisor)
│   ├── phone.html                    # Zero-Install Mobile Safety Notification & Loud Fire Siren Receiver
│   └── sw.js                         # Web Push Service Worker (push + notificationclick handlers)
└── hardware/
    ├── esp32/smartppe_node/
    │   ├── smartppe_node.ino         # Production ESP32 Firmware (MFRC522 + Smoke + Flame + Offline NVS Queue)
    │   └── config.example.h          # Wi-Fi & X-Device-Key template (copy to git-ignored config.h)
    └── circuit-diagrams/
        └── ESP32_PINOUT.md           # Full GPIO wiring & 3.3V divider safety guide
```

---

## 8. Documentation Index

All project documentation is maintained in the [`docs/`](docs/) directory:

- **Project Specification:** [`docs/ps.md`](docs/ps.md)
- **System Architecture:** [`docs/Architecture.md`](docs/Architecture.md)
- **Canonical API Documentation:** [`docs/ApiDocumentation.md`](docs/ApiDocumentation.md)
- **Logical Database Schema:** [`docs/DataBase.md`](docs/DataBase.md)
- **Security & Role-Based Access Control:** [`docs/SECURITY_AND_ROLES.md`](docs/SECURITY_AND_ROLES.md)
- **Hardware & ESP32 Setup Guide:** [`docs/HARDWARE_SETUP.md`](docs/HARDWARE_SETUP.md)
- **AI/ML Camera Integration Guide:** [`docs/ML_INTEGRATION.md`](docs/ML_INTEGRATION.md)
- **Testing Strategy & Test Cases:** [`docs/TESTING.md`](docs/TESTING.md)
- **Deployment & Demo Guide:** [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
- **Development Workflow & Team Guide:** [`docs/DEVELOPMENT_WORKFLOW.md`](docs/DEVELOPMENT_WORKFLOW.md)
- **Technical Audit Report:** [`SMARTPPE_TECHNICAL_AUDIT.md`](SMARTPPE_TECHNICAL_AUDIT.md)

---

## 9. Quick Start — Running the Full Project & Test Suite

### 9.1 Prerequisites
- **Node.js** `>= 20.0.0` (verified on Node.js `v24.13.0`)
- **Python** `>= 3.10` with `pip install -r ml-model/requirements.txt`
- **MongoDB** (MongoDB Atlas Cloud URI or Local MongoDB `127.0.0.1:27017`; automated tests use `mongodb-memory-server` automatically)

### 9.2 Installation & Configuration
```bash
cd backend
npm install
cp .env.example .env
# Edit backend/.env with your MONGODB_URI, JWT_SECRET, and ML_SERVICE_API_KEY
npm run seed:demo
```

### 9.3 Starting All Services
```bash
# 1. Start Node.js Backend + Web Console + Socket.IO + Mobile Alert Broker (http://localhost:5000):
npm --prefix backend start

# 2. Start Multi-Camera YOLOv11 Vision Stream Server (http://127.0.0.1:8765):
python app/video/web_streamer.py
```
Open **`http://localhost:5000`** in your browser. For real-time mobile phone notifications and loud fire emergency sirens, open **`http://localhost:5000/#notifications`** and scan the QR code or subscribe via the `ntfy` app (`https://ntfy.envs.net`, topic `wardens-eye`).

### 9.4 Running the Automated Test Suite (48 Backend Tests + ML Reliability Tests)
```bash
npm --prefix backend test
```
*(Runs all 48 integration, security, RBAC, ESP32 ingestion, ML detection, 120s grace escalation, SHA-256 hash chain, and offline-to-cloud sync tests across 8 test suites.)*

---

## 10. Limitations & Safety Disclaimers

1. **Camera PPE Detection vs. Worker Identity:** Camera-based PPE object detection identifies visible safety equipment and compliance states (`helmet`, `no_helmet`, `safety_vest`, `no_safety_vest`), **not** a specific named worker. `workerId` remains `null` on camera detections unless linked through a verified identification mechanism.
2. **Supplementary Prototype Sensors:** Smoke and flame sensor modules are included strictly for prototype hazard-alert demonstration. They are not calibrated or certified for real industrial fire/gas life-safety protection.
3. **Tamper-Evident Records vs. Blockchain:** Incident integrity is designed around canonical SHA-256 hashing and hash chaining first; on-chain blockchain anchoring is a planned future extension and is not currently implemented.

---

**Project Name:** SmartPPE — Warden's Eye  
**Category:** AI + IoT + Computer Vision + Workplace & Industrial Safety Monitoring
