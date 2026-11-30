from datetime import datetime, timezone, timedelta
from app.services.detection_service import DetectionEngine

def test_rule_1_repeated_failed_logins():
    engine = DetectionEngine(failed_login_threshold=10)

    # Positive event (failed_logins = 12)
    events = [{
        "id": "e1",
        "event_seq": 1,
        "timestamp": datetime.now(timezone.utc),
        "source_ip": "192.168.1.50",
        "username": "target_user",
        "event_type": "ssh_login",
        "status": "failure",
        "failed_logins": 12,
        "destination_port": 22,
        "bytes_transferred": 1000
    }]
    alerts = engine.run_detection(events)
    assert any(a.rule_id == "RULE-001" for a in alerts)
    r1 = next(a for a in alerts if a.rule_id == "RULE-001")
    assert r1.severity == "High"
    assert "12" in r1.observed_value

    # Negative event (failed_logins = 3 < 10)
    benign_events = [{
        "id": "e2",
        "event_seq": 2,
        "timestamp": datetime.now(timezone.utc),
        "source_ip": "192.168.1.50",
        "username": "target_user",
        "event_type": "ssh_login",
        "status": "failure",
        "failed_logins": 3,
        "destination_port": 22,
        "bytes_transferred": 1000
    }]
    benign_alerts = engine.run_detection(benign_events)
    assert not any(a.rule_id == "RULE-001" for a in benign_alerts)

def test_rule_2_auth_failures_window():
    engine = DetectionEngine(auth_failure_count_threshold=5, auth_failure_window_minutes=15)
    now = datetime(2026, 10, 20, 10, 0, 0, tzinfo=timezone.utc)

    # 5 failures within 4 minutes -> should trigger
    burst_events = []
    for i in range(5):
        burst_events.append({
            "id": f"burst-{i}",
            "event_seq": i + 1,
            "timestamp": now + timedelta(minutes=i),
            "source_ip": "10.0.0.99",
            "username": "user_a",
            "event_type": "login",
            "status": "failure",
            "failed_logins": 1,
            "destination_port": 443,
            "bytes_transferred": 500
        })

    alerts = engine.run_detection(burst_events)
    assert any(a.rule_id == "RULE-002" for a in alerts)

    # Normal successes -> should NOT trigger
    success_events = []
    for i in range(5):
        success_events.append({
            "id": f"succ-{i}",
            "event_seq": i + 1,
            "timestamp": now + timedelta(minutes=i),
            "source_ip": "10.0.0.99",
            "username": "user_a",
            "event_type": "login",
            "status": "success",
            "failed_logins": 0,
            "destination_port": 443,
            "bytes_transferred": 500
        })
    no_alerts = engine.run_detection(success_events)
    assert not any(a.rule_id == "RULE-002" for a in no_alerts)

def test_rule_3_privileged_activity():
    engine = DetectionEngine(privileged_users=["root", "admin", "secops_admin"])

    # Suspicious: failed login on root
    events = [{
        "id": "priv-1",
        "event_seq": 1,
        "timestamp": datetime.now(timezone.utc),
        "source_ip": "185.10.10.10",
        "username": "root",
        "event_type": "ssh_login",
        "status": "failure",
        "failed_logins": 2,
        "destination_port": 22,
        "bytes_transferred": 1000,
        "country": "US"
    }]
    alerts = engine.run_detection(events)
    assert any(a.rule_id == "RULE-003" for a in alerts)

    # Benign: regular user failure does NOT trigger RULE-003
    regular_events = [{
        "id": "priv-2",
        "event_seq": 2,
        "timestamp": datetime.now(timezone.utc),
        "source_ip": "185.10.10.10",
        "username": "ordinary_employee",
        "event_type": "ssh_login",
        "status": "failure",
        "failed_logins": 1,
        "destination_port": 22,
        "bytes_transferred": 1000,
        "country": "US"
    }]
    assert not any(a.rule_id == "RULE-003" for a in engine.run_detection(regular_events))

def test_rule_4_unusual_ports():
    engine = DetectionEngine(unusual_ports=[4444, 1337, 31337])

    # Connecting to port 4444
    events = [{
        "id": "port-1",
        "event_seq": 1,
        "timestamp": datetime.now(timezone.utc),
        "source_ip": "10.0.1.5",
        "username": "developer",
        "event_type": "socket_connect",
        "status": "success",
        "failed_logins": 0,
        "destination_port": 4444,
        "bytes_transferred": 2048
    }]
    alerts = engine.run_detection(events)
    assert any(a.rule_id == "RULE-004" for a in alerts)
    assert "4444" in alerts[0].title

    # Connecting to normal port 443
    normal_events = [{
        "id": "port-2",
        "event_seq": 2,
        "timestamp": datetime.now(timezone.utc),
        "source_ip": "10.0.1.5",
        "username": "developer",
        "event_type": "web_browse",
        "status": "success",
        "failed_logins": 0,
        "destination_port": 443,
        "bytes_transferred": 2048
    }]
    assert not any(a.rule_id == "RULE-004" for a in engine.run_detection(normal_events))

def test_rule_5_large_transfer():
    engine = DetectionEngine(large_transfer_threshold_bytes=50_000_000)

    # 60 MB transfer
    events = [{
        "id": "tx-1",
        "event_seq": 1,
        "timestamp": datetime.now(timezone.utc),
        "source_ip": "10.0.1.10",
        "username": "user1",
        "event_type": "file_upload",
        "status": "success",
        "failed_logins": 0,
        "destination_port": 443,
        "bytes_transferred": 62_914_560  # 60 MB
    }]
    alerts = engine.run_detection(events)
    assert any(a.rule_id == "RULE-005" for a in alerts)

    # 2 MB transfer
    small_events = [{
        "id": "tx-2",
        "event_seq": 2,
        "timestamp": datetime.now(timezone.utc),
        "source_ip": "10.0.1.10",
        "username": "user1",
        "event_type": "file_upload",
        "status": "success",
        "failed_logins": 0,
        "destination_port": 443,
        "bytes_transferred": 2_097_152  # 2 MB
    }]
    assert not any(a.rule_id == "RULE-005" for a in engine.run_detection(small_events))

def test_rule_6_multi_ip_account():
    engine = DetectionEngine(multi_ip_window_minutes=30)
    now = datetime(2026, 10, 20, 12, 0, 0, tzinfo=timezone.utc)

    events = [
        {
            "id": "mip-1",
            "event_seq": 1,
            "timestamp": now,
            "source_ip": "1.1.1.1",
            "username": "shared_user",
            "event_type": "login",
            "status": "success",
            "failed_logins": 0,
            "destination_port": 443,
            "bytes_transferred": 1000
        },
        {
            "id": "mip-2",
            "event_seq": 2,
            "timestamp": now + timedelta(minutes=5),
            "source_ip": "2.2.2.2",
            "username": "shared_user",
            "event_type": "login",
            "status": "success",
            "failed_logins": 0,
            "destination_port": 443,
            "bytes_transferred": 1000
        }
    ]
    alerts = engine.run_detection(events)
    assert any(a.rule_id == "RULE-006" for a in alerts)
