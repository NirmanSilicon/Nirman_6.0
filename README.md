# 🛡️ AGENTGUARD 5.0
### Centralized AI Security & Trust Gateway for Smart Industrial Environments

**Securing AI Agents. Protecting Industrial Systems. Enabling Trusted Automation.**

AGENTGUARD 5.0 is a centralized, software-based industrial AI security gateway designed to monitor, evaluate, and secure interactions between AI agents and industrial systems.

As industries increasingly adopt AI-driven automation, autonomous agents may generate unsafe commands, interact with machines unexpectedly, or make decisions that introduce operational and cybersecurity risks.

AGENTGUARD acts as an intelligent security layer between AI agents and industrial machines. It continuously monitors agent activities, analyzes incoming commands and sensor telemetry, evaluates potential risks, and determines whether an action should be allowed, blocked, or sent for human approval.

The platform combines AI-based threat detection, anomaly monitoring, risk assessment, explainable decisions, and centralized security monitoring in one dashboard.

---

## 🚀 Key Features

### 1. Centralized AI Agent Security
- Monitor multiple AI agents from a centralized dashboard.
- Authenticate agents before processing their requests.
- Apply permission-based access controls.
- Monitor agent activities and command requests.
- Detect suspicious or unauthorized agent behavior.

### 2. Intelligent Security Gateway
- Intercept and evaluate machine-control requests.
- Analyze commands for suspicious patterns and unsafe operations.
- Identify potentially malicious or abnormal requests.
- Generate risk scores for incoming actions.
- Apply automated security decisions.

### 3. Three-Level Security Decisions

| Decision | Description |
|---|---|
| 🟢 ALLOW | Request is considered safe and permitted. |
| 🔴 BLOCK | Request is identified as suspicious or unsafe and rejected. |
| 🟡 HUMAN APPROVAL | Request requires human verification before execution. |

### 4. Industrial Machine Monitoring
- Simulate multiple industrial machines.
- Monitor machine sensor telemetry.
- Detect abnormal sensor behavior.
- Analyze machine health and potential failure conditions.
- Connect security events with machine-level operational risks.

### 5. AI-Based Anomaly Detection

**Visual Inspection**
- Detect and classify industrial surface defects.
- Support multiple defect categories.
- Identify potentially defective products.

**Predictive Maintenance**
- Analyze industrial sensor readings.
- Identify potential machine failures.
- Estimate equipment degradation and remaining useful life.

### 6. Explainable AI Security
- Provide explanations for security decisions.
- Display detected threats and suspicious activities.
- Show risk assessment results.
- Help operators understand why an action was allowed, blocked, or flagged.

### 7. Human-in-the-Loop Security
- Send uncertain or high-risk requests for human review.
- Allow authorized operators to review pending actions.
- Support human approval or rejection.
- Maintain accountability for security decisions.

### 8. Attack Simulation
- Simulate suspicious AI-agent activities.
- Test the security gateway against potentially unsafe requests.
- Observe how the gateway responds to different attack scenarios.
- Evaluate security decisions through the dashboard.

### 9. What-If Risk Simulation
- Evaluate hypothetical machine-control scenarios.
- Analyze possible consequences before execution.
- Support safer operational decision-making.

### 10. Audit Logs & Real-Time Monitoring
- Maintain security event records.
- Track agent requests and gateway decisions.
- Monitor machine telemetry.
- Display system activity through a centralized dashboard.
- Support real-time updates using WebSockets.

---

## 🏗️ System Architecture

AGENTGUARD follows a centralized gateway architecture.

```text
                 INDUSTRIAL ENVIRONMENT
                           |
          +----------------+----------------+
          |                |                |
       AI Agent 1       AI Agent 2       AI Agent 3
          |                |                |
          +----------------+----------------+
                           |
                           v
                +----------------------+
                |   AGENTGUARD 5.0     |
                |   SECURITY GATEWAY   |
                +----------------------+
                           |
          +----------------+----------------+
          |                |                |
          v                v                v
     Authentication   Command Analysis   Permission Check
          |                |                |
          +----------------+----------------+
                           |
                           v
                +----------------------+
                |   RISK ASSESSMENT    |
                |   & THREAT DETECTION |
                +----------------------+
                           |
             +-------------+-------------+
             |             |             |
             v             v             v
           ALLOW         BLOCK       HUMAN REVIEW
             |             |             |
             +-------------+-------------+
                           |
                           v
                +----------------------+
                |  INDUSTRIAL MACHINES |
                |  & SIMULATED FACTORY |
                +----------------------+
                           |
                           v
                +----------------------+
                |  MONITORING & AUDIT  |
                |  EXPLAINABILITY      |
                +----------------------+
                           |
                           v
                +----------------------+
                |   REACT DASHBOARD    |
                +----------------------+
```

*The current prototype uses simulated AI agents and factory machines to demonstrate the gateway workflow. Real industrial equipment integration can be developed as a future extension.*

---

## 🧠 Machine Learning & Dataset Integration

AGENTGUARD 5.0 uses four selected industrial datasets to support visual defect detection and predictive maintenance workflows.

### Visual Inspection Datasets

| Dataset | Purpose |
|---|---|
| NEU Surface Defect Database | Multiclass classification of steel surface defects. |
| GC10-DET | Industrial surface defect detection and classification. |

### Predictive Maintenance Datasets

| Dataset | Purpose |
|---|---|
| AI4I 2020 Predictive Maintenance | Machine failure prediction using industrial sensor and operational data. |
| NASA C-MAPSS | Engine degradation analysis and remaining useful life estimation. |

### ML Capabilities
- Industrial defect classification.
- Object detection for visual inspection.
- Sensor-based machine failure prediction.
- Predictive maintenance analysis.
- Remaining useful life estimation.
- Model evaluation and comparison.
- Model management through the platform.

**Dataset selection:**
- Visual Inspection: NEU and GC10-DET.
- Predictive Maintenance: AI4I 2020 and NASA C-MAPSS.

Datasets are expected to be obtained separately from their respective providers. They are not required to run the core simulated security gateway.

---

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, JavaScript |
| Backend | Python, FastAPI |
| Database | SQLite |
| Real-Time Communication | WebSockets |
| Machine Learning | Python, Scikit-learn, Computer Vision / ML Libraries |
| API Documentation | FastAPI / Swagger UI |
| Version Control | Git and GitHub |

---

## 📂 Project Structure

The following shows the main application components:

```text
AGENTGUARD-5.0/
│
├── backend/
│   └── app/
│       ├── main.py
│       ├── config.py
│       ├── database.py
│       │
│       ├── ml/
│       │   └── registry.py
│       │
│       ├── models/
│       │   └── db_models.py
│       │
│       ├── routes/
│       │   └── api.py
│       │
│       ├── schemas/
│       │   └── schemas.py
│       │
│       ├── security/
│       │   ├── auth.py
│       │   ├── gateway.py
│       │   ├── prompt_guard.py
│       │   └── risk_engine.py
│       │
│       ├── services/
│       │   ├── seeder.py
│       │   └── ws_manager.py
│       │
│       └── simulation/
│           ├── agents.py
│           ├── attacks.py
│           └── factory.py
│
├── frontend/
│   └── ...
│
├── .gitignore
└── README.md
```

*This is an overview of the main application modules, not an exhaustive listing of every project file.*

---

## ⚙️ Installation & Setup

### Prerequisites

Install the following before running the project:

- Python 3.10 or later (use the version supported by your dependencies).
- Node.js and npm.
- Git.
- Visual Studio Code (recommended).

### 1. Clone the Repository

```bash
git clone https://github.com/twinklee176/AGENTGUARD-5.0.git

cd AGENTGUARD-5.0
```

### 2. Set Up the Backend

Open a terminal in the project directory:

```powershell
cd backend
```

Create a virtual environment:

```powershell
python -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```powershell
python -m pip install -r requirements.txt
```

Start the FastAPI backend:

```powershell
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend endpoints:

- API: http://127.0.0.1:8000
- Swagger Documentation: http://127.0.0.1:8000/docs

### 3. Set Up the Frontend

Open a second terminal:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Open the local URL displayed by Vite in your terminal.

*If the repository uses a different dependency file, environment configuration, or frontend start script, follow the project's actual configuration.*

---

## 🔐 Security Workflow

The core AGENTGUARD workflow follows these stages:

1. **Agent Request:** An AI agent submits a machine-control request.
2. **Authentication:** The gateway verifies the agent's identity.
3. **Authorization:** Permissions and access policies are checked.
4. **Command Inspection:** The request is analyzed for suspicious or unsafe behavior.
5. **Risk Evaluation:** The risk engine evaluates the request and relevant machine conditions.
6. **Security Decision:** The gateway determines whether to allow, block, or request human approval.
7. **Execution Control:** The system applies the decision to the simulated industrial workflow.
8. **Audit & Explanation:** The event and its decision are recorded and made available for monitoring.

---

## 🎯 Project Objectives

- Develop a centralized security layer for AI-driven industrial environments.
- Reduce the risks associated with autonomous AI-agent actions.
- Detect suspicious commands and abnormal machine behavior.
- Introduce permission-based AI-agent access.
- Support explainable security decisions.
- Enable human oversight for high-risk operations.
- Combine AI security monitoring with industrial machine intelligence.
- Demonstrate a practical prototype for safer Industry 5.0 environments.

---

## 🌍 Real-World Applications

AGENTGUARD can be extended to support:

- Smart manufacturing facilities.
- Industrial robotics and automation.
- AI-powered production lines.
- Predictive maintenance systems.
- Industrial quality inspection.
- Connected factories and Industry 5.0 environments.

By introducing a centralized security gateway, organizations can gain greater visibility and control over how AI agents interact with industrial systems.

---

## 🔮 Future Enhancements

- Integration with real industrial PLCs and SCADA environments.
- MQTT and OPC UA communication support.
- Deployment on cloud and edge infrastructure.
- Advanced adversarial AI and prompt-injection detection.
- Stronger identity management and policy enforcement.
- Continuous model monitoring and drift detection.
- Integration with industrial digital twins.
- Advanced threat intelligence and security analytics.
- Multi-factory monitoring and centralized deployment.

---

## ⚠️ Project Status

AGENTGUARD 5.0 is an evolving prototype intended to demonstrate centralized security monitoring and risk control for AI-enabled industrial environments.

Its simulated agents, factory machines, and security workflows provide a controlled environment for testing. Production deployment would require additional security hardening, industrial protocol integration, real-world validation, and safety certification.

---

## 👩‍💻 Contributors

**AGENTGUARD 5.0 — Industrial AI Security & Trust Gateway**

Developed as an Industry 5.0 project.

This project was collaboratively developed by:

1. **Twinkle Mahato** — [@twinklee176](https://github.com/twinklee176)
2. **Swati** — [@Swati1303_prog](https://github.com/Swati1303_prog)
3. **Simm** — [@Simm_56](https://github.com/Simm_56)
4. **Kashish** — [@kashish2312](https://github.com/kashish2312)
5. **Samiksha** — [@Samik-sha](https://github.com/Samik-sha)

**Project Repository:**  
https://github.com/twinklee176/AGENTGUARD-5.0

---

## 📜 License

A license has not yet been specified. All rights and permissions should be considered reserved until a license is added to the repository.

---

**AGENTGUARD 5.0 — Securing AI Agents. Protecting Industrial Systems. Enabling Trusted Automation.**
