# Security Log Investigation and Evidence Preservation

## The Science of Defensive Log Analysis
Security log analysis is the methodical inspection of historical audit records to reconstruct timelines, validate alerts, and identify adversary behavior. Without centralized, tamper-resistant logging, defensive analysts cannot establish the scope or impact of an unauthorized intrusion.

## Essential Telemetry Fields in Security Logs
Effective security event analysis requires standard log schemas:
- Timestamp: ISO 8601 UTC timestamp format is mandatory.
- Source and Destination Addresses: IPv4/IPv6 addresses, MAC addresses, and hostnames.
- User Context: Operating system username, security identifiers (SIDs), or cloud identity emails.
- Event Identification: Distinct category (Authentication, File Access, Network Flow, Process Creation).
- Outcome / Status: Explicit success or failure indicators and system error codes.
- Diagnostic Metrics: Failed login count, transferred byte sizes, destination ports, and User-Agent headers.

## Chain of Custody and Evidence Handling
When collecting log files for investigative reporting or legal proceedings:
1. Preserve Original Artifacts: Maintain pristine copies of raw log exports and compute cryptographic hashes (SHA-256) immediately upon acquisition.
2. Read-Only Storage: Store evidentiary logs in append-only, write-once-read-many (WORM) storage to prevent modification by compromised accounts.
3. Accurate Attribution: Document the forensic analyst name, export tool version, timestamp of retrieval, and data sources.
4. Separate Inferences from Observations: In incident documentation, clearly delineate directly observed facts (e.g., "Event ID 4625 logged 12 consecutive times") from analyst interpretations (e.g., "Indicates a high likelihood of automated brute-force password guessing").

## Identifying and Handling Log Ingestion Errors
Log collection pipelines regularly encounter ingestion issues:
- Schema Mismatches: Inconsistent column names (e.g., `src_ip` vs `source_ip` vs `client_ip`).
- Malformed Timestamps: Missing timezone offsets, disparate local time zones, or invalid date strings.
- Truncated or Null Values: Incomplete network records caused by buffer exhaustion during volumetric spikes.
- Data Corruption: Unescaped delimiter commas in User-Agent strings.
Defensive log parsers must validate schemas strictly, record row-level errors for corrupt entries, and process valid records without crashing.
