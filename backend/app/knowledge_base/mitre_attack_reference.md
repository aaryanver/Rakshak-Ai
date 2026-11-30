# MITRE ATT&CK Framework Reference for Defensive Teams

## Understanding the MITRE ATT&CK Matrix
The MITRE ATT&CK (Adversarial Tactics, Techniques, and Common Knowledge) framework is a globally accessible, curated knowledge base of adversary behaviors based on real-world cyber observations. It provides a standardized taxonomy for describing security postures, detection rules, and threat hunting strategies.

## Mapping Detection Rules to ATT&CK Tactics and Techniques

### Tactic: Credential Access (TA0006)
Adversaries attempt to steal credentials such as usernames and passwords to acquire legitimate access.
- Technique T1110 (Brute Force):
  - T1110.001 (Password Guessing): Systematically guessing passwords against specific accounts.
  - T1110.003 (Password Spraying): Using a few popular passwords across broad sets of enterprise accounts to circumvent lockouts.
  - Mitigations: Account lockout policies with exponential backoff, hardware token MFA, and proactive credential breach monitoring.

### Tactic: Initial Access & Persistence (TA0001, TA0003)
Adversaries seek entry into enterprise systems and maintain footholds.
- Technique T1078 (Valid Accounts):
  - T1078.001 (Default Accounts) & T1078.002 (Domain Accounts): Misuse of administrative or service accounts.
  - Detections: Alerts triggered on administrative accounts authenticating from unfamiliar source IPs or executing unusual administrative utilities.

### Tactic: Command and Control (TA0011)
Adversaries establish communication paths between compromised internal endpoints and their external control infrastructure.
- Technique T1571 (Non-Standard Port):
  - Adversaries communicate using standard application layer protocols on non-standard ports (e.g., HTTP on port 4444 or 8888) or unassigned transport ports to evade simple firewall rule sets.
  - Mitigations: Strict egress boundary inspection, deep packet inspection (DPI), and proxy filtering.

### Tactic: Exfiltration (TA0010)
Adversaries extract sensitive intellectual property, customer data, or security configurations.
- Technique T1041 (Exfiltration Over C2 Channel) and Technique T1048 (Exfiltration Over Alternative Protocol):
  - Transferring stolen data to external servers or cloud repositories.
  - Detections: Statistical anomalies in egress byte volume, prolonged outbound data transfers, and unexpected external archive destination addresses.

## Principles of Defensive Rule Design
When engineering detection rules aligned with ATT&CK:
1. Avoid Rigid IOCs: Hashes and IP addresses change rapidly; focus on behavioral patterns (Tactics, Techniques, Procedures - TTPs).
2. Measure False Positive Rates: Track rule precision and recall against historical datasets to prevent alert fatigue among Tier 1 analysts.
3. Provide Contextual Triage Steps: Pair every detection rule with explicit response playbooks and associated ATT&CK IDs.
