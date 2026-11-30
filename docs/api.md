# Rakshak AI — REST API Documentation

Rakshak AI exposes a comprehensive, RESTful API under `/api` alongside Swagger OpenAPI documentation at `/docs`.

## Base URL
`http://127.0.0.1:8000`

---

## 1. System & Health

### `GET /health`
Returns system status, database connectivity, and configured AI/RAG state.
- **Response `200 OK`**:
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "app_name": "Rakshak AI — Cyber Defence Intelligence Platform",
  "database": "connected",
  "gemini_provider": "fallback_mode_active (no key configured)",
  "knowledge_base": "ready (24 chunks indexed across 6 documents)"
}
```

### `GET /api/settings`
Returns current detection thresholds, model settings, and indexed knowledge documents.

### `POST /api/settings/reset-demo?confirm=true`
Confirmation-protected endpoint to safely purge demo database records without dropping schema.

---

## 2. Dashboard

### `GET /api/dashboard/summary`
Returns real-time aggregated metrics across all analyses and alerts.
- **Fields:** `total_events`, `total_alerts`, `pending_reviews`, `total_analyses`, `severity_counts`, `latest_analysis`, `ai_mode`.

### `GET /api/dashboard/trends`
Returns timeline volume buckets, top event types, severity breakdown, and most active source IPs.

---

## 3. Log Ingestion & Security Analysis

### `POST /api/analysis/upload`
Uploads a security event CSV log file (`multipart/form-data`) and runs the detection pipeline.
- **Request Body:** Form data with `file: UploadFile`
- **Supported Columns:** `timestamp`, `source_ip`, `username`, `event_type`, `status`, `failed_logins`, `destination_port`, `bytes_transferred`, `country`, `user_agent`.

### `POST /api/analysis/sample`
Immediately ingests and analyzes the built-in synthetic cybersecurity dataset (`sample_security_events.csv`).

### `GET /api/analysis`
Returns a list of all historical log analyses with event counts and timestamps.

### `GET /api/analysis/{analysis_id}`
Returns complete analysis metadata along with all triggered alerts.

### `DELETE /api/analysis/{analysis_id}`
Cascading deletion of a specific analysis, its raw events, and generated alerts.

---

## 4. Alerts & Analyst Triage

### `GET /api/alerts`
Paginated search and filter endpoint for security alerts.
- **Query Parameters:**
  - `page` (int, default `1`)
  - `page_size` (int, default `20`)
  - `severity` (`Critical`, `High`, `Medium`, `Low`, or `all`)
  - `status` (`New`, `Under Review`, `Confirmed Suspicious`, `False Positive`, or `all`)
  - `rule_id` (`RULE-001` through `RULE-006` or `all`)
  - `search` (free-text search across titles, IPs, and usernames)

### `GET /api/alerts/{alert_id}`
Returns granular alert details including triggering condition, observed metrics, raw event evidence, AI explanation, suggested triage playbooks, and analyst notes.

### `PATCH /api/alerts/{alert_id}/status`
Updates the status of an alert and records the reviewing analyst.
- **Request Body:**
```json
{
  "status": "Under Review",
  "reviewed_by": "SecOps Analyst",
  "reviewer_notes": "Cross-referencing source IP with corporate VPN logs."
}
```

### `POST /api/alerts/{alert_id}/notes`
Appends an analyst note to the alert investigation timeline.
- **Request Body:**
```json
{
  "author": "Analyst Jane Doe",
  "note_text": "Confirmed legitimate off-hours batch job script."
}
```

### `POST /api/alerts/{alert_id}/explain`
Regenerates or fetches fresh AI-assisted explanations using RAG retrieval for the specified alert.

---

## 5. Defensive Knowledge Assistant (RAG)

### `POST /api/knowledge/query`
Natural language defensive cybersecurity query endpoint.
- **Request Body:**
```json
{
  "query": "What are recommended defensive steps for repeated failed logins?",
  "top_k": 3
}
```
- **Response `200 OK`:**
```json
{
  "query": "What are recommended defensive steps for repeated failed logins?",
  "answer": "Grounded answer text synthesized from retrieved defensive documentation...",
  "citations": [
    {
      "source_title": "Authentication Security and Credential Protection",
      "section": "Investigating Repeated Failed Logins",
      "content_snippet": "When an analyst identifies elevated failed login counts...",
      "relevance_score": 0.4285
    }
  ],
  "mode": "fallback_extractive_rag",
  "sufficient_evidence": true
}
```

### `GET /api/knowledge/sources`
Returns catalog of indexed local defensive reference documents and their section topics.

### `GET /api/knowledge/health`
Returns chunk counts and TF-IDF index operational parameters.

---

## 6. Incident Reporting

### `POST /api/reports/generate`
Generates a comprehensive incident report for an analysis.
- **Request Body:**
```json
{
  "analysis_id": "optional-uuid-here",
  "title": "Incident Assessment: Q4 Security Logs"
}
```

### `GET /api/reports`
Lists all generated incident reports.

### `GET /api/reports/{report_id}`
Fetches JSON report details.

### `GET /api/reports/{report_id}/download`
Downloads the formatted report as a `text/markdown` file (`Content-Disposition: attachment`).

---

## 7. Evaluation & Validation

### `GET /api/evaluation/summary`
Calculates and returns detection performance metrics (TP, FP, TN, FN, Precision, Recall, F1 score, Accuracy) against the labeled validation dataset.

### `POST /api/evaluation/run`
Reruns the benchmark evaluation and returns freshly computed metrics.
