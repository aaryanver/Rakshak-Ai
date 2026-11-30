import pytest
from app.services.csv_service import validate_and_parse_csv

def test_valid_csv_parsing():
    csv_data = b"""timestamp,source_ip,username,event_type,status,failed_logins,destination_port,bytes_transferred,country,user_agent
2026-10-20T10:00:00Z,192.168.1.1,analyst,login,success,0,443,1500,US,Mozilla
2026-10-20T10:01:00Z,192.168.1.2,admin,login,failure,2,22,2048,IN,SSH
"""
    records, errors, summary = validate_and_parse_csv(csv_data, "test.csv")
    assert len(records) == 2
    assert len(errors) == 0
    assert summary["valid_records_count"] == 2
    assert records[0]["username"] == "analyst"
    assert records[1]["failed_logins"] == 2

def test_empty_csv_raises_error():
    with pytest.raises(ValueError) as exc:
        validate_and_parse_csv(b"", "empty.csv")
    assert "empty" in str(exc.value).lower()

def test_missing_required_column():
    csv_data = b"""source_ip,username,failed_logins
192.168.1.1,user1,0
"""
    with pytest.raises(ValueError) as exc:
        validate_and_parse_csv(csv_data, "bad.csv")
    assert "missing" in str(exc.value).lower()

def test_malformed_rows_graceful_handling():
    csv_data = b"""event_type,status,destination_port,failed_logins
login,success,999999,invalid_num
login,success,443,0
"""
    records, errors, summary = validate_and_parse_csv(csv_data, "malformed.csv")
    # Row 1 has invalid port > 65535, should record warning and fallback
    assert len(records) == 2
    assert records[0]["destination_port"] is None  # port invalid -> None
    assert records[0]["failed_logins"] == 0         # cleaned to 0
    assert records[1]["destination_port"] == 443

def test_upload_csv_and_txt_endpoints(client):
    csv_payload = (
        b"timestamp,source_ip,username,event_type,status,failed_logins,destination_port\n"
        b"2026-11-29T10:00:00Z,185.220.101.5,admin,web_login,failed,12,443\n"
    )
    resp_csv = client.post(
        "/api/analysis/upload",
        files={"file": ("demo.csv", csv_payload, "text/csv")},
        headers={"Origin": "http://127.0.0.1:5173"},
    )
    assert resp_csv.status_code == 200
    assert resp_csv.headers.get("access-control-allow-origin") == "http://127.0.0.1:5173"
    data_csv = resp_csv.json()
    assert data_csv["total_events"] == 1
    assert data_csv["alert_count"] >= 1

    txt_payload = (
        b"timestamp\tsource_ip\tusername\tevent_type\tstatus\tfailed_logins\tdestination_port\n"
        b"2026-11-29T10:05:00Z\t10.0.0.5\tuser1\toutbound_conn\tsuccess\t0\t4444\n"
    )
    resp_txt = client.post(
        "/api/analysis/upload",
        files={"file": ("logs.txt", txt_payload, "text/plain")},
        headers={"Origin": "http://localhost:5173"},
    )
    assert resp_txt.status_code == 200
    assert resp_txt.headers.get("access-control-allow-origin") == "http://localhost:5173"
    data_txt = resp_txt.json()
    assert data_txt["total_events"] == 1
    assert data_txt["alert_count"] >= 1

    resp_bad = client.post(
        "/api/analysis/upload",
        files={"file": ("report.pdf", b"%PDF-1.4", "application/pdf")},
    )
    assert resp_bad.status_code == 400
