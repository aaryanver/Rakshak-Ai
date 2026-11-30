from typing import Dict, Any, List
from app.services.detection_service import DetectionEngine

class EvaluationService:
    @staticmethod
    def evaluate_dataset(
        events_with_labels: List[Dict[str, Any]],
        detection_engine: DetectionEngine = None
    ) -> Dict[str, Any]:
        """
        Runs detection rules against labeled events and calculates metrics.
        Expected label field in each record: 'is_malicious' (bool/int: 1 or 0).
        """
        engine = detection_engine or DetectionEngine()
        alerts = engine.run_detection(events_with_labels)

        # Collect event IDs that triggered any alert
        flagged_event_ids = set()
        for a in alerts:
            flagged_event_ids.update(a.relevant_event_ids)

        tp = 0  # Labeled malicious and flagged
        fp = 0  # Labeled benign and flagged
        tn = 0  # Labeled benign and not flagged
        fn = 0  # Labeled malicious and not flagged

        labeled_count = 0
        for ev in events_with_labels:
            raw_label = ev.get("is_malicious")
            if raw_label is None:
                continue

            # normalize bool
            is_malicious = bool(raw_label is True or str(raw_label).lower() in ["true", "1", "yes", "suspicious", "malicious"])
            is_flagged = ev.get("id") in flagged_event_ids

            labeled_count += 1
            if is_malicious and is_flagged:
                tp += 1
            elif not is_malicious and is_flagged:
                fp += 1
            elif not is_malicious and not is_flagged:
                tn += 1
            elif is_malicious and not is_flagged:
                fn += 1

        # Calculate metrics with zero-division handling
        precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1_score = (2 * precision * recall) / (precision + recall) if (precision + recall) > 0 else 0.0
        total_eval = tp + fp + tn + fn
        accuracy = (tp + tn) / total_eval if total_eval > 0 else 0.0

        return {
            "dataset_name": "Synthetic Defensive Security Benchmark",
            "total_samples": labeled_count,
            "true_positives": tp,
            "false_positives": fp,
            "true_negatives": tn,
            "false_negatives": fn,
            "precision": round(precision, 4),
            "recall": round(recall, 4),
            "f1_score": round(f1_score, 4),
            "accuracy": round(accuracy, 4),
            "total_alerts_fired": len(alerts),
            "disclaimer": "These evaluation metrics reflect detection rule performance on the synthetic labeled validation dataset. They do not constitute an empirical certification of real-world enterprise cyber defense efficacy."
        }
