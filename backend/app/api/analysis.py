from pathlib import Path
from typing import List
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Analysis, SecurityEvent, Alert
from app.schemas import AnalysisResponse, AnalysisDetailResponse, AlertResponse
from app.services.csv_service import validate_and_parse_csv
from app.services.detection_service import DetectionEngine
from app.services.rag_service import RAGService
from app.services.llm_service import LLMService
from app.config import settings

router = APIRouter(prefix="/api/analysis", tags=["Analysis"])

def _process_records_and_save(
    db: Session,
    filename: str,
    valid_records: list,
    row_errors: list,
    summary: dict
) -> Analysis:
    llm_service = LLMService()
    rag_service = RAGService.get_instance()
    engine = DetectionEngine()

    # Create Analysis record
    analysis = Analysis(
        filename=filename,
        row_count=summary.get("total_rows_read", len(valid_records)),
        total_events=len(valid_records),
        status="completed",
        ai_provider_mode=f"gemini_{llm_service.model}" if llm_service.is_configured else "fallback_rule_based"
    )
    db.add(analysis)
    db.flush()  # populate analysis.id

    # Persist security events
    db_events = []
    for r in valid_records:
        ev = SecurityEvent(
            id=r["id"],
            analysis_id=analysis.id,
            event_seq=r["event_seq"],
            timestamp=r["timestamp"],
            source_ip=r["source_ip"],
            username=r["username"],
            event_type=r["event_type"],
            status=r["status"],
            failed_logins=r["failed_logins"],
            destination_port=r["destination_port"],
            bytes_transferred=r["bytes_transferred"],
            country=r["country"],
            user_agent=r["user_agent"],
            raw_data=r["raw_data"]
        )
        db_events.append(ev)
    db.bulk_save_objects(db_events)

    # Run detection rules
    detection_results = engine.run_detection(valid_records)
    analysis.alert_count = len(detection_results)

    # For each alert, fetch contextual RAG passage and generate explanation
    for det in detection_results:
        # Retrieve knowledge guidance for rule topic
        rag_passages = rag_service.retrieve(f"{det.rule_name} {det.trigger_condition}", top_k=2)

        ai_res = llm_service.explain_alert(det.to_dict(), rag_passages)

        alert = Alert(
            analysis_id=analysis.id,
            rule_id=det.rule_id,
            rule_name=det.rule_name,
            severity=det.severity,
            status="New",
            title=det.title,
            description=det.description,
            trigger_condition=det.trigger_condition,
            observed_value=det.observed_value,
            threshold_value=det.threshold_value,
            evidence_summary=det.evidence_summary,
            ai_explanation=ai_res.get("explanation"),
            ai_mode=ai_res.get("ai_mode", analysis.ai_provider_mode),
            suggested_steps=ai_res.get("suggested_steps"),
            confidence_notes=ai_res.get("confidence_notes"),
            relevant_event_ids=json_safe_event_ids(det.relevant_event_ids),
            source_ip=det.source_ip,
            username=det.username,
            event_timestamp=det.event_timestamp
        )
        db.add(alert)

    analysis.summary = (
        f"Ingested {len(valid_records)} events from '{filename}'. "
        f"Identified {len(detection_results)} potential security alerts. "
        f"{len(row_errors)} row errors encountered."
    )

    db.commit()
    db.refresh(analysis)
    return analysis

def json_safe_event_ids(ids: list) -> str:
    import json
    return json.dumps(ids)

@router.post("/upload", response_model=AnalysisResponse)
async def upload_and_analyze_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    filename = file.filename or ""
    if not filename.lower().endswith((".csv", ".txt")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Please upload a .csv or .txt security log file."
        )

    content = await file.read()
    try:
        valid_records, row_errors, summary = validate_and_parse_csv(content, filename)
    except ValueError as ve:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to process log file: {str(e)}")

    if not valid_records:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid security event rows found in uploaded file."
        )

    analysis = _process_records_and_save(db, filename, valid_records, row_errors, summary)
    return analysis

@router.post("/sample", response_model=AnalysisResponse)
def analyze_sample_dataset(db: Session = Depends(get_db)):
    """Loads and analyzes the bundled synthetic sample cybersecurity dataset."""
    sample_path = settings.DATA_DIR / "sample_security_events.csv"
    if not sample_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sample security dataset not found on server."
        )

    content = sample_path.read_bytes()
    try:
        valid_records, row_errors, summary = validate_and_parse_csv(content, "sample_security_events.csv")
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

    analysis = _process_records_and_save(db, "sample_security_events.csv (Synthetic Demo Data)", valid_records, row_errors, summary)
    return analysis

@router.get("", response_model=List[AnalysisResponse])
def list_analyses(db: Session = Depends(get_db)):
    return db.query(Analysis).order_by(Analysis.created_at.desc()).all()

@router.get("/{analysis_id}", response_model=AnalysisDetailResponse)
def get_analysis_detail(analysis_id: str, db: Session = Depends(get_db)):
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")
    return analysis

@router.get("/{analysis_id}/alerts", response_model=List[AlertResponse])
def get_analysis_alerts(analysis_id: str, db: Session = Depends(get_db)):
    return db.query(Alert).filter(Alert.analysis_id == analysis_id).order_by(Alert.created_at.desc()).all()

@router.delete("/{analysis_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_analysis(analysis_id: str, db: Session = Depends(get_db)):
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")
    db.delete(analysis)
    db.commit()
    return None
