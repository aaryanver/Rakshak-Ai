# Rakshak AI — Automated Testing & Quality Assurance Guide

## 1. Test Suite Overview

Rakshak AI features a comprehensive automated testing suite built with **Pytest** and **FastAPI TestClient**. The test suite executes in under 2 seconds and evaluates all core engines:
- Detection rules and false-positive prevention
- CSV ingestion validation and malformed row resilience
- Alerts database persistence, status changes, and analyst notes
- RAG document loading, TF-IDF cosine similarity retrieval, and threshold filtering
- Report generation and Markdown export
- Confusion matrix and evaluation metric edge cases (including division by zero)
- Health and root endpoint availability

---

## 2. Running Automated Tests

To execute the test suite from the repository root:

```powershell
# In Windows PowerShell:
python -m pytest backend/app/tests -v
```

### Verified Test Results:
```text
backend/app/tests/test_alerts.py::test_alert_lifecycle PASSED            [  5%]
backend/app/tests/test_analysis.py::test_valid_csv_parsing PASSED        [ 10%]
backend/app/tests/test_analysis.py::test_empty_csv_raises_error PASSED   [ 15%]
backend/app/tests/test_analysis.py::test_missing_required_column PASSED  [ 21%]
backend/app/tests/test_analysis.py::test_malformed_rows_graceful_handling PASSED [ 26%]
backend/app/tests/test_detection.py::test_rule_1_repeated_failed_logins PASSED [ 31%]
backend/app/tests/test_detection.py::test_rule_2_auth_failures_window PASSED [ 36%]
backend/app/tests/test_detection.py::test_rule_3_privileged_activity PASSED [ 42%]
backend/app/tests/test_detection.py::test_rule_4_unusual_ports PASSED    [ 47%]
backend/app/tests/test_detection.py::test_rule_5_large_transfer PASSED   [ 52%]
backend/app/tests/test_detection.py::test_rule_6_multi_ip_account PASSED [ 57%]
backend/app/tests/test_evaluation.py::test_evaluation_metrics_calculation PASSED [ 63%]
backend/app/tests/test_evaluation.py::test_evaluation_zero_division PASSED [ 68%]
backend/app/tests/test_health.py::test_health_endpoint PASSED            [ 73%]
backend/app/tests/test_health.py::test_root_endpoint PASSED              [ 78%]
backend/app/tests/test_rag.py::test_rag_service_loading PASSED           [ 84%]
backend/app/tests/test_rag.py::test_rag_retrieval_relevance PASSED       [ 89%]
backend/app/tests/test_rag.py::test_rag_unrelated_query_threshold PASSED [ 94%]
backend/app/tests/test_reports.py::test_report_generation_and_download PASSED [100%]

======================= 19 passed in 0.63s =======================
```

---

## 3. Test Modules Breakdown

### `test_detection.py`
- **Rule 1 (RULE-001):** Validates that events with `failed_logins >= 10` trigger high-severity alerts, while `failed_logins = 3` does not trigger.
- **Rule 2 (RULE-002):** Validates that 5 authentication failures within a 15-minute sliding window trigger, while successful logins do not.
- **Rule 3 (RULE-003):** Validates that failed logins or anomalies on privileged accounts (`root`, `admin`) trigger critical/high alerts, whereas normal user failures do not trigger RULE-003.
- **Rule 4 (RULE-004):** Validates that connections to prohibited destination ports (`4444`, `1337`, `31337`) trigger, while standard ports (`443`) do not.
- **Rule 5 (RULE-005):** Validates that byte transfers exceeding 50 MB trigger, while 2 MB transfers pass without alert.
- **Rule 6 (RULE-006):** Validates that single accounts active from >= 2 distinct IPs within 30 minutes are flagged.

### `test_analysis.py`
- Tests valid CSV schemas.
- Tests empty file rejection (`ValueError: Uploaded file is empty`).
- Tests rejection when mandatory columns (`event_type`, `status`) are missing.
- Tests graceful handling of malformed rows (ports out of range, non-numeric strings) without crashing the ingestion engine.

### `test_rag.py`
- Tests loading and chunking of markdown reference files.
- Tests that TF-IDF cosine similarity retrieves relevant defensive documents for cybersecurity keywords.
- Tests that unrelated queries (e.g., cake recipes) fall below the `0.06` threshold and return 0 citations.

### `test_alerts.py`
- Tests alert creation, API retrieval, status updates (`New` -> `Under Review`), and adding analyst investigation notes.

### `test_reports.py`
- Tests compiling an Incident Assessment Report for an analysis and downloading it as formatted Markdown.

### `test_evaluation.py`
- Tests confusion matrix calculation (TP, FP, TN, FN) and verifies mathematical stability with zero-division handling.
