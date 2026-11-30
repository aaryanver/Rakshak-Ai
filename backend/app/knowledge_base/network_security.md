# Network Security and Traffic Analysis Fundamentals

## Network Architecture and Perimeter Defense
Network security governs the confidentiality, integrity, and availability of data traversing communication links. Core architectural patterns include:
- Zero Trust Architecture (ZTA): Never trust, always verify every connection, regardless of location inside or outside corporate perimeters.
- Network Micro-segmentation: Isolating critical workload clusters, databases, and operational technology (OT) to limit lateral movement by adversaries.
- Egress Filtering: Restricting outbound connections to authorized ports and verified domain destinations, minimizing command-and-control (C2) callback viability.

## Investigating Unusual Destination Ports
Network protocols establish standard registered port assignments (e.g., HTTP 80, HTTPS 443, DNS 53, SSH 22). Connections directed to non-standard ports (such as 4444, 1337, 31337, 6667, 8888, 5555) warrant immediate triage:
1. Port 4444: Often utilized by default Metasploit payload listeners and reverse shells.
2. Port 1337 / 31337: Historically associated with Trojan backdoors and custom hacker C2 communications.
3. Port 6667: Internet Relay Chat (IRC) commonly hijacked for legacy botnet control architectures.
4. Non-standard HTTP ports (8080, 8888, 5555): Frequently utilized for unauthorized proxy services, developer backdoors, or ad-hoc web shells.
When investigating unusual port connections:
- Inspect the destination IP using reputation threat feeds and WHOIS ownership records.
- Verify the process identifier (PID) and executable binary on the originating host initiating the connection.
- Determine whether encrypted payload framing matches expected protocols (protocol anomalies).

## Data Exfiltration and Unusually Large Transfers
Data exfiltration occurs when an unauthorized actor copies, transfers, or retrieves data from an enterprise network.
Detection indicators:
- Single sessions with exceptionally large byte counts (e.g., exceeding 50 MB, 500 MB, or 1 GB depending on baseline).
- Sustained outbound throughput spikes outside business hours.
- Outbound transfers to cloud storage providers (AWS S3, Google Cloud, MEGA, Dropbox) or paste sites.
- High-entropy compressed or encrypted archive files (e.g., multi-part RAR or 7z files).
Investigative considerations:
- Never assume an alert proves malicious exfiltration solely based on byte volume.
- Correlate with database export activities, system backup routines, software distribution updates, or developer video conferencing streams.
- Identify the internal data source and assess confidentiality classification.

## Network Traffic Telemetry and Flow Logs
Network security analysts rely on NetFlow, IPFIX, and firewall state logs. Vital fields include:
- Source and Destination IP addresses and CIDR blocks.
- Source and Destination TCP/UDP ports.
- Protocol numbers and connection flags (SYN, ACK, RST, FIN).
- Total bytes and packet volume transferred per direction.
- Duration and session termination codes.
Consistent time synchronization via Network Time Protocol (NTP) across routers, switches, and log collectors is mandatory for reliable forensic reconstruction.
