# MechGuard Architecture & Engineering Reference
**Team AstraX · Industry 5.0 Hackathon MVP v2.0**

## 1. System Overview
MechGuard unites predictive machine health monitoring with worker safety vision intelligence into a single decision layer and command centre.

### Hardware & Sensing (Target: < ₹2,000)
- **ESP32 Microcontroller**: Coordinates high-speed sampling and packaging.
- **MPU6050 Accelerometer/Gyro**: 100 Hz vibration sampling on motor chassis.
- **DS18B20 1-Wire Thermometer**: 1 Hz surface temperature monitoring.
- **ACS712 Current Sensor**: 10 Hz motor load and jam monitoring.
- **MQTT / HTTP Telemetry Batching**: Packets dispatched every 1 second.

### AI Risk Correlation Engine
$$Risk = \min(100, M + P + Z + C)$$
- $M$: Machine Severity factor (Normal = 0, Warning = 20, Critical = 40)
- $P$: Missing PPE factor (Helmet/Vest = 25)
- $Z$: Hazardous Zone / Proximity breach (25)
- $C$: Hazard Correlation Bonus (10) when machine is degrading and a worker enters the hazard perimeter.

### Correlation Rules (R1 - R4)
- **R1**: Machine Warning + Worker in Zone $\rightarrow$ Escalate to Critical alert.
- **R2**: Machine Critical + Worker in Zone $\rightarrow$ Immediate supervisor evacuation alarm.
- **R3**: Missing PPE while Machine Active $\rightarrow$ High alert with supervisor compliance notice.
- **R4**: Stale Sensor Telemetry ($> 5$s) $\rightarrow$ Mark status as `DATA UNAVAILABLE` (fail-safe principle).
