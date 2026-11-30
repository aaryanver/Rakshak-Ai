import json
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional
from collections import defaultdict
from app.config import settings

class DetectionResult:
    def __init__(
        self,
        rule_id: str,
        rule_name: str,
        severity: str,
        title: str,
        description: str,
        trigger_condition: str,
        observed_value: str,
        threshold_value: str,
        evidence_summary: str,
        suggested_steps: str,
        confidence_notes: str,
        relevant_event_ids: List[str],
        source_ip: Optional[str] = None,
        username: Optional[str] = None,
        event_timestamp: Optional[datetime] = None,
        status: str = "New"
    ):
        self.rule_id = rule_id
        self.rule_name = rule_name
        self.severity = severity
        self.title = title
        self.description = description
        self.trigger_condition = trigger_condition
        self.observed_value = observed_value
        self.threshold_value = threshold_value
        self.evidence_summary = evidence_summary
        self.suggested_steps = suggested_steps
        self.confidence_notes = confidence_notes
        self.relevant_event_ids = relevant_event_ids
        self.source_ip = source_ip
        self.username = username
        self.event_timestamp = event_timestamp
        self.status = status

    def to_dict(self) -> Dict[str, Any]:
        return {
            "rule_id": self.rule_id,
            "rule_name": self.rule_name,
            "severity": self.severity,
            "title": self.title,
            "description": self.description,
            "trigger_condition": self.trigger_condition,
            "observed_value": self.observed_value,
            "threshold_value": self.threshold_value,
            "evidence_summary": self.evidence_summary,
            "suggested_steps": self.suggested_steps,
            "confidence_notes": self.confidence_notes,
            "relevant_event_ids": json.dumps(self.relevant_event_ids),
            "source_ip": self.source_ip,
            "username": self.username,
            "event_timestamp": self.event_timestamp,
            "status": self.status
        }

class DetectionEngine:
    def __init__(
        self,
        failed_login_threshold: int = None,
        auth_failure_count_threshold: int = None,
        auth_failure_window_minutes: int = None,
        large_transfer_threshold_bytes: int = None,
        multi_ip_window_minutes: int = None,
        unusual_ports: List[int] = None,
        privileged_users: List[str] = None
    ):
        self.failed_login_threshold = failed_login_threshold or settings.FAILED_LOGIN_THRESHOLD
        self.auth_failure_count_threshold = auth_failure_count_threshold or settings.AUTH_FAILURE_COUNT_THRESHOLD
        self.auth_failure_window_minutes = auth_failure_window_minutes or settings.AUTH_FAILURE_WINDOW_MINUTES
        self.large_transfer_threshold_bytes = large_transfer_threshold_bytes or settings.LARGE_TRANSFER_THRESHOLD_BYTES
        self.multi_ip_window_minutes = multi_ip_window_minutes or settings.MULTI_IP_WINDOW_MINUTES
        self.unusual_ports = unusual_ports or settings.UNUSUAL_PORTS
        self.privileged_users = [u.lower() for u in (privileged_users or settings.PRIVILEGED_USERS)]

    def run_detection(self, events: List[Dict[str, Any]]) -> List[DetectionResult]:
        """
        Executes deterministic detection rules across input events.
        Maintains separation between rule-based triggers and generative AI.
        """
        if not events:
            return []

        alerts: List[DetectionResult] = []

        # Rule 1: Repeated Failed Logins on single event/counter
        alerts.extend(self._check_rule_1_repeated_failed_logins(events))

        # Rule 2: Multiple Authentication Failures within time window
        alerts.extend(self._check_rule_2_auth_failures_window(events))

        # Rule 3: Suspicious Privileged Account Activity
        alerts.extend(self._check_rule_3_privileged_activity(events))

        # Rule 4: Unusual Destination Port
        alerts.extend(self._check_rule_4_unusual_ports(events))

        # Rule 5: Unusually Large Data Transfer
        alerts.extend(self._check_rule_5_large_transfer(events))

        # Rule 6: Multiple Source IPs for Single Account within window
        alerts.extend(self._check_rule_6_multiple_source_ips(events))

        return alerts

    def _check_rule_1_repeated_failed_logins(self, events: List[Dict[str, Any]]) -> List[DetectionResult]:
        """Rule 1: Flag individual records where failed_logins counter >= threshold."""
        results = []
        for ev in events:
            failed_count = ev.get("failed_logins", 0)
            if failed_count >= self.failed_login_threshold:
                ip = ev.get("source_ip", "Unknown")
                user = ev.get("username", "Unknown")
                ts = ev.get("timestamp")
                results.append(DetectionResult(
                    rule_id="RULE-001",
                    rule_name="Repeated Failed Logins",
                    severity="High",
                    title=f"Excessive Failed Logins ({failed_count} attempts) for {user}",
                    description=f"Observed {failed_count} sequential failed authentication attempts from IP {ip} targeting user '{user}'.",
                    trigger_condition=f"failed_logins >= {self.failed_login_threshold}",
                    observed_value=f"{failed_count} failed logins",
                    threshold_value=f"{self.failed_login_threshold}",
                    evidence_summary=f"Event seq #{ev.get('event_seq', '?')}: Source IP={ip}, User={user}, Status={ev.get('status')}, Failed Count={failed_count}.",
                    suggested_steps="1. Verify whether the IP originates from an external threat actor or authorized internal script.\n2. Check if an account lockout or successful subsequent login occurred.\n3. Reset credentials if compromise is suspected.",
                    confidence_notes="High confidence: Counter directly provided in log record.",
                    relevant_event_ids=[ev.get("id")],
                    source_ip=ip,
                    username=user,
                    event_timestamp=ts
                ))
        return results

    @staticmethod
    def _event_sort_key(ev: Dict[str, Any]) -> datetime:
        """Return a timezone-aware UTC timestamp for safe chronological sorting."""
        ts = ev.get("timestamp")
        if ts is None:
            return datetime.min.replace(tzinfo=timezone.utc)
        return ts if ts.tzinfo is not None else ts.replace(tzinfo=timezone.utc)

    def _check_rule_2_auth_failures_window(self, events: List[Dict[str, Any]]) -> List[DetectionResult]:
        """Rule 2: Group distinct failure events by user or IP within a rolling time window."""
        results = []
        # Filter authentication failure events
        failure_events = []
        for ev in events:
            etype = str(ev.get("event_type", "")).lower()
            status = str(ev.get("status", "")).lower()
            if status in ["failure", "failed", "error", "denied"] and any(k in etype for k in ["login", "auth", "signin", "ssh", "session"]):
                failure_events.append(ev)

        failure_events.sort(key=self._event_sort_key)

        # Group by (source_ip, username)
        grouped = defaultdict(list)
        for ev in failure_events:
            key = (ev.get("source_ip") or "unknown_ip", ev.get("username") or "unknown_user")
            grouped[key].append(ev)

        for (ip, user), ev_list in grouped.items():
            if len(ev_list) < self.auth_failure_count_threshold:
                continue

            # Check sliding window
            window_delta = timedelta(minutes=self.auth_failure_window_minutes)
            i = 0
            while i < len(ev_list):
                start_time = ev_list[i].get("timestamp") or datetime.now(timezone.utc)
                window_events = [
                    e for e in ev_list[i:]
                    if (e.get("timestamp") or datetime.now(timezone.utc)) - start_time <= window_delta
                ]
                if len(window_events) >= self.auth_failure_count_threshold:
                    matched_ids = [e.get("id") for e in window_events]
                    results.append(DetectionResult(
                        rule_id="RULE-002",
                        rule_name="Multiple Authentication Failures in Time Window",
                        severity="High" if user.lower() in self.privileged_users else "Medium",
                        title=f"Burst of {len(window_events)} Authentication Failures in {self.auth_failure_window_minutes}m for {user}",
                        description=f"Detected {len(window_events)} discrete failed authentication attempts for user '{user}' from IP {ip} within {self.auth_failure_window_minutes} minutes.",
                        trigger_condition=f"count(failed_auth) >= {self.auth_failure_count_threshold} within {self.auth_failure_window_minutes} minutes",
                        observed_value=f"{len(window_events)} failures",
                        threshold_value=f"{self.auth_failure_count_threshold} failures in {self.auth_failure_window_minutes}m",
                        evidence_summary=f"Window from {window_events[0].get('timestamp')} to {window_events[-1].get('timestamp')}. Total events: {len(window_events)}.",
                        suggested_steps="1. Review authentication logs for automated spray patterns.\n2. Determine if the source IP is on known threat blacklists.\n3. Temporarily rate-limit or apply CAPTCHA challenge at ingress.",
                        confidence_notes="High confidence: Correlated across multiple discrete timestamps.",
                        relevant_event_ids=matched_ids,
                        source_ip=ip,
                        username=user,
                        event_timestamp=start_time
                    ))
                    # advance index past this window to avoid duplicate spam
                    i += len(window_events)
                else:
                    i += 1
        return results

    def _check_rule_3_privileged_activity(self, events: List[Dict[str, Any]]) -> List[DetectionResult]:
        """Rule 3: Flag suspicious privileged account actions (failed attempts, off-hours, or abnormal events)."""
        results = []
        for ev in events:
            user = str(ev.get("username", "")).lower()
            if user in self.privileged_users:
                status = str(ev.get("status", "")).lower()
                failed_count = ev.get("failed_logins", 0)
                country = str(ev.get("country", "")).lower()
                etype = str(ev.get("event_type", "")).lower()

                is_suspicious = False
                reasons = []

                if status in ["failed", "failure", "denied"] or failed_count > 0:
                    is_suspicious = True
                    reasons.append(f"Failed login attempt on privileged account (status={status}, failures={failed_count})")

                if any(k in etype for k in ["sudo_fail", "escalation", "policy_change", "bypass"]):
                    is_suspicious = True
                    reasons.append(f"High-risk privileged event type: '{etype}'")

                if country in ["unknown", "ru", "cn", "ir", "kp", "anonymous_proxy"]:
                    is_suspicious = True
                    reasons.append(f"Privileged access from high-risk or unusual geolocation: '{ev.get('country')}'")

                if is_suspicious:
                    ip = ev.get("source_ip", "Unknown")
                    ts = ev.get("timestamp")
                    results.append(DetectionResult(
                        rule_id="RULE-003",
                        rule_name="Suspicious Privileged Account Activity",
                        severity="Critical" if status in ["failed", "denied"] and failed_count >= 5 else "High",
                        title=f"Suspicious Privileged Activity on Account '{ev.get('username')}'",
                        description=f"Privileged account '{ev.get('username')}' triggered alert due to: {'; '.join(reasons)}.",
                        trigger_condition="username in privileged_users AND (failed_attempts > 0 OR abnormal_action OR unusual_geo)",
                        observed_value="; ".join(reasons),
                        threshold_value="Strict zero-anomaly policy for administrative credentials",
                        evidence_summary=f"Event seq #{ev.get('event_seq', '?')}: User={ev.get('username')}, IP={ip}, EventType={ev.get('event_type')}, Status={ev.get('status')}, Country={ev.get('country')}.",
                        suggested_steps="1. Immediately contact the privileged account owner via secondary out-of-band channel (phone/chat).\n2. Audit current active administrative sessions for unauthorized commands.\n3. Revoke active access tokens if the action was unapproved.",
                        confidence_notes="Requires human review: Administrative logins may be legitimate emergency maintenance.",
                        relevant_event_ids=[ev.get("id")],
                        source_ip=ip,
                        username=ev.get("username"),
                        event_timestamp=ts
                    ))
        return results

    def _check_rule_4_unusual_ports(self, events: List[Dict[str, Any]]) -> List[DetectionResult]:
        """Rule 4: Flag traffic connecting to unusual/known suspicious destination ports."""
        port_explanations = {
            4444: "Metasploit default reverse shell listener port",
            1337: "Classic Elite hacker backdoor / C2 communication port",
            31337: "Back Orifice Trojan backdoor default communication port",
            6667: "IRC protocol port frequently abused for legacy botnet coordination",
            8888: "Alternate HTTP/proxy port commonly hosting unauthorized administrative interfaces",
            5555: "ADB / Trojan remote control service port",
            9999: "Urgent/Arbitrary C2 callback listener port"
        }

        results = []
        for ev in events:
            port = ev.get("destination_port")
            if port and port in self.unusual_ports:
                ip = ev.get("source_ip", "Unknown")
                user = ev.get("username", "Unknown")
                ts = ev.get("timestamp")
                reason = port_explanations.get(port, f"Non-standard high-risk destination port {port}")
                results.append(DetectionResult(
                    rule_id="RULE-004",
                    rule_name="Unusual Destination Port Connection",
                    severity="Medium",
                    title=f"Outbound Traffic to Suspicious Port {port} from {ip}",
                    description=f"Identified network communication directed toward destination port {port} ({reason}).",
                    trigger_condition=f"destination_port in configured suspicious ports list ({self.unusual_ports})",
                    observed_value=f"Port {port} ({reason})",
                    threshold_value=f"Prohibited non-standard ports list",
                    evidence_summary=f"Event seq #{ev.get('event_seq', '?')}: Source IP={ip}, Dest Port={port}, Bytes={ev.get('bytes_transferred', 0)}, User={user}.",
                    suggested_steps="1. Identify the host endpoint process responsible for establishing socket to port " + str(port) + ".\n2. Inspect destination IP reputation and threat intelligence records.\n3. Enforce perimeter firewall egress filter.",
                    confidence_notes="Medium confidence: Legitimate custom internal services occasionally use ports 8888 or 5555.",
                    relevant_event_ids=[ev.get("id")],
                    source_ip=ip,
                    username=user,
                    event_timestamp=ts
                ))
        return results

    def _check_rule_5_large_transfer(self, events: List[Dict[str, Any]]) -> List[DetectionResult]:
        """Rule 5: Flag unusually large data transfer volumes."""
        results = []
        for ev in events:
            bytes_sent = ev.get("bytes_transferred", 0)
            if bytes_sent >= self.large_transfer_threshold_bytes:
                mb_transferred = round(bytes_sent / (1024 * 1024), 2)
                mb_threshold = round(self.large_transfer_threshold_bytes / (1024 * 1024), 2)
                ip = ev.get("source_ip", "Unknown")
                user = ev.get("username", "Unknown")
                ts = ev.get("timestamp")
                results.append(DetectionResult(
                    rule_id="RULE-005",
                    rule_name="Unusually Large Data Transfer",
                    severity="Medium",
                    title=f"Large Outbound Transfer ({mb_transferred} MB) by {user}",
                    description=f"Data volume of {mb_transferred} MB exceeded the anomalous volume threshold of {mb_threshold} MB.",
                    trigger_condition=f"bytes_transferred >= {self.large_transfer_threshold_bytes} bytes",
                    observed_value=f"{mb_transferred} MB ({bytes_sent:,} bytes)",
                    threshold_value=f"{mb_threshold} MB ({self.large_transfer_threshold_bytes:,} bytes)",
                    evidence_summary=f"Event seq #{ev.get('event_seq', '?')}: Source IP={ip}, User={user}, Bytes={bytes_sent:,}, Port={ev.get('destination_port')}.",
                    suggested_steps="1. Determine if this transfer represents authorized database backup, cloud sync, or video conferencing.\n2. Review data classification of files accessed around timestamp " + str(ts) + ".\n3. Check if destination IP belongs to public cloud storage (S3, Mega, Dropbox).",
                    confidence_notes="Defensive note: High volume alone does not prove exfiltration; operational baselines must be considered.",
                    relevant_event_ids=[ev.get("id")],
                    source_ip=ip,
                    username=user,
                    event_timestamp=ts
                ))
        return results

    def _check_rule_6_multiple_source_ips(self, events: List[Dict[str, Any]]) -> List[DetectionResult]:
        """Rule 6: Flag an account authenticating from multiple distinct source IPs within a narrow window."""
        results = []
        # Filter events with both username and source_ip
        valid_events = [
            e for e in events
            if e.get("username") and e.get("source_ip") and e.get("username").lower() != "unknown"
        ]
        valid_events.sort(key=self._event_sort_key)

        # Group by username
        user_groups = defaultdict(list)
        for ev in valid_events:
            user_groups[ev.get("username")].append(ev)

        window_delta = timedelta(minutes=self.multi_ip_window_minutes)

        for user, ev_list in user_groups.items():
            if len(ev_list) < 2:
                continue

            i = 0
            while i < len(ev_list):
                start_ts = ev_list[i].get("timestamp") or datetime.now(timezone.utc)
                window_events = [
                    e for e in ev_list[i:]
                    if (e.get("timestamp") or datetime.now(timezone.utc)) - start_ts <= window_delta
                ]
                distinct_ips = list({e.get("source_ip") for e in window_events if e.get("source_ip")})

                if len(distinct_ips) >= 2:
                    matched_ids = [e.get("id") for e in window_events]
                    ips_str = ", ".join(distinct_ips[:4])
                    results.append(DetectionResult(
                        rule_id="RULE-006",
                        rule_name="Multiple Source IPs for Single Account",
                        severity="High" if user.lower() in self.privileged_users else "Medium",
                        title=f"Account '{user}' Active from {len(distinct_ips)} Distinct IPs in {self.multi_ip_window_minutes}m",
                        description=f"Observed simultaneous or rapid sequential access for account '{user}' from {len(distinct_ips)} distinct IP addresses ({ips_str}) within {self.multi_ip_window_minutes} minutes.",
                        trigger_condition=f"count(distinct source_ip) >= 2 for user within {self.multi_ip_window_minutes} minutes",
                        observed_value=f"{len(distinct_ips)} distinct IPs: {ips_str}",
                        threshold_value=f"Single source IP per {self.multi_ip_window_minutes} minute window",
                        evidence_summary=f"Event count={len(window_events)}. IPs observed: {ips_str}. Time window: {window_events[0].get('timestamp')} to {window_events[-1].get('timestamp')}.",
                        suggested_steps="1. Review User-Agent strings and geographic origins for each IP address.\n2. Inquire whether user is using dual-homed VPN or mobile tethering.\n3. Terminate non-corporate concurrent active sessions.",
                        confidence_notes="Treat as an indicator requiring review, not definitive proof of account compromise.",
                        relevant_event_ids=matched_ids,
                        source_ip=distinct_ips[0],
                        username=user,
                        event_timestamp=start_ts
                    ))
                    i += len(window_events)
                else:
                    i += 1
        return results
