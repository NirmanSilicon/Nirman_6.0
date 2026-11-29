# MechGuard AI

### AI-Powered Machine Health Monitoring & Adaptive Worker Safety

> Connecting machine intelligence with human safety.

![Domain](https://img.shields.io/badge/Domain-Industrial%20Safety-blue) ![AI](https://img.shields.io/badge/AI-Random%20Forest%20%7C%20YOLO-teal) ![IoT](https://img.shields.io/badge/IoT-ThingSpeak-blue) ![Demo](https://img.shields.io/badge/Demo-Software%20Simulation-orange)

## Table of Contents

- [Overview](#overview)
- [Problem Statement](#problem-statement)
- [Proposed Solution](#proposed-solution)
- [Machine Health Monitoring](#1-machine-health-monitoring)
- [Worker Safety Copilot](#2-worker-safety-copilot)
- [Dynamic Hazard Intelligence Engine](#3-dynamic-hazard-intelligence-engine)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Demonstration](#demonstration)
- [Feasibility and Viability](#feasibility-and-viability)
- [Challenges and Mitigation](#challenges-and-mitigation)
- [Impact and Future Scope](#impact-and-future-scope)
- [Safety and Limitations](#safety-and-limitations)
- [Team AstraX](#team-astrax)

## Overview

**MechGuard AI** is an industrial safety and predictive maintenance platform designed to monitor machinery health and worker safety through a unified risk intelligence system. It combines simulated IoT telemetry, machine learning and CCTV-based computer vision to detect abnormal machine conditions, identify worker exposure and support timely preventive action.

The core innovation is a **Dynamic Hazard Intelligence Engine** that adapts virtual safety boundaries according to emerging machinery hazards rather than treating machine health and worker safety as independent problems.

**Prototype scope:** The hackathon demonstration is entirely software-based. ESP32 and MPU6050 components are simulated in Wokwi, telemetry is transmitted to ThingSpeak, machine health is classified in Google Colab, and worker monitoring uses video footage. No physical sensors, microcontrollers, motors or cameras need to be installed for the demonstration.

## Problem Statement

- Unexpected machinery breakdowns lead to downtime and production losses.
- Manual inspections cannot continuously monitor every machine and worker.
- Fixed hazard zones may not reflect changing machine conditions.
- Disconnected maintenance and safety systems can delay coordinated responses.

## Proposed Solution

| Module | Purpose |
| --- | --- |
| Machine Health Monitoring | Detect abnormal vibration and overheating using simulated IoT data and machine learning. |
| Worker Safety Copilot | Detect workers, PPE violations and unsafe proximity using computer vision. |
| Dynamic Hazard Intelligence Engine | Correlate machine conditions with worker locations and update virtual hazard zones. |
| Centralized Dashboard | Present machine status, worker safety events, hazard zones and recommended actions in one interface. |

## 1. Machine Health Monitoring

MechGuard AI monitors changes in machine behaviour to identify potential faults before they escalate. For the software-only prototype, Wokwi generates simulated acceleration and temperature readings using a virtual ESP32 and MPU6050. ThingSpeak collects and visualizes the readings at 15-second intervals, while a Random Forest model developed in Google Colab classifies machine health as **Healthy** or **Failing**.

The resulting health status is intended to feed the Dynamic Hazard Intelligence Engine, allowing machinery conditions to influence worker safety assessments.

**Key capabilities:**

- Detection of abnormal vibration and overheating in simulated machinery.
- Cloud-based telemetry visualization and dataset collection.
- Machine learning-based health classification.
- Machine fault information for adaptive hazard zone monitoring.

The prototype uses simulated data rather than measurements from operating industrial equipment. Its classifier identifies current abnormal conditions; predicting the remaining time before a breakdown is future work.

## 2. Worker Safety Copilot

The Worker Safety Copilot uses AI-powered video analytics to monitor workers around industrial machinery. The intended pipeline uses a pretrained or appropriately fine-tuned YOLO model with PPE classes, OpenCV and worker tracking.

### Key Features

- Worker detection and tracking in industrial video footage.
- Helmet and safety vest compliance monitoring.
- Detection of workers entering predefined or dynamically updated hazard zones.
- Unsafe proximity and worker exposure alerts.
- Visual annotations and safety events for the unified dashboard.

### Working Principle

1. Load recorded industrial footage or a supported video stream.
2. Process frames using a suitable YOLO detection model.
3. Track detected workers across frames using a tracker such as ByteTrack.
4. Estimate worker positions using calibrated image-to-floor mapping where physical distances are needed.
5. Check PPE compliance and whether workers are inside the current virtual hazard zone.
6. Forward worker locations and safety events to the risk engine and dashboard.

A generic person detector alone does not establish helmet or vest compliance; suitable PPE model weights are required. Recorded footage can demonstrate the pipeline without a live camera installation.

## 3. Dynamic Hazard Intelligence Engine

**Core USP:** MechGuard AI aims to identify how a developing machine fault changes the risk exposure of nearby workers.

### How It Works

1. **Predefined safety zone:** Establish a virtual danger boundary around machinery during normal operation.
2. **Live worker monitoring:** Track worker positions relative to the boundary.
3. **Machine fault detection:** Receive abnormal machine readings or a Failing classification.
4. **Adaptive hazard zone:** Expand or reshape the zone when a configured failure-specific hazard rule warrants it.
5. **Exposure detection:** Identify workers inside the updated zone, including workers who were outside the original boundary.
6. **Preventive alerts:** Display an exposure warning and recommended response for supervisors; direct worker notification requires a configured delivery channel.

### Example: Conveyor Belt

| Normal operation | Simulated fault condition |
| --- | --- |
| Machine is classified as Healthy. | Abnormal telemetry triggers a Failing classification. |
| Standard virtual hazard zone is displayed. | A configured hazard rule expands the virtual zone. |
| A worker stands outside the baseline zone. | The same worker is now inside the expanded zone. |
| Routine monitoring continues. | The dashboard generates an exposure warning. |

### What Makes MechGuard Different?

| Conventional independent monitoring | MechGuard AI approach |
| --- | --- |
| Machine and worker events evaluated separately | Machine-worker risk correlation |
| Fixed monitored boundaries | Fault-dependent virtual boundaries |
| Generic fault notifications | Location-specific exposure assessment |
| Alerts based on existing violations | Alerts for newly emerging exposure |

This is the project's proposed differentiation, not a claim that no existing industrial product offers similar capabilities. Zone dimensions must be based on validated failure-mode analysis in real deployments.

## System Architecture

```mermaid
flowchart TD
    A[Wokwi: virtual ESP32 and MPU6050] --> B[ThingSpeak telemetry]
    B --> C[Google Colab: Random Forest]
    D[Industrial video footage] --> E[YOLO and worker tracking]
    C --> F[Dynamic Hazard Intelligence Engine]
    E --> F
    G[Configured hazard rules and zone geometry] --> F
    F --> H[Adaptive virtual hazard zone]
    H --> I[Worker exposure assessment]
    I --> J[Alerts and recommended actions]
    B --> K[Unified dashboard]
    E --> K
    J --> K
```

The diagram represents the intended integrated architecture. Automated transfer of Colab predictions into the dashboard and risk engine must be confirmed in the actual implementation; a notebook classifier alone is not a continuously deployed inference service.

## Technology Stack

| Layer | Technology | Status / role |
| --- | --- | --- |
| IoT simulation | Wokwi, virtual ESP32 and MPU6050 | Machine health module |
| Firmware | Arduino C++ | Sensor reading and telemetry upload |
| Cloud | ThingSpeak | Telemetry logging and visualization |
| ML environment | Google Colab, Python, Pandas | Dataset preparation and experimentation |
| ML model | scikit-learn Random Forest | Health classification |
| Computer vision | YOLO, OpenCV | Worker and PPE monitoring approach |
| Tracking | ByteTrack or compatible tracker | Proposed worker tracking |
| Risk engine | Python, polygon intersection and configured rules | Proposed cross-module integration |
| Application | FastAPI, WebSockets, React | Suggested dashboard/backend stack; verify against repository |

## Demonstration

### Software-only Demo Workflow

1. Run the ESP32 and MPU6050 simulation in Wokwi.
2. Show normal telemetry on ThingSpeak and classify the machine as Healthy using the Colab model.
3. Play industrial worker footage and display the baseline virtual hazard zone.
4. Change simulated sensor values to represent overheating or abnormal vibration.
5. Obtain a Failing classification and pass it to the risk engine through the implemented interface or a clearly labelled demonstration input.
6. Show the configured zone expansion and detect a worker inside the updated boundary.
7. Display an exposure alert and recommended action in the unified interface.
8. Demonstrate PPE monitoring independently using suitable video footage.

### Getting Started

- Open the Wokwi project and configure the virtual circuit and firmware.
- Create or configure a ThingSpeak channel and map telemetry fields to the firmware and notebook. Keep API keys private and out of Git.
- Run the Colab notebook with the exported CSV dataset and evaluate the classifier using a held-out test set.
- Configure the worker safety application with appropriate model weights, video input and virtual zone geometry.
- Connect the machine classification output and worker tracking output to the risk engine using the actual project interfaces.
- Launch the dashboard using the repository's documented commands.

No physical hardware setup is necessary for this demo. Startup procedures depend on the configuration of the individual software modules.

## Feasibility and Viability

### Technical Feasibility

- Software simulation removes physical hardware requirements for the hackathon.
- Established cloud, ML and computer vision tools support rapid prototyping.
- Modular development enables independent testing of machine health and worker safety.
- Configurable virtual zones provide a practical way to demonstrate cross-module risk intelligence.

### Economic and Operational Viability

- Compatible existing CCTV infrastructure and affordable sensors could reduce deployment costs.
- Earlier fault detection may reduce unplanned downtime and maintenance expenses.
- Coordinated alerts may reduce worker exposure to emerging hazards.
- A modular architecture can potentially scale across machines, production lines and facilities.
- Return on investment depends on actual deployment costs and measured operational benefits.

## Challenges and Mitigation

| Challenge | Mitigation |
| --- | --- |
| Simulated data differs from real machinery | Collect representative industrial telemetry and validate on unseen machines. |
| Model generalization | Check for data leakage, threshold-derived labels and correlated samples; use independent test data. |
| Incorrect hazard zone expansion | Apply engineering-approved, failure-specific hazard models. |
| Poor lighting, occlusion and PPE errors | Use suitable training data, camera placement and detection validation. |
| Inaccurate worker distance | Calibrate cameras and map worker positions to floor coordinates. |
| Cloud delays or missing telemetry | Track timestamps, flag stale data and evaluate local inference. |
| Worker privacy | Restrict access, minimize retained footage and comply with applicable requirements. |

## Impact and Future Scope

### Target Audience

Manufacturing plants, conveyor-based facilities, warehouses, industrial safety officers, maintenance teams and production supervisors.

### Expected Benefits

- Earlier awareness of abnormal machinery conditions.
- Improved coordination between maintenance and safety teams.
- Better understanding of changing worker exposure.
- Potential reductions in downtime, equipment damage and accident-related expenses.

### Future Improvements

- Physical sensor deployment and industrial pilot testing.
- Time-series forecasting using LSTM or other suitable models to estimate future machine health.
- Continuous inference service and automated sensor-to-dashboard integration.
- SMS, email, wearable or local audible alerts.
- Multi-machine and multi-camera monitoring.
- Validated fault-specific hazard models and maintenance system integration.

### Evaluation Plan

Measure classification precision, recall and confusion matrix on independent data; worker and PPE detection performance; zone-entry accuracy; end-to-end alert latency; and false alert frequency. ThingSpeak's 15-second upload interval must be considered in latency measurements. The current classifier detects simulated health states; forecasting future failure time is future work.

## Safety and Limitations

MechGuard AI is a software-based hackathon prototype and decision-support concept, not a certified industrial safety controller. Virtual hazard zones do not replace physical guards, emergency stops, safety-rated interlocks or lockout/tagout procedures. Absence of an alert does not establish safety. Real-world deployment requires engineering validation, representative data and independent safety mechanisms.

Worker safety and cross-module integration details describe the intended project design where implementation has not been verified. No measured industrial cost savings, accident reductions or market uniqueness are claimed.

---

**MechGuard AI — Detect machine faults. Understand worker exposure. Act before risks escalate.**


## Team AstraX

- Aditya Gupta
- Rishabh Chaturvedi
- Ayush Kumar
- Subham Kumar
- Miheer Jha
