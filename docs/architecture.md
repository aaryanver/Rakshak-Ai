# Rakshak AI — System Architecture & Technical Design

## 1. Executive Architecture Overview

**Rakshak AI — GenAI-Powered Cyber Defence Intelligence Platform** is engineered as a defense-in-depth, human-in-the-loop security operations decision support system. It bridges the critical operational gap between raw security event telemetry and Tier-1/Tier-2 SOC analysts.

```mermaid
graph TD
    subgraph ClientLayer ["1. Presentation Layer (React + Vite + TypeScript)"]
        UI_Dash["SOC Operations Dashboard"]
        UI_Ingest["CSV Ingestion & Validation"]
        UI_Alerts["Alert Triage & Analyst Review"]
        UI_RAG["Cyber Knowledge Assistant"]
        UI_Reports["Incident Reporting & Export"]
    end

    subgraph APILayer ["2. API & Gateway Layer (FastAPI REST API)"]
        API_Health["/health"]
        API_Dash["/api/dashboard/*"]
        API_Anal["/api/analysis/*"]
        API_Alerts["/api/alerts/*"]
        API_Know["/api/knowledge/*"]
        API_Rep["/api/reports/*"]
        API_Eval["/api/evaluation/*"]
    end

    subgraph CoreEngine ["3. Core Cyber Defence Engines"]
        CSV_Engine["CSV Validation & Schema Normalizer"]
        Det_Engine["Deterministic Security Rule Engine (Rules 001-006)"]
        Eval_Engine["Evaluation Benchmark & Confusion Matrix Calculator"]
    end

    subgraph IntelligenceLayer ["4. Defensive Intelligence & GenAI"]
        RAG_Index["TF-IDF Vector Indexer & Passage Chunker"]
        KB_Docs[("Defensive Knowledge Base (Local MDs)")]
        LLM_Mod["Google Gemini Service (JSON-Schema Mode)"]
        Fallback_Mod["Deterministic Rule-Based Explanatory Fallback"]
    end

    subgraph PersistenceLayer ["5. Persistence Layer (SQLite + SQLAlchemy ORM)"]
        DB_Analyses[(Analyses)]
        DB_Events[(Security Events)]
        DB_Alerts[(Alerts)]
        DB_Notes[(Analyst Notes)]
        DB_Reports[(Reports)]
    end

    UI_Ingest -->|Upload CSV| API_Anal
    API_Anal --> CSV_Engine
    CSV_Engine --> DB_Events
    CSV_Engine --> Det_Engine
    Det_Engine -->|Flagged Alerts| DB_Alerts
    Det_Engine -->|Rule Context| RAG_Index
    RAG_Index -->|Retrieve Passages| KB_Docs
    Det_Engine -->|Evidence Summary| LLM_Mod
    RAG_Index -->|Top Citations| LLM_Mod
    LLM_Mod -.->|If API Key Missing/Fails| Fallback_Mod
    LLM_Mod -->|Evidence-Grounded Explanations| DB_Alerts
    Fallback_Mod -->|Structured Telemetry Insights| DB_Alerts

    UI_Dash -->|Aggregated Trends| API_Dash
    API_Dash --> DB_Alerts
    API_Dash --> DB_Events

    UI_Alerts -->|Status Updates & Notes| API_Alerts
    API_Alerts --> DB_Alerts
    API_Alerts --> DB_Notes

    UI_RAG -->|SOC Questions| API_Know
    API_Know --> RAG_Index
    API_Know --> LLM_Mod

    UI_Reports -->|Generate / Download Markdown| API_Rep
    API_Rep --> DB_Reports
```

---

## 2. Separation of Concerns & Non-Fabrication Principle

A paramount design constraint in Rakshak AI is the **strict separation between detection and generative explanation**:
1. **The Detection Engine is 100% Deterministic:**
   Detection rules (`RULE-001` through `RULE-006`) evaluate concrete, verifiable attributes against explicit thresholds (e.g. `failed_logins >= 10`, `destination_port in [4444, 1337]`, `bytes_transferred >= 50MB`). The LLM is never permitted to invent events, alter threshold outcomes, or silently dismiss alerts.
2. **Generative AI is strictly contextual and evidentiary:**
   The GenAI service receives only bounded summaries of detected events, the triggering rule configuration, and relevant passages from the local defensive knowledge base. It is explicitly prompted to identify uncertainties and outline both threat hypotheses and plausible benign causes.
3. **Graceful Zero-Key Fallback:**
   When no Gemini API key is configured or when the service is unreachable, Rakshak AI automatically utilizes a deterministic template-based explanatory fallback labeled `[Rule-Based Demo Explanation — GenAI Not Connected]`. The application never halts or fabricates synthetic responses.

---

## 3. Data Flow Architecture

1. **Ingestion & Validation:**
   - Raw CSV logs are uploaded via `POST /api/analysis/upload` or preloaded from `sample_security_events.csv`.
   - File size is checked against the 5 MB ceiling.
   - Headers are normalized (case-insensitive, alias mapping e.g., `src_ip -> source_ip`).
   - Timestamps are validated and converted to UTC datetime.
   - Individual malformed rows generate non-fatal warnings while valid rows proceed.
2. **Deterministic Security Detection:**
   - Evaluates:
     - `RULE-001`: Excessive Failed Logins on single event.
     - `RULE-002`: Multiple Authentication Failures in sliding time window.
     - `RULE-003`: Suspicious Privileged Account Activity (e.g. `root`, `admin` failures/anomalies).
     - `RULE-004`: Outbound connections to unauthorized non-standard destination ports.
     - `RULE-005`: High-volume data transfers exceeding baseline threshold.
     - `RULE-006`: Single user account active from disparate source IP addresses within narrow window.
3. **RAG-Grounded Contextual Retrieval:**
   - Relevant rule concepts trigger a query into the local `scikit-learn` TF-IDF vector space over the markdown defensive library.
   - Top matching chunks (cosine similarity > 0.06) are retrieved with document title and section citations.
4. **AI-Assisted Synthesis & Analyst Review:**
   - Grounded explanations and suggested defensive playbooks are attached to each Alert.
   - Security analysts review alerts, add investigative notes, and update statuses (`Under Review`, `Confirmed Suspicious`, `False Positive`).
5. **Incident Reporting:**
   - Complete incident assessment reports are generated, persisted in SQLite, and made exportable as structured Markdown and JSON.
