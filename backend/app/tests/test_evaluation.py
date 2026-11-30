from app.services.evaluation_service import EvaluationService
from app.services.detection_service import DetectionEngine

def test_evaluation_metrics_calculation():
    # Construct synthetic evaluation dataset with known ground truth
    events = [
        # True Positive (Labeled malicious and will trigger RULE-001)
        {
            "id": "e_tp",
            "event_seq": 1,
            "timestamp": None,
            "source_ip": "1.1.1.1",
            "username": "user1",
            "event_type": "login",
            "status": "failure",
            "failed_logins": 15,
            "is_malicious": True
        },
        # True Negative (Labeled benign and does NOT trigger)
        {
            "id": "e_tn",
            "event_seq": 2,
            "timestamp": None,
            "source_ip": "10.0.0.1",
            "username": "user2",
            "event_type": "web_browse",
            "status": "success",
            "failed_logins": 0,
            "destination_port": 443,
            "bytes_transferred": 500,
            "is_malicious": False
        },
        # False Positive (Labeled benign, but triggers unusual port rule)
        {
            "id": "e_fp",
            "event_seq": 3,
            "timestamp": None,
            "source_ip": "10.0.0.2",
            "username": "user3",
            "event_type": "api",
            "status": "success",
            "failed_logins": 0,
            "destination_port": 4444,
            "bytes_transferred": 500,
            "is_malicious": False
        },
        # False Negative (Labeled malicious, but no rule triggered)
        {
            "id": "e_fn",
            "event_seq": 4,
            "timestamp": None,
            "source_ip": "10.0.0.3",
            "username": "user4",
            "event_type": "normal_event",
            "status": "success",
            "failed_logins": 0,
            "destination_port": 80,
            "bytes_transferred": 100,
            "is_malicious": True
        }
    ]

    metrics = EvaluationService.evaluate_dataset(events, DetectionEngine())
    assert metrics["total_samples"] == 4
    assert metrics["true_positives"] == 1
    assert metrics["true_negatives"] == 1
    assert metrics["false_positives"] == 1
    assert metrics["false_negatives"] == 1
    assert metrics["precision"] == 0.5
    assert metrics["recall"] == 0.5
    assert metrics["f1_score"] == 0.5
    assert metrics["accuracy"] == 0.5
    assert "disclaimer" in metrics

def test_evaluation_zero_division():
    # Empty or all negative with zero alerts
    events = [
        {
            "id": "e_tn",
            "event_seq": 1,
            "timestamp": None,
            "source_ip": "10.0.0.1",
            "username": "user2",
            "event_type": "web_browse",
            "status": "success",
            "failed_logins": 0,
            "destination_port": 443,
            "bytes_transferred": 500,
            "is_malicious": False
        }
    ]
    metrics = EvaluationService.evaluate_dataset(events, DetectionEngine())
    assert metrics["precision"] == 0.0
    assert metrics["recall"] == 0.0
    assert metrics["f1_score"] == 0.0
    assert metrics["accuracy"] == 1.0
