# Incident Response Fundamentals and Lifecycle

## Overview of Incident Response
Incident response (IR) is an organized approach to addressing and managing the aftermath of a security breach or cyberattack. The primary objective is to handle the situation in a way that limits damage, reduces recovery time and costs, and prevents future recurrence. Standard incident response frameworks, such as NIST SP 800-61 Rev. 2 and SANS, divide the IR lifecycle into structured phases: Preparation, Detection & Analysis, Containment, Eradication, Recovery, and Post-Incident Activity.

## Preparation Phase
Preparation is the foundation of incident management. Organizations must establish clear IR policies, define incident classification criteria, assemble cross-functional response teams, and deploy telemetry collectors. Defensive tools, centralized logging, secure communication channels, and forensic toolkits must be tested before an event occurs. Tabletop exercises and continuous review of access privileges ensure operational readiness.

## Detection and Analysis Phase
The detection phase involves identifying precursor events and indicators of compromise (IOCs). Analysts correlate events from network sensors, host endpoints, authentication logs, and SIEM rules. Key investigative activities include:
1. Validating whether an alert represents a true security incident or an operational false positive.
2. Determining the scope of affected systems, accounts, and network segments.
3. Establishing an evidence timeline using synchronized UTC timestamps.
4. Preserving volatile memory, system state, and raw log artifacts before initiating disruptive remediation.
Analysts must never jump to conclusions based solely on a single metric without verifying contextual telemetry.

## Containment Strategies: Short-Term vs Long-Term
Containment stops an adversary from expanding access while preventing further loss of data.
- Short-term containment focuses on immediate isolation: disconnecting compromised hosts from the local subnet, temporarily disabling compromised credentials, and applying network perimeter blocks at egress gateways.
- Long-term containment focuses on sustainable operations: redirecting traffic to honeypots or sandbox environments, patching vulnerabilities, and deploying host-based monitoring agents to observe attacker behaviors without exposing production assets.

## Eradication and System Recovery
During eradication, responders eliminate all artifacts of the attacker from the environment. This includes terminating malicious processes, removing persistent registry keys or scheduled tasks, revoking compromised SSH keys or tokens, and reimaging affected operating systems.
Recovery involves securely restoring systems to normal operations:
1. Restoring systems from verified, clean backups taken prior to the compromise timestamp.
2. Implementing enhanced logging and alerting on restored systems.
3. Requiring mandatory password and multi-factor authentication (MFA) resets for affected accounts.
4. Monitoring network traffic closely for re-infection or secondary access attempts.

## Post-Incident Review and Lessons Learned
Within two weeks of incident closure, responders and stakeholders must conduct a formal post-incident review (blameless post-mortem). Documentation must address:
- Exactly what happened and at what timestamps.
- How well the response team performed according to standard operating procedures.
- Where detection telemetry was delayed, missing, or obscured.
- Corrective actions required to harden defenses against similar threat tactics in the future.
