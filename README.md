# MechGuard (Team AstraX)
### Intelligent Machine Health & Worker Safety Monitoring System · Industry 5.0 MVP

MechGuard is an AI-powered industrial monitoring system joining predictive machine fault detection with real-time worker safety monitoring into a unified glassmorphic command centre.

---

## 🛠️ Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Recharts, Zustand, Lucide React
- **Backend**: FastAPI, Uvicorn, SQLAlchemy, SQLite, WebSockets
- **ML & Signal Processing**: Scikit-Learn (Isolation Forest), NumPy, SciPy (FFT), Pandas
- **Vision & Safety**: OpenCV, YOLO PPE Detector, Polygon Proximity Engine
- **Protocols**: MQTT (Paho), HTTP REST, OPC UA Gateway Adapter

---

## 🚀 Quickstart Guide

### 1. Start the Backend API & WebSocket Hub
```bash
python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```
- API Documentation: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`
- WebSocket Unified Hub: `ws://localhost:8000/ws/unified`

### 2. Start the Frontend Command Dashboard
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 3. Run the Industrial Telemetry Simulator (Demo Mode)
If physical ESP32 hardware is not yet connected, run the automated simulator:
```bash
# Automated 5-stage judge demonstration sequence:
python ml/synthetic_data_generator.py --mode demo

# Or run specific anomaly scenarios:
python ml/synthetic_data_generator.py --mode vibration_anomaly
python ml/synthetic_data_generator.py --mode thermal_anomaly
python ml/synthetic_data_generator.py --mode overcurrent
```

---

## 📐 AI Risk Correlation Engine
Calculates risk transparently according to:
$$\text{Risk} = \min(100, M + P + Z + C)$$
- **Rule R1**: Machine degradation + Worker inside hazard perimeter $\rightarrow$ Escalates to Critical alert.
- **Rule R2**: Critical machine condition + Worker inside hazard perimeter $\rightarrow$ Emergency evacuation advice.
- **Rule R3**: Active machine current draw + Missing PPE $\rightarrow$ Immediate supervisor compliance alert.
- **Rule R4**: Sensor telemetry stale $> 5$ seconds $\rightarrow$ Fail-safe "DATA UNAVAILABLE" state.

---

## 👥 Team AstraX (Hackathon Roster)
- **Aditya Gupta** · Frontend Lead
- **Rishabh Chaturvedi** · Backend & WebSockets
- **Ayush Kumar** · ML & Signal Diagnostics
- **Subham Kumar** · Computer Vision & Safety
- **Miheer Jha** · Hardware & ESP32 Firmware
