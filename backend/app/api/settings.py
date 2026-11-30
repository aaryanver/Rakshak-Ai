from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.models import Analysis, SecurityEvent, Alert, AnalystNote, Report
from app.schemas import SettingsResponse
from app.services.llm_service import LLMService
from app.services.rag_service import RAGService

router = APIRouter(prefix="/api/settings", tags=["Settings"])

@router.get("", response_model=SettingsResponse)
def get_system_settings():
    llm = LLMService()
    rag = RAGService.get_instance()
    docs = [d["title"] for d in rag.get_document_catalog()]

    is_sqlite = "sqlite" in settings.DATABASE_URL.lower()
    db_display = (
        "sqlite:///rakshak_ai.db (local SQLite)"
        if is_sqlite
        else "postgresql://*** (managed persistent PostgreSQL)"
    )

    return SettingsResponse(
        app_name=settings.APP_NAME,
        app_version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
        gemini_configured=llm.is_configured,
        gemini_model=llm.model,
        database_url=db_display,
        knowledge_base_chunks=len(rag.chunks),
        knowledge_documents=docs,
        thresholds={
            "failed_login_threshold": settings.FAILED_LOGIN_THRESHOLD,
            "auth_failure_count_threshold": settings.AUTH_FAILURE_COUNT_THRESHOLD,
            "auth_failure_window_minutes": settings.AUTH_FAILURE_WINDOW_MINUTES,
            "large_transfer_threshold_bytes": settings.LARGE_TRANSFER_THRESHOLD_BYTES,
            "multi_ip_window_minutes": settings.MULTI_IP_WINDOW_MINUTES,
            "unusual_ports": settings.UNUSUAL_PORTS,
            "privileged_users": settings.PRIVILEGED_USERS,
            "max_upload_size_mb": settings.MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)
        },
        demo_mode=True
    )

@router.post("/reset-demo")
def reset_demo_data(
    confirm: bool = Query(False, description="Must be true to confirm reset"),
    db: Session = Depends(get_db)
):
    if not confirm:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reset confirmation parameter 'confirm=true' is required to prevent accidental data deletion."
        )

    # Delete records cleanly
    db.query(AnalystNote).delete()
    db.query(Report).delete()
    db.query(Alert).delete()
    db.query(SecurityEvent).delete()
    db.query(Analysis).delete()
    db.commit()

    return {"status": "success", "message": "Demo database records successfully cleared."}
