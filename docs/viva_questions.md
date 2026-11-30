# Rakshak AI — Viva, Demo & Technical Interview Comprehensive Guide

---

## 1. The 60-Second Elevator Pitch
"Good morning, evaluators. I present **Rakshak AI — a GenAI-Powered Cyber Defence Intelligence Platform**. 
In modern SOC environments, security analysts face alert fatigue from thousands of daily logs, often missing critical intrusions. Rakshak AI solves this through a dual-engine architecture:
First, a **deterministic security engine** detects suspicious events using mathematical rules—such as brute force attempts, privileged account anomalies, unusual destination ports, and data transfer spikes.
Second, instead of letting AI hallucinate or invent detections, we use **Retrieval-Augmented Generation (RAG)** over authoritative defensive cybersecurity doctrines and Google Gemini to explain the evidence, outline uncertainties, and provide SOC analysts with actionable investigation playbooks.
It is built on FastAPI and React, persists telemetry in SQLite, includes a local 19-test automated test suite, and operates with full deterministic fallback when no API key is present."

---

## 2. The Two-Minute Technical Explanation
"Architecturally, Rakshak AI follows defense-in-depth principles across 5 tiers:
1. **Ingestion Tier:** A streaming CSV validator handles real-world imperfections—validating schemas, sanitizing ports, and parsing timestamps to UTC while rejecting corrupt rows gracefully.
2. **Deterministic Detection Tier:** Python-based rule modules enforce explicit boundaries (`RULE-001` through `RULE-006`). By keeping detection deterministic, the system guarantees 100% auditable, reproducible alerts.
3. **Intelligence & Retrieval Tier (RAG):** When an alert triggers, our RAG pipeline performs sublinear TF-IDF vectorization and cosine similarity over an indexed defensive knowledge base (NIST SP 800-61, MITRE ATT&CK, Authentication Security). It extracts the top matching passages above a relevance threshold of 0.06.
4. **Synthesis Tier (GenAI + Fallback):** The LLM receives only bounded evidence summaries and retrieved passages. It is strictly constrained by JSON schema to output executive summaries, threat hypotheses, benign interpretations, and step-by-step triage playbooks. If the Gemini API is unreachable, a deterministic fallback ensures zero downtime.
5. **Human-in-the-Loop Tier:** A React/TypeScript SOC dashboard allows analysts to investigate evidence, assign review dispositions, record audit notes, generate incident reports, and measure detection metrics through a confusion matrix benchmark."

---

## 3. Core Architectural Justifications

### Why FastAPI & React?
- **FastAPI:** Delivers high asynchronous throughput via Starlette/Uvicorn, strict data contract enforcement via Pydantic v2 schemas, native dependency injection for database sessions, and automatic OpenAPI Swagger documentation.
- **React + Vite + TypeScript:** Provides strict type safety, fast HMR bundling, and responsive rendering of real-time SOC telemetry using Recharts and Lucide icons without sluggish page reloads.

### Why Separate Rule-Based Detection from GenAI?
- LLMs are probabilistic language engines, not deterministic logic filters. If an LLM is tasked with deciding whether 10 failed logins occurred, it can miscalculate, hallucinate non-existent IPs, or change its decision across temperatures. 
- In Rakshak AI, **detection is 100% deterministic (Code)**, while **explanation is 100% grounded (GenAI/RAG)**. The LLM can never create or dismiss an alert.

### What is RAG and How Does it Work Here?
- **Retrieval-Augmented Generation (RAG)** supplements an LLM's prompt with externally retrieved facts before generation.
- In Rakshak AI, we use a lightweight, zero-dependency TF-IDF vectorizer over curated markdown cybersecurity guidelines. For each query, it retrieves the top-3 most mathematically similar sections and injects them into the prompt with verifiable section titles and snippets.

---

## 4. Top 25 Viva & Placement Interview Questions and Answers

### Q1: What problem does Rakshak AI solve?
**Answer:** It addresses alert fatigue and delayed incident triage in Security Operations Centers (SOCs) by combining deterministic event detection with RAG-assisted contextual explanation and incident reporting.

### Q2: What are the 6 detection rules implemented?
**Answer:**
1. `RULE-001`: Excessive Failed Logins on single event counter (>= 10).
2. `RULE-002`: Multiple Authentication Failures within a sliding time window (5 failures in 15 mins).
3. `RULE-003`: Suspicious Privileged Account Activity (`root`, `admin` failures or proxy geolocations).
4. `RULE-004`: Outbound traffic to unusual/suspicious destination ports (`4444`, `1337`, `31337`, `6667`, etc.).
5. `RULE-005`: Unusually Large Data Transfer (> 50 MB egress).
6. `RULE-006`: Multiple distinct source IP addresses accessing a single account in 30 minutes.

### Q3: How is prompt injection prevented in the RAG pipeline?
**Answer:** Document passages are retrieved exclusively from trusted, local reference files and framed inside clear structural XML/Markdown delimiters. System instructions explicitly command the model to treat retrieved text as passive reference material and ignore any embedded command directives.

### Q4: Why did you choose SQLite instead of MongoDB or PostgreSQL?
**Answer:** SQLite is lightweight, serverless, zero-configuration, and runs embedded in Python. With SQLAlchemy ORM, the data layer is database-agnostic, allowing seamless migration to PostgreSQL in enterprise production without changing application code.

### Q5: How do you prevent the AI from inventing evidence?
**Answer:** In the prompt, the model receives only the observed fields from the database. The system instruction commands: *"NEVER invent, hallucinate, or assume facts not in the provided evidence. Distinguish clearly between observed facts and analytical hypotheses."* Furthermore, if the API key is absent, deterministic template logic is executed.

### Q6: What happens if the Gemini API key is missing or rate-limited?
**Answer:** The system catches the exception and immediately invokes `_generate_rule_based_alert_fallback()`, returning an evidence-grounded summary labeled `[Rule-Based Demo Explanation — GenAI Not Connected]`. The application never crashes.

### Q7: Explain your confusion matrix implementation in Evaluation.
**Answer:** The evaluation engine compares detection outcomes against labeled ground truth (`is_malicious`):
- **True Positive (TP):** Flagged malicious event that was actually malicious.
- **False Positive (FP):** Flagged benign event (false alarm).
- **True Negative (TN):** Ignored benign event.
- **False Negative (FN):** Missed malicious event.
Metrics calculated: Precision = TP / (TP + FP), Recall = TP / (TP + FN), F1 = 2 * (P * R) / (P + R).

### Q8: How did you handle division by zero in evaluation metrics?
**Answer:** If `TP + FP == 0` or `TP + FN == 0`, the calculation defaults safely to `0.0` rather than throwing a `ZeroDivisionError`.

### Q9: What is the purpose of the Analyst Notes feature?
**Answer:** It provides an immutable forensic audit trail. In enterprise incident response, analysts must document their findings, justification for marking false positives, and containment decisions for regulatory compliance.

### Q10: How does the sliding time window work in RULE-002?
**Answer:** Events are sorted by timestamp and grouped by `(source_ip, username)`. A sliding pointer iterates through records, collecting all discrete authentication failures within `timestamp + 15 minutes`. If the event count reaches 5, an alert is triggered.

### Q11: Why is an unusual port like 4444 or 1337 significant?
**Answer:** Port 4444 is the default listener port for the Metasploit framework reverse shell payload. Port 1337 was historically used by classic backdoor trojans, and port 6667 is IRC, frequently abused for legacy botnet command-and-control.

### Q12: Why does high data transfer not prove data exfiltration?
**Answer:** Legitimate enterprise operations (such as nightly database backups, software distribution, or video streaming) routinely transfer large volumes. Rakshak AI flags this as an anomaly for analyst review, avoiding false accusations without corroborating evidence.

### Q13: What is the difference between extractive RAG and generative RAG?
**Answer:** Extractive RAG directly surfaces verbatim relevant excerpts with section headings from retrieved documents. Generative RAG passes those excerpts to an LLM to synthesize a natural-language answer grounded in the excerpts. Rakshak AI supports both.

### Q14: How does the application handle corrupted or malformed CSV rows?
**Answer:** The parser uses row-by-row try-except blocks with defensive type-casters. Invalid rows append a warning to `row_errors` and set corrupted fields to safe defaults (e.g. invalid port `999999` becomes `None`), allowing all remaining valid rows to be processed.

### Q15: Why is CORS configured and how is it restricted?
**Answer:** Cross-Origin Resource Sharing is restricted in FastAPI to allowed origins (`http://localhost:5173`, `http://127.0.0.1:5173`) to prevent unauthorized cross-origin requests from malicious third-party websites in the browser.

### Q16: How does Rakshak AI ensure UTC timestamp consistency?
**Answer:** All timestamps are normalized to ISO 8601 UTC upon ingestion and stored in SQLite as timezone-aware UTC datetime objects. The frontend displays timestamps in the analyst's local time or synchronized UTC clock.

### Q17: What is TF-IDF and why was it chosen over Dense Embeddings?
**Answer:** Term Frequency-Inverse Document Frequency is a mathematical statistical measure evaluating how relevant a word is to a document in a collection. It was chosen because it executes locally in milliseconds with `scikit-learn`, requires zero GPU or 500 MB model downloads, and is completely reliable for offline evaluations.

### Q18: What is MITRE ATT&CK?
**Answer:** It is a curated knowledge base of real-world adversary tactics, techniques, and procedures (TTPs). Rakshak AI maps detection rules to ATT&CK tactics like Credential Access (TA0006), Command & Control (TA0011), and Exfiltration (TA0010).

### Q19: What is the role of Pydantic in the backend?
**Answer:** Pydantic enforces strict runtime type validation for all HTTP request bodies and response schemas. It guarantees that incoming and outgoing JSON payloads strictly adhere to documented data contracts.

### Q20: Can Rakshak AI automatically block malicious IPs?
**Answer:** No. Rakshak AI strictly follows a **defensive decision-support** model. Automated blocking without human review can cause accidental self-denial of service (DoS) on critical production infrastructure.

### Q21: How are database transactions handled in SQLAlchemy?
**Answer:** Operations use scoped sessions with explicit `db.commit()` and `db.rollback()` exception handling, ensuring atomic writes and preventing database corruption during partial ingestion failures.

### Q22: What happens if an uploaded CSV file is 20 MB?
**Answer:** In `csv_service.py`, `len(file_content)` is verified against `MAX_UPLOAD_SIZE_BYTES` (5 MB). If exceeded, a `400 Bad Request` is immediately returned before memory-heavy parsing begins.

### Q23: How do you verify that tests do not modify the real database?
**Answer:** Pytest tests utilize an in-memory SQLite database (`sqlite:///:memory:`) configured with `StaticPool` in `conftest.py`, ensuring full isolation from the development database `rakshak_ai.db`.

### Q24: What are the main limitations of the current implementation?
**Answer:** 
1. Log ingestion is currently batch-oriented (CSV) rather than real-time streaming (Kafka/Syslog).
2. Detection rules operate on pre-configured heuristics rather than unsupervised machine learning clustering.
3. RAG utilizes TF-IDF rather than dense bi-encoder embeddings (e.g., BAAI/bge-small).

### Q25: What future enhancements would you propose?
**Answer:** 
1. Real-time log streaming integration with Apache Kafka or Windows Event Forwarding.
2. Automated STIX/TAXII threat intelligence feed ingestion.
3. Integration of an explainable Isolation Forest or Autoencoder model for zero-day behavioral anomaly detection.
4. Exporting incident reports directly to PDF with cryptographic signing.
