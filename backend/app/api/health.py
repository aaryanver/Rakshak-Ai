from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.database import get_db
from app.config import settings
from app.schemas import HealthResponse
from app.services.llm_service import LLMService
from app.services.rag_service import RAGService

router = APIRouter(tags=["Health"])

@router.get("/health", response_model=HealthResponse)
def get_health(db: Session = Depends(get_db)):
    # Check DB
    db_status = "connected"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "error"

    llm_service = LLMService()
    gemini_status = f"configured ({llm_service.model})" if llm_service.is_configured else "fallback_mode_active (no key configured)"

    rag_service = RAGService.get_instance()
    kb_status = f"ready ({len(rag_service.chunks)} chunks indexed across {len(rag_service.get_document_catalog())} documents)"

    return HealthResponse(
        status="healthy",
        version=settings.APP_VERSION,
        app_name=settings.APP_NAME,
        database=db_status,
        gemini_provider=gemini_status,
        knowledge_base=kb_status
    )
