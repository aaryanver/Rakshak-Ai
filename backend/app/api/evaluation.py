import pandas as pd
from fastapi import APIRouter, HTTPException, status
from app.config import settings
from app.schemas import EvaluationMetrics
from app.services.evaluation_service import EvaluationService
from app.services.csv_service import validate_and_parse_csv

router = APIRouter(prefix="/api/evaluation", tags=["Evaluation"])

def _load_and_run_eval() -> dict:
    labeled_file = settings.DATA_DIR / "evaluation_labeled_events.csv"
    if not labeled_file.exists():
        # Fallback to sample data if labeled file not generated yet
        labeled_file = settings.DATA_DIR / "sample_security_events.csv"
        if not labeled_file.exists():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Evaluation benchmark dataset not found on server."
            )

    content = labeled_file.read_bytes()
    valid_records, _, _ = validate_and_parse_csv(content, labeled_file.name)

    # In labeled dataset, we also check if 'is_malicious' is present in raw df
    df = pd.read_csv(labeled_file)
    df.columns = [str(c).strip().lower() for c in df.columns]

    for i, r in enumerate(valid_records):
        if i < len(df) and "is_malicious" in df.columns:
            r["is_malicious"] = df.iloc[i]["is_malicious"]
        else:
            # Synthetic label inferred for evaluation if not explicitly present
            user = str(r.get("username", "")).lower()
            port = r.get("destination_port")
            failed = r.get("failed_logins", 0)
            bytes_sent = r.get("bytes_transferred", 0)
            is_susp = (failed >= 10) or (port in [4444, 1337, 31337]) or (bytes_sent >= 50_000_000) or (user in ["root", "admin"] and r.get("status", "").lower() == "failure")
            r["is_malicious"] = is_susp

    metrics = EvaluationService.evaluate_dataset(valid_records)
    return metrics

@router.get("/summary", response_model=EvaluationMetrics)
def get_evaluation_summary():
    return _load_and_run_eval()

@router.post("/run", response_model=EvaluationMetrics)
def run_evaluation():
    return _load_and_run_eval()
