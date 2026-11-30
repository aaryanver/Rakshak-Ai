from app.models import Analysis, Alert

def test_alert_lifecycle(client, db_session):
    # Insert test analysis and alert
    analysis = Analysis(filename="test_run.csv", row_count=10, total_events=10, alert_count=1)
    db_session.add(analysis)
    db_session.commit()

    alert = Alert(
        analysis_id=analysis.id,
        rule_id="RULE-001",
        rule_name="Repeated Failed Logins",
        severity="High",
        status="New",
        title="Excessive Failed Logins for test_user",
        description="Observed 12 failures.",
        trigger_condition="failed_logins >= 10",
        observed_value="12 failures",
        threshold_value="10",
        evidence_summary="IP=10.0.0.1, User=test_user"
    )
    db_session.add(alert)
    db_session.commit()
    db_session.refresh(alert)
    alert_id = alert.id

    # 1. Fetch alert via API
    resp = client.get(f"/api/alerts/{alert_id}")
    assert resp.status_code == 200
    assert resp.json()["title"] == "Excessive Failed Logins for test_user"
    assert resp.json()["status"] == "New"

    # 2. Update status to "Under Review"
    patch_resp = client.patch(
        f"/api/alerts/{alert_id}/status",
        json={"status": "Under Review", "reviewer_notes": "Assigned to Tier 2 SOC Analyst"}
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "Under Review"
    assert patch_resp.json()["reviewer_notes"] == "Assigned to Tier 2 SOC Analyst"

    # 3. Add analyst note
    note_resp = client.post(
        f"/api/alerts/{alert_id}/notes",
        json={"author": "SecOps Analyst", "note_text": "IP confirmed external VPS provider."}
    )
    assert note_resp.status_code == 200
    assert note_resp.json()["note_text"] == "IP confirmed external VPS provider."

    # 4. Filter alerts list
    list_resp = client.get("/api/alerts?severity=High&status=Under%20Review")
    assert list_resp.status_code == 200
    data = list_resp.json()
    assert data["total"] >= 1
    assert any(item["id"] == alert_id for item in data["items"])
