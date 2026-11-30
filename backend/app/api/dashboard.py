from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.models import Analysis, SecurityEvent, Alert
from app.schemas import (
    DashboardSummaryResponse,
    DashboardTrendsResponse,
    SeverityCounts,
    AnalysisResponse,
    TimelinePoint,
    CategoryCount
)
from app.services.llm_service import LLMService

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(db: Session = Depends(get_db)):
    total_events = db.query(func.count(SecurityEvent.id)).scalar() or 0
    total_alerts = db.query(func.count(Alert.id)).scalar() or 0
    pending_reviews = db.query(func.count(Alert.id)).filter(Alert.status.in_(["New", "Under Review"])).scalar() or 0
    total_analyses = db.query(func.count(Analysis.id)).scalar() or 0

    critical_count = db.query(func.count(Alert.id)).filter(Alert.severity == "Critical").scalar() or 0
    high_count = db.query(func.count(Alert.id)).filter(Alert.severity == "High").scalar() or 0
    medium_count = db.query(func.count(Alert.id)).filter(Alert.severity == "Medium").scalar() or 0
    low_count = db.query(func.count(Alert.id)).filter(Alert.severity == "Low").scalar() or 0

    latest_analysis_obj = db.query(Analysis).order_by(Analysis.created_at.desc()).first()
    latest_analysis = AnalysisResponse.model_validate(latest_analysis_obj) if latest_analysis_obj else None

    llm = LLMService()
    ai_mode = f"Gemini ({llm.model})" if llm.is_configured else "Rule-Based Demo Fallback"

    return DashboardSummaryResponse(
        total_events=total_events,
        total_alerts=total_alerts,
        pending_reviews=pending_reviews,
        total_analyses=total_analyses,
        severity_counts=SeverityCounts(
            critical=critical_count,
            high=high_count,
            medium=medium_count,
            low=low_count
        ),
        latest_analysis=latest_analysis,
        ai_mode=ai_mode
    )

@router.get("/trends", response_model=DashboardTrendsResponse)
def get_dashboard_trends(db: Session = Depends(get_db)):
    # Severities
    sev_rows = db.query(Alert.severity, func.count(Alert.id)).group_by(Alert.severity).all()
    severities = [CategoryCount(name=s or "Unknown", count=c) for s, c in sev_rows]

    # Event types
    et_rows = db.query(SecurityEvent.event_type, func.count(SecurityEvent.id)).group_by(SecurityEvent.event_type).order_by(func.count(SecurityEvent.id).desc()).limit(7).all()
    event_types = [CategoryCount(name=e or "Other", count=c) for e, c in et_rows]

    # Top source IPs
    ip_rows = db.query(SecurityEvent.source_ip, func.count(SecurityEvent.id)).filter(SecurityEvent.source_ip != None).group_by(SecurityEvent.source_ip).order_by(func.count(SecurityEvent.id).desc()).limit(6).all()
    top_sources = [CategoryCount(name=ip, count=c) for ip, c in ip_rows]

    # Timeline (grouping events & alerts over recent time)
    # Order events by timestamp
    recent_events = db.query(SecurityEvent.timestamp).filter(SecurityEvent.timestamp != None).order_by(SecurityEvent.timestamp.asc()).all()
    recent_alerts = db.query(Alert.created_at).order_by(Alert.created_at.asc()).all()

    timeline_map = {}
    for ev in recent_events[-50:]:  # Last 50 events window
        if ev[0]:
            bucket = ev[0].strftime("%H:%M")
            if bucket not in timeline_map:
                timeline_map[bucket] = {"events": 0, "alerts": 0}
            timeline_map[bucket]["events"] += 1

    for al in recent_alerts[-30:]:
        if al[0]:
            bucket = al[0].strftime("%H:%M")
            if bucket not in timeline_map:
                timeline_map[bucket] = {"events": 0, "alerts": 0}
            timeline_map[bucket]["alerts"] += 1

    timeline = [
        TimelinePoint(timestamp=b, events_count=data["events"], alerts_count=data["alerts"])
        for b, data in list(timeline_map.items())[-12:]
    ]

    return DashboardTrendsResponse(
        timeline=timeline,
        event_types=event_types,
        severities=severities,
        top_sources=top_sources
    )
