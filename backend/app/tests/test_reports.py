from app.models import Analysis, Alert

def test_report_generation_and_download(client, db_session):
    analysis = Analysis(filename="incident_logs.csv", row_count=20, total_events=20, alert_count=1)
    db_session.add(analysis)
    db_session.commit()

    alert = Alert(
        analysis_id=analysis.id,
        rule_id="RULE-004",
        rule_name="Unusual Destination Port",
        severity="Medium",
        title="Outbound Port 4444 Connection",
        description="Traffic to port 4444.",
        trigger_condition="port in [4444]",
        observed_value="Port 4444",
        threshold_value="Prohibited",
        evidence_summary="IP=10.0.1.5, Port=4444"
    )
    db_session.add(alert)
    db_session.commit()
    analysis_id = analysis.id

    # Generate Report
    gen_resp = client.post("/api/reports/generate", json={"analysis_id": analysis_id, "title": "Security Incident Report Q4"})
    assert gen_resp.status_code == 200
    report_data = gen_resp.json()
    assert report_data["title"] == "Security Incident Report Q4"
    report_id = report_data["id"]

    # Download Markdown
    dl_resp = client.get(f"/api/reports/{report_id}/download")
    assert dl_resp.status_code == 200
    assert "text/markdown" in dl_resp.headers.get("content-type", "")
    assert "Security Incident Report Q4" in dl_resp.text
    assert "RULE-004" in dl_resp.text
