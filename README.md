# Rakshak AI — GenAI-Powered Cyber Defence Intelligence Platform

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%200.104-009688.svg?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-61DAFB.svg?style=flat&logo=react)](https://reactjs.org)
[![TailwindCSS](https://img.shields.io/badge/Styling-Tailwind%20CSS%203.4-38B2AC.svg?style=flat&logo=tailwind-css)](https://tailwindcss.com)
[![SQLite](https://img.shields.io/badge/Database-SQLite%20%2B%20SQLAlchemy-003B57.svg?style=flat&logo=sqlite)](https://sqlite.org)
[![Tests](https://img.shields.io/badge/Tests-19%20Passed%20(Pytest)-brightgreen.svg?style=flat&logo=pytest)](https://pytest.org)

**Rakshak AI** is an end-to-end defensive cybersecurity intelligence application designed to assist Security Operations Center (SOC) analysts in inspecting security event logs, detecting high-risk anomalous activity, investigating alerts with evidence grounding, retrieving verified defensive guidance through Retrieval-Augmented Generation (RAG), and compiling incident assessment reports.

## 1. Problem Statement
Modern enterprise SOCs process tens of thousands of security events per day. Tier-1 and Tier-2 security analysts suffer from chronic **alert fatigue**, leading to overlooked intrusions, delayed triage, and inconsistent documentation. While Large Language Models (LLMs) offer strong synthesis abilities, naive generative AI integration poses dangerous risks: hallucinating non-existent indicators of compromise (IOCs), inventing attack steps, or silently dismissing true positives.

## 2. Motivation & Use Cases
Rakshak AI was created to provide a **safe, evidence-grounded, human-in-the-loop cyber defense workbench**:
- **Automated Event Ingestion & Normalization:** Ingests batch security event logs (CSV), normalizes disparate schemas, and validates data integrity.
- **Auditable Threat Detection:** Employs deterministic, reproducible detection rules (`RULE-001` through `RULE-006`) with explicit numeric thresholds.
- **Contextual Knowledge Retrieval (RAG):** Extracts relevant guidance from local defensive cybersecurity libraries (NIST SP 800-61, MITRE ATT&CK, Authentication Security) using sublinear TF-IDF retrieval.
- **Assisted Explanations & Investigation Playbooks:** Synthesizes observations using Google Gemini (or deterministic offline fallbacks) while strictly distinguishing evidence from inference.
- **Forensic Auditability & Compliance:** Empowers human analysts to record investigation notes, assign review dispositions, and download incident reports as Markdown or JSON.

## 3. Project Objectives
1. Eliminate alert hallucinations by completely decoupling detection rules from generative explanations.
2. Provide a full-stack, local-runnable SOC application that functions seamlessly **with or without a Gemini API key**.
3. Implement a real, local RAG pipeline with verifiable source citations and relevance scoring.
4. Establish persistent relational storage in SQLite retaining analyses, raw events, alerts, and review notes across server restarts.
5. Provide a complete evaluation suite calculating precision, recall, and confusion matrix metrics against synthetic ground truth.

---

## 4. Key Features

| Category | Key Capabilities |
| :--- | :--- |
| **SOC Operations Dashboard** | Real-time KPI statistics, threat volume timeline, severity distribution donut, top event types, and most active source IPs. |
| **Log Ingestion & Parsing** | Drag-and-drop CSV upload, 5 MB upload protection, header alias normalization, timestamp validation, and row preview. |
| **Security Detection Engine** | 6 deterministic detection rules covering brute-force, sliding auth bursts, privileged anomalies, unusual ports, and transfer spikes. |
| **RAG Knowledge Assistant** | Interactive defensive chat assistant retrieving citations from local reference documents with relevance thresholds. |
| **Alert Triage & Forensics** | Search, filter, pagination, status lifecycle (`New`, `Under Review`, `Confirmed Suspicious`, `False Positive`), and audit notes. |
| **Incident Assessment Reports** | Generates executive summaries, evidence tables, recommendations, and downloadable Markdown reports (`.md`). |
| **Benchmark Evaluation** | Computes True Positives, False Positives, True Negatives, False Negatives, Precision, Recall, and F1 score. |
| **Settings & Diagnostics** | Runtime health diagnostics, threshold inspection, safe demo data reset, and zero-leakage credential protection. |

---

## 5. System Architecture

```mermaid
graph TD
    subgraph Client ["Frontend (React + Vite + TypeScript)"]
        Dashboard["SOC Operations Dashboard"]
        Ingestion["CSV Log Ingestion & Preview"]
        Alerts["Alert Forensics & Triage"]
        RAGChat["Knowledge Assistant (RAG Chat)"]
        Reports["Incident Reports & Export"]
    end

    subgraph API ["Backend API Gateway (FastAPI)"]
        Routes["REST Endpoints (/api/*)"]
        CORS["Restricted CORS Middleware"]
    end

    subgraph Engines ["Core Analytical Engines"]
        CSVService["CSV Validator & Schema Normalizer"]
        DetEngine["Deterministic Detection Engine (Rules 001-006)"]
        RAGService["Local TF-IDF Chunker & Vector Search"]
        LLMService["Gemini API Service + Deterministic Fallback"]
        EvalService["Evaluation Benchmark & Metric Calculator"]
    end

    subgraph Storage ["Persistence Layer (SQLite + ORM)"]
        DB[(rakshak_ai.db)]
        KB[("Knowledge Base (.md Docs)")]
    end

    Client -->|HTTP / JSON| Routes
    Routes --> CSVService
    CSVService --> DetEngine
    DetEngine --> DB
    DetEngine -->|Context Query| RAGService
    RAGService -->|Excerpts| KB
    RAGService -->|Citations| LLMService
    LLMService --> DB
    Routes --> DB
```

---

## 6. Technology Stack

### Frontend
- **Framework:** React 18 with TypeScript
- **Tooling:** Vite 8.3
- **Styling:** Vanilla Tailwind CSS 3.4 (Custom dark SOC palette)
- **Charts:** Recharts
- **Icons:** Lucide React

### Backend
- **Runtime:** Python 3.12 compatible
- **Framework:** FastAPI & Starlette
- **Server:** Uvicorn (ASGI)
- **Validation:** Pydantic v2 & Pydantic-Settings
- **Data Processing:** Pandas & Scikit-Learn
- **ORM & Database:** SQLAlchemy 2.0 with SQLite
- **Testing:** Pytest & FastAPI TestClient

### AI & Retrieval
- **Primary LLM:** Google Gemini 1.5 Flash (via REST API)
- **RAG Method:** TF-IDF with sublinear term-frequency scaling & Cosine Similarity
- **Offline Fallback:** Deterministic rule-grounded explanatory engine (zero external dependencies required)

---

## 7. Directory Structure

```text
rakshak ai/
├── backend/
│   ├── app/
│   │   ├── api/                  # FastAPI REST route controllers
│   │   │   ├── alerts.py         # Alert triage, status updates, notes
│   │   │   ├── analysis.py       # CSV upload & sample analysis
│   │   │   ├── dashboard.py      # Aggregated metrics & trends
│   │   │   ├── evaluation.py     # Benchmark confusion matrix metrics
│   │   │   ├── health.py         # System & engine health status
│   │   │   ├── knowledge.py      # RAG queries & source citations
│   │   │   ├── reports.py        # Report generation & Markdown export
│   │   │   └── settings.py       # Diagnostic settings & demo reset
│   │   ├── data/                 # Datasets
│   │   │   ├── sample_security_events.csv
│   │   │   └── evaluation_labeled_events.csv
│   │   ├── knowledge_base/       # Trusted defensive reference documents
│   │   │   ├── authentication_security.md
│   │   │   ├── defensive_threat_analysis.md
│   │   │   ├── incident_response.md
│   │   │   ├── log_investigation.md
│   │   │   ├── mitre_attack_reference.md
│   │   │   └── network_security.md
│   │   ├── services/             # Core business logic
│   │   │   ├── csv_service.py
│   │   │   ├── detection_service.py
│   │   │   ├── evaluation_service.py
│   │   │   ├── llm_service.py
│   │   │   ├── rag_service.py
│   │   │   └── report_service.py
│   │   ├── tests/                # Automated Pytest test suite (19 tests)
│   │   ├── config.py             # Environment configuration & thresholds
│   │   ├── database.py           # SQLAlchemy SQLite engine & session
│   │   ├── main.py               # Application entrypoint & CORS
│   │   ├── models.py             # Relational database models
│   │   └── schemas.py            # Pydantic request/response schemas
│   ├── .env.example              # Placeholder environment template
│   └── requirements.txt          # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── api/client.ts         # Centralized API fetch client
│   │   ├── components/           # UI components (Header, Sidebar, StatCard, Badges)
│   │   ├── pages/                # 7 Primary SOC Views
│   │   ├── types/index.ts        # TypeScript data contracts
│   │   ├── App.tsx               # Root view router
│   │   └── main.tsx              # DOM mounting
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── docs/
│   ├── architecture.md           # Deep-dive architectural design
│   ├── api.md                    # REST API endpoint reference
│   ├── security.md               # Security guardrails & privacy principles
│   ├── testing.md                # Test execution & verification notes
│   └── viva_questions.md         # 25 Viva/Interview Q&As with model answers
├── scripts/
│   └── generate_sample_data.py   # Synthetic dataset generation utility
├── LICENSE                       # MIT License
└── README.md                     # Master documentation
```

---

## 8. Deterministic Detection Rules

| Rule ID | Rule Name | Severity | Trigger Condition | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **RULE-001** | Repeated Failed Logins | High | `failed_logins >= 10` | Identifies brute-force credential guessing targeting a single account. |
| **RULE-002** | Auth Failures Window | Medium / High | >= 5 failed logins within 15 mins | Detects distributed credential spray patterns across discrete events. |
| **RULE-003** | Privileged Account Anomaly | Critical / High | `user in [admin, root]` + anomaly | Flags unapproved actions or failed logins on high-risk administrative credentials. |
| **RULE-004** | Unusual Destination Port | Medium | `port in [4444, 1337, 31337, 6667, 8888]` | Flags outbound connections directed to known C2/Trojan/reverse-shell ports. |
| **RULE-005** | Large Data Transfer | Medium | `bytes_transferred >= 50,000,000` (50 MB) | Highlights anomalous egress data volumes requiring exfiltration review. |
| **RULE-006** | Multi-IP Account Access | Medium / High | >= 2 distinct IPs for one user in 30 mins | Flags concurrent access patterns indicating possible session/token theft. |

---

## 9. Installation & Execution Guide

### Prerequisites
- **Python:** 3.12+ installed
- **Node.js:** v18+ (tested on Node v22.14)
- **Operating System:** Windows PowerShell, macOS, or Linux

### Step 1: Clone Repository
```powershell
cd "c:\Users\Acer\OneDrive\Desktop\rakshak ai"
```

### Step 2: Set Up Backend Environment (Windows PowerShell)
```powershell
# Optional: Copy environment configuration
cp backend\.env.example backend\.env

# Install backend dependencies
python -m pip install -r backend\requirements.txt
```

*(Optional: If you have a Google Gemini API key, open `backend\.env` and set `GEMINI_API_KEY=your_key_here`. If omitted, Rakshak AI runs automatically in full deterministic fallback mode.)*

### Step 3: Install Frontend Dependencies
```powershell
cd frontend
npm install
cd ..
```

---

## 10. Running the Application

Open **two separate Windows PowerShell terminals**:

### Terminal 1: Start Backend Server
```powershell
cd "c:\Users\Acer\OneDrive\Desktop\rakshak ai\backend"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
*Backend API will run at: `http://127.0.0.1:8000` (Swagger docs at: `http://127.0.0.1:8000/docs`)*

### Terminal 2: Start Frontend Development Server
```powershell
cd "c:\Users\Acer\OneDrive\Desktop\rakshak ai\frontend"
npm run dev
```
*Frontend application will run at: `http://127.0.0.1:5173`*

---

## 11. End-to-End Demonstration Workflow

Follow these steps for a complete evaluation demonstration:

1. **Open Dashboard:** Navigate to `http://127.0.0.1:5173` in your browser.
2. **Ingest Synthetic Telemetry:** Click the **"Demo: Load Synthetic Logs"** button in the header (or on the welcome banner). 159 synthetic security events will be analyzed in seconds, triggering detection rules.
3. **Inspect Threat Metrics:** View the dynamic KPI cards, chronological area chart, severity donut, and recent alerts table.
4. **Triage an Alert:** Click **"Investigate"** on a Critical or High alert (e.g. `RULE-001` or `RULE-004`).
5. **Review Forensics & AI Synthesis:** Inspect the raw telemetry evidence, observed metric vs threshold, the grounded AI threat explanation, and the suggested defensive playbook.
6. **Record Analyst Disposition:** Change the alert status from `New` to `Under Review` or `Confirmed Suspicious`, enter analyst triage notes, and save.
7. **Query Knowledge Assistant (RAG):** Navigate to the **Knowledge Assistant** tab. Click a quick prompt (e.g. *"What are recommended defensive steps for repeated failed logins?"*). Inspect the grounded answer and expand the retrieved citation chunks.
8. **Generate Incident Report:** Navigate to **Reports**, select the analysis, and click **"Generate Report"**. Inspect the 5-section executive assessment and click **"Download Markdown (.md)"**.
9. **Check Benchmark Evaluation:** Open the **Evaluation Metrics** tab. Click **"Run Benchmark Evaluation"** to review the confusion matrix (TP, FP, TN, FN) and precision/recall metrics.
10. **Data Persistence Verification:** Stop and restart the backend server. Refresh the browser; all analyses, alerts, and analyst notes persist in SQLite.

---

## 12. Running Automated Tests

To run the complete test suite:
```powershell
python -m pytest backend/app/tests -v
```
All **19 tests** will pass in under 2 seconds.

---

## 13. Responsible Use & Data Privacy Notice
- Rakshak AI is engineered strictly for defensive decision support. It **does not execute commands on target systems, block ports automatically, deploy malware, or take consequential action without human authorization**.
- All data provided in demo mode is synthetic and educational. No real credentials or sensitive enterprise logs are collected or exposed.

---

## 14. License
This project is open-source under the [MIT License](LICENSE).
