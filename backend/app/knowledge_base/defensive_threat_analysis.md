# Defensive Threat Analysis and Evidence-Grounded Reasoning

## Foundational Tenets of Defensive Reasoning
Security analysis requires strict evidentiary rigor. Defensive intelligence tools must assist human operators without hallucinating threats, fabricating IOCs, or jumping to conclusions unsupported by audit trails.

## The Principle of Non-Fabrication
In defensive AI architectures:
1. Deterministic Detection vs Generative Explanation: The detection engine alone declares whether a predefined threshold or pattern has fired. Generative AI models are strictly restricted to synthesizing observations, translating technical telemetry into plain language, and suggesting investigation playbooks.
2. Grounded Evidence: An analyst or model must never claim a user account is compromised unless direct telemetry (such as successful authentication following high failed attempts, anomalous privilege escalation, or confirmed C2 callbacks) is present in the record.
3. Expressing Confidence and Uncertainty: When evidence is ambiguous (such as an administrative login from a new IP during off-hours), the system must note plausible benign reasons (VPN roaming, on-call maintenance) alongside threat hypotheses.

## Triaging Security Alerts: A Systematic 5-Step Process
1. Verify Alert Trigger: Review the exact detection rule name, threshold setting, and observed metric value.
2. Correlate Surrounding Events: Examine events 30 minutes before and after the alert for related activity by the same user or source IP.
3. Assess Asset & Identity Value: Determine whether the involved account is an executive, domain administrator, or service account, and whether the destination host holds critical data.
4. Consult Defensive Guidance: Query organizational knowledge bases and frameworks (RAG) for established investigation protocols and containment options.
5. Record Analyst Decision: Mark the alert status (Confirmed Suspicious, Under Review, False Positive) and document an explicit justification in analyst notes.

## Safe Action Boundaries
Defensive software must operate as human-in-the-loop decision-support systems:
- Automated blocking of critical IP addresses or disabling production accounts without human analyst review can result in self-inflicted denial of service.
- Rakshak AI provides intelligence, correlation, and evidence synthesis, leaving containment enforcement and remediations to authorized security engineers.
