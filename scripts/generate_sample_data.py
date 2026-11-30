import csv
import random
from datetime import datetime, timedelta, timezone
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "backend" / "app" / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

SAMPLE_FILE = DATA_DIR / "sample_security_events.csv"
LABELED_FILE = DATA_DIR / "evaluation_labeled_events.csv"

def generate_datasets():
    random.seed(42)
    base_time = datetime(2026, 10, 20, 8, 0, 0, tzinfo=timezone.utc)

    normal_users = ["analyst_rahul", "dev_user1", "marketing_sarah", "ops_priya", "hr_vikram", "finance_anita"]
    privileged_users = ["admin", "root", "secops_admin"]
    internal_ips = ["10.0.1.15", "10.0.1.28", "10.0.2.45", "10.0.3.12", "192.168.1.104", "192.168.1.110"]
    external_ips = ["198.51.100.14", "203.0.113.88", "195.154.122.9", "185.220.101.5", "104.244.76.13", "45.145.66.11"]
    countries = ["IN", "US", "DE", "SG", "GB"]
    user_agents = [
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122.0.0.0 Safari/537.36",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15",
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
        "curl/8.4.0",
        "Python-urllib/3.12"
    ]

    events = []
    current_time = base_time

    # 1. Baseline normal traffic (120 events)
    for i in range(120):
        current_time += timedelta(seconds=random.randint(20, 90))
        user = random.choice(normal_users)
        ip = random.choice(internal_ips) if random.random() > 0.3 else random.choice(external_ips)
        etype = random.choice(["web_login", "api_request", "file_read", "dns_lookup", "db_query"])
        status = "success" if random.random() > 0.05 else "failure"
        failed_count = 0 if status == "success" else 1
        port = random.choice([80, 443, 22, 53, 3306])
        bytes_tx = random.randint(500, 350000)

        events.append({
            "timestamp": current_time.isoformat(),
            "source_ip": ip,
            "username": user,
            "event_type": etype,
            "status": status,
            "failed_logins": failed_count,
            "destination_port": port,
            "bytes_transferred": bytes_tx,
            "country": random.choice(countries),
            "user_agent": random.choice(user_agents),
            "is_malicious": False,
            "scenario": "normal_baseline"
        })

    # 2. Scenario A: Repeated Failed Logins (Rule 1 trigger: failed_logins counter >= 10)
    current_time += timedelta(minutes=5)
    events.append({
        "timestamp": current_time.isoformat(),
        "source_ip": "185.220.101.5",
        "username": "analyst_rahul",
        "event_type": "ssh_login",
        "status": "failure",
        "failed_logins": 14,
        "destination_port": 22,
        "bytes_transferred": 2048,
        "country": "RU",
        "user_agent": "SSH-2.0-OpenSSH_8.9p1",
        "is_malicious": True,
        "scenario": "repeated_failed_logins"
    })

    # 3. Scenario B: Multiple Auth Failures Window (Rule 2 trigger: 6 distinct failure events within 4 mins)
    auth_burst_ip = "195.154.122.9"
    for step in range(6):
        current_time += timedelta(seconds=35)
        events.append({
            "timestamp": current_time.isoformat(),
            "source_ip": auth_burst_ip,
            "username": "dev_user1",
            "event_type": "login",
            "status": "failure",
            "failed_logins": 1,
            "destination_port": 443,
            "bytes_transferred": 1200,
            "country": "SG",
            "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0",
            "is_malicious": True,
            "scenario": "auth_burst_window"
        })

    # 4. Scenario C: Suspicious Privileged Account Activity (Rule 3 trigger)
    current_time += timedelta(minutes=10)
    events.append({
        "timestamp": current_time.isoformat(),
        "source_ip": "45.145.66.11",
        "username": "admin",
        "event_type": "sudo_fail",
        "status": "failure",
        "failed_logins": 3,
        "destination_port": 22,
        "bytes_transferred": 4096,
        "country": "IR",
        "user_agent": "Paramiko-SSH",
        "is_malicious": True,
        "scenario": "privileged_anomaly"
    })

    # Privileged root anomalous login from unknown proxy
    current_time += timedelta(minutes=2)
    events.append({
        "timestamp": current_time.isoformat(),
        "source_ip": "104.244.76.13",
        "username": "root",
        "event_type": "privilege_escalation",
        "status": "failure",
        "failed_logins": 5,
        "destination_port": 22,
        "bytes_transferred": 8192,
        "country": "anonymous_proxy",
        "user_agent": "Linux console",
        "is_malicious": True,
        "scenario": "root_anomalous_proxy"
    })

    # 5. Scenario D: Unusual Destination Ports (Rule 4 trigger: ports 4444, 1337)
    current_time += timedelta(minutes=15)
    events.append({
        "timestamp": current_time.isoformat(),
        "source_ip": "10.0.2.45",
        "username": "dev_user1",
        "event_type": "c2_socket_connect",
        "status": "success",
        "failed_logins": 0,
        "destination_port": 4444,
        "bytes_transferred": 25600,
        "country": "US",
        "user_agent": "curl/8.4.0",
        "is_malicious": True,
        "scenario": "metasploit_port_4444"
    })

    current_time += timedelta(minutes=3)
    events.append({
        "timestamp": current_time.isoformat(),
        "source_ip": "10.0.1.15",
        "username": "ops_priya",
        "event_type": "backdoor_traffic",
        "status": "success",
        "failed_logins": 0,
        "destination_port": 1337,
        "bytes_transferred": 14200,
        "country": "DE",
        "user_agent": "Python-urllib/3.12",
        "is_malicious": True,
        "scenario": "backdoor_port_1337"
    })

    # 6. Scenario E: Unusually Large Data Transfer (Rule 5 trigger: > 50 MB)
    current_time += timedelta(minutes=20)
    events.append({
        "timestamp": current_time.isoformat(),
        "source_ip": "10.0.3.12",
        "username": "marketing_sarah",
        "event_type": "data_export",
        "status": "success",
        "failed_logins": 0,
        "destination_port": 443,
        "bytes_transferred": 84200000,  # ~80.3 MB
        "country": "US",
        "user_agent": "AWS-SDK/1.2",
        "is_malicious": True,
        "scenario": "large_transfer_anomaly"
    })

    # 7. Scenario F: Multiple Source IPs for single account in narrow window (Rule 6 trigger)
    current_time += timedelta(minutes=10)
    events.append({
        "timestamp": current_time.isoformat(),
        "source_ip": "203.0.113.45",
        "username": "finance_anita",
        "event_type": "web_login",
        "status": "success",
        "failed_logins": 0,
        "destination_port": 443,
        "bytes_transferred": 4200,
        "country": "IN",
        "user_agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        "is_malicious": True,
        "scenario": "multi_ip_concurrent_1"
    })

    current_time += timedelta(minutes=4)
    events.append({
        "timestamp": current_time.isoformat(),
        "source_ip": "198.51.100.22",
        "username": "finance_anita",
        "event_type": "web_login",
        "status": "success",
        "failed_logins": 0,
        "destination_port": 443,
        "bytes_transferred": 3800,
        "country": "GB",
        "user_agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
        "is_malicious": True,
        "scenario": "multi_ip_concurrent_2"
    })

    # 8. Add more normal background events to reach ~160 total events
    for i in range(25):
        current_time += timedelta(seconds=random.randint(40, 150))
        user = random.choice(normal_users)
        ip = random.choice(internal_ips)
        events.append({
            "timestamp": current_time.isoformat(),
            "source_ip": ip,
            "username": user,
            "event_type": "normal_browse",
            "status": "success",
            "failed_logins": 0,
            "destination_port": random.choice([80, 443]),
            "bytes_transferred": random.randint(1000, 80000),
            "country": "IN",
            "user_agent": random.choice(user_agents),
            "is_malicious": False,
            "scenario": "normal_post_baseline"
        })

    # Sort all events chronologically
    events.sort(key=lambda x: x["timestamp"])

    # Write sample_security_events.csv (Standard ingestion columns)
    standard_fields = [
        "timestamp", "source_ip", "username", "event_type", "status",
        "failed_logins", "destination_port", "bytes_transferred", "country", "user_agent"
    ]
    with open(SAMPLE_FILE, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=standard_fields)
        writer.writeheader()
        for ev in events:
            row = {k: ev[k] for k in standard_fields}
            writer.writerow(row)

    # Write evaluation_labeled_events.csv (Contains ground truth label 'is_malicious')
    labeled_fields = standard_fields + ["is_malicious", "scenario"]
    with open(LABELED_FILE, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=labeled_fields)
        writer.writeheader()
        for ev in events:
            writer.writerow(ev)

    print(f"Successfully generated {len(events)} synthetic events.")
    print(f"Sample data saved to: {SAMPLE_FILE}")
    print(f"Labeled evaluation data saved to: {LABELED_FILE}")

if __name__ == "__main__":
    generate_datasets()
