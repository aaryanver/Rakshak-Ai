# Authentication Security and Credential Protection

## Authentication Threats and Attack Vectors
Authentication is the primary perimeter for enterprise identity and access management. Threat actors frequently exploit authentication weaknesses through automated and targeted vectors:
- Brute-force attacks: Repeated systematic password guessing attempts against a single user account.
- Password spraying: Testing a small list of common passwords across many accounts to bypass traditional per-account lockout policies.
- Credential stuffing: Leveraging compromised username/password pairs obtained from third-party data breaches.
- Session hijacking: Stealing session tokens, cookies, or Kerberos tickets to impersonate authenticated users.
- Privilege escalation: Moving from standard user rights to domain administrator or root privileges through credential theft or token manipulation.

## Investigating Repeated Failed Logins
When an analyst identifies elevated failed login counts (e.g., 10 or more attempts within minutes):
1. Identify the source IP and verify geographic origin, hosting provider reputation, and whether the IP belongs to internal networks or VPN concentrators.
2. Check whether failure reasons indicate nonexistent user accounts (enumeration), invalid passwords (guessing), or account lockouts.
3. Determine if any subsequent attempt succeeded from the same IP or associated subnets. A success immediately following a burst of failures is a high-confidence indicator of compromised credentials.
4. Verify if the targeted account is an administrative, service, or executive account requiring escalated containment priority.
5. Inquire whether scheduled automated jobs, expired cached credentials, or script misconfigurations generated the failure volume before concluding an external attack took place.

## Privileged Account Security and Monitoring
Privileged accounts (root, Administrator, secops_admin, service principals) hold elevated permissions capable of reconfiguring defensive agents and accessing proprietary data stores.
Defensive principles include:
- Privileged Access Management (PAM): Enforce just-in-time access, credential vaulting, and session recording.
- Multi-Factor Authentication (MFA): Require phishing-resistant FIDO2/WebAuthn tokens for all privileged logins.
- Monitoring anomalous activity: Alert on privileged logins outside standard business hours, from unexpected geolocations, or from workstations not designated as Privileged Access Workstations (PAWs).
- Segregation of duties: Prohibit administrators from using privileged credentials for routine tasks such as email reading and web browsing.

## Managing Multiple Source IPs for a Single Account
An account authenticating from disparate IP addresses or geographically impossible distances within a narrow time window (e.g., under 30 minutes) suggests:
1. Session or token theft where an attacker uses an active session from an external proxy while the genuine user works locally.
2. Concurrent logins through VPN and direct internet routing.
3. Legitimate mobile device roaming across cellular towers and Wi-Fi networks.
Analysts should review User-Agent strings, TLS fingerprinting, and device posture telemetry to distinguish mobile handoffs from concurrent session hijackings.

## False Positive Management in Authentication
Legitimate factors frequently trigger authentication alerts:
- Expired service account passwords hardcoded in internal batch scripts.
- Mobile phones reconnecting with stale Active Directory credentials after corporate network changes.
- Automated vulnerability scanners conducting authorized credential audits.
Analysts must record root cause documentation and fine-tune detection thresholds or whitelist static internal service IPs rather than disabling global detection rules.
