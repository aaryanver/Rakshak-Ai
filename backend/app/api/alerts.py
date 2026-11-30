from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.database import get_db
from app.models import Alert, AnalystNote
from app.schemas import (
    AlertResponse,
    AlertListResponse,
    AlertStatusUpdate,
    AnalystNoteCreate,
    AnalystNoteResponse
)
from app.services.rag_service import RAGService
from app.services.llm_service import LLMService

router = APIRouter(prefix="/api/alerts", tags=["Alerts"])

@router.get("", response_model=AlertListResponse)
def get_alerts(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    severity: Optional[str] = None,
    rule_id: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None
):
    query = db.query(Alert)

    if severity and severity.lower() != "all":
        query = query.filter(Alert.severity.ilike(severity))
    if rule_id and rule_id.lower() != "all":
        query = query.filter(Alert.rule_id == rule_id)
    if status and status.lower() != "all":
        query = query.filter(Alert.status.ilike(status))
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Alert.title.ilike(search_filter),
                Alert.description.ilike(search_filter),
                Alert.source_ip.ilike(search_filter),
                Alert.username.ilike(search_filter),
                Alert.rule_id.ilike(search_filter)
            )
        )

    total = query.count()
    items = query.order_by(Alert.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return AlertListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size
    )

@router.get("/{alert_id}", response_model=AlertResponse)
def get_alert_detail(alert_id: str, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")
    return alert

@router.patch("/{alert_id}/status", response_model=AlertResponse)
def update_alert_status(alert_id: str, body: AlertStatusUpdate, db: Session = Depends(get_db)):
    valid_statuses = ["New", "Under Review", "Confirmed Suspicious", "False Positive"]
    matched_status = next((s for s in valid_statuses if s.lower() == body.status.lower()), None)
    if not matched_status:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid status '{body.status}'. Valid choices: {valid_statuses}"
        )

    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    alert.status = matched_status
    alert.reviewed_at = datetime.now(timezone.utc)
    alert.reviewed_by = body.reviewed_by or "Security Analyst"
    if body.reviewer_notes:
        alert.reviewer_notes = body.reviewer_notes
        # Also record as an analyst note
        note = AnalystNote(
            alert_id=alert.id,
            author=alert.reviewed_by,
            note_text=f"Status changed to '{matched_status}': {body.reviewer_notes}"
        )
        db.add(note)

    db.commit()
    db.refresh(alert)
    return alert

@router.post("/{alert_id}/notes", response_model=AnalystNoteResponse)
def add_analyst_note(alert_id: str, body: AnalystNoteCreate, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    note = AnalystNote(
        alert_id=alert.id,
        author=body.author or "Security Analyst",
        note_text=body.note_text.strip()
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note

@router.post("/{alert_id}/explain", response_model=AlertResponse)
def regenerate_alert_explanation(alert_id: str, db: Session = Depends(get_db)):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert not found")

    rag = RAGService.get_instance()
    passages = rag.retrieve(f"{alert.rule_name} {alert.trigger_condition}", top_k=2)

    llm = LLMService()
    alert_info = {
        "rule_id": alert.rule_id,
        "rule_name": alert.rule_name,
        "severity": alert.severity,
        "title": alert.title,
        "description": alert.description,
        "trigger_condition": alert.trigger_condition,
        "observed_value": alert.observed_value,
        "threshold_value": alert.threshold_value,
        "evidence_summary": alert.evidence_summary
    }
    explanation_res = llm.explain_alert(alert_info, passages)

    alert.ai_explanation = explanation_res.get("explanation")
    alert.suggested_steps = explanation_res.get("suggested_steps")
    alert.confidence_notes = explanation_res.get("confidence_notes")
    alert.ai_mode = explanation_res.get("ai_mode", "fallback_rule_based")

    db.commit()
    db.refresh(alert)
    return alert
