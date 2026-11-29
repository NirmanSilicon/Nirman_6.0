# UQUAL system architecture

This diagram describes the implementation in this repository. Solid paths are part of the current demo. Dashed paths are planned integration points and are intentionally not presented as live capabilities.

## Context and container view

```mermaid
flowchart LR
    USER[User\nAndroid phone]
    BANK[Future bank / NBFC systems]
    AA[Future Account Aggregator]

    subgraph CLIENT[Client layer]
        APP[UQUAL Android app\nReact Native + Expo]
        SCREENS[Welcome · Login · Upload\nDashboard · Analysis · Vault · Passport]
        SESSION[Secure session token\nExpo SecureStore]
        APP --> SCREENS
        APP --> SESSION
    end

    subgraph SERVICE[UQUAL application service]
        HTTPS[HTTPS endpoint\nCaddy reverse proxy]
        API[FastAPI REST API\nPython + Uvicorn]
        AUTH[Authentication and sessions]
        JOBS[Statement job service]
        ORCH[Assessment orchestration]
        API --> AUTH
        API --> JOBS
        API --> ORCH
    end

    subgraph PROCESSING[Financial data processing]
        INGEST[Upload ingestion\nCSV · XLSX · text PDF]
        NORMALIZE[Parse and normalize\nPandas · NumPy · document parsers]
        RECON[Running-balance reconciliation]
        CLASSIFY[Transaction categories\ngig income · salary · rent · EMI\nutilities · transfers · refunds]
        REVIEW[User confirmation and corrections]
        FEATURES[Cash-flow features\nmonthly income · payout frequency\nsurplus · obligations · volatility]
        INGEST --> NORMALIZE --> RECON --> CLASSIFY --> REVIEW --> FEATURES
    end

    subgraph SCORING[Scoring and explanation]
        BEHAV[Behaviour Index 0–100\ntransparent weighted rules]
        MODEL[Research Model Index 0–100\nXGBoost model]
        EXPLAIN[Explainability\nfactors + evidence rows + trends]
        WHATIF[What-if scenarios\nincome drop · expense increase · EMI]
        FEATURES --> BEHAV
        FEATURES --> MODEL
        BEHAV --> EXPLAIN
        MODEL --> EXPLAIN
        EXPLAIN --> WHATIF
    end

    subgraph DATA[Private data layer]
        DB[(SQLite personal database)]
        VAULT[Encrypted statement vault\nAES-256-GCM]
        ARTIFACTS[(Read-only model artifacts)]
        DB --> VAULT
    end

    subgraph HOST[Deployment]
        DOCKER[Docker / Compose]
        OCI[Oracle Cloud VM]
        DOCKER --> OCI
    end

    USER --> APP
    APP -->|HTTPS REST| HTTPS --> API
    API --> INGEST
    API --> REVIEW
    API --> EXPLAIN
    API --> DB
    API --> VAULT
    MODEL --> ARTIFACTS
    EXPLAIN -->|scores, evidence, trends| API
    API -->|dashboard and passport data| APP
    AA -. consented data .-> INGEST
    EXPLAIN -. human-reviewed opportunity signal .-> BANK
    API --> DOCKER
```

## Statement-to-insight flow

```mermaid
sequenceDiagram
    participant U as User
    participant A as Android app
    participant P as FastAPI
    participant X as Statement processor
    participant R as Review screen
    participant S as Scoring engine
    participant V as Encrypted vault

    U->>A: Select bank statement
    A->>P: Upload with analysis/storage consent
    P->>X: Parse, normalize and reconcile
    X->>R: Return category suggestions
    U->>R: Confirm gig income, rent and obligations
    R->>S: Submit confirmed transactions
    S->>S: Build monthly cash-flow features
    S->>S: Calculate Behaviour Index and research score
    S->>S: Generate factor explanations and evidence rows
    S->>V: Save assessment and normalized ledger
    V-->>P: Encrypted record
    P-->>A: Dashboard, insights and passport data
```

## Technology map

| Layer | Implementation |
| --- | --- |
| Mobile | React Native 0.83, Expo SDK 55, TypeScript, Expo Router |
| UI and motion | React Native SVG, Expo Linear Gradient, Reanimated 4 |
| Backend | Python 3.11, FastAPI, Uvicorn, Pydantic |
| Processing | Pandas, NumPy, PyArrow, pdfplumber, openpyxl |
| Scoring | Transparent Behaviour Index; XGBoost research model; scikit-learn/LightGBM tooling |
| Explainability | SHAP plus supporting transaction rows and monthly trends |
| Storage | SQLite with AES-256-GCM encrypted statement and assessment payloads |
| Deployment | Docker, Docker Compose, Caddy HTTPS reverse proxy, Oracle Cloud VM |

## Architectural boundaries

- The Behaviour Index is transparent and descriptive.
- The research model is separate from the Behaviour Index and is not a CIBIL replacement or automatic lending decision.
- Transaction credits are not treated as income without user confirmation; this prevents transfers, refunds and borrowing from being mislabelled as earnings.
- Account Aggregator and lender APIs are future integration points, not current production dependencies.
