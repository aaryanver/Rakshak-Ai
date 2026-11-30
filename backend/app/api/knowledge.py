from typing import List
from fastapi import APIRouter
from app.schemas import (
    KnowledgeQueryRequest,
    KnowledgeQueryResponse,
    KnowledgeDocumentSummary,
    SourceCitation
)
from app.services.rag_service import RAGService
from app.services.llm_service import LLMService

router = APIRouter(prefix="/api/knowledge", tags=["Knowledge Assistant"])

@router.post("/query", response_model=KnowledgeQueryResponse)
def query_knowledge_base(body: KnowledgeQueryRequest):
    rag = RAGService.get_instance()
    passages = rag.retrieve(body.query, top_k=body.top_k or 3)

    llm = LLMService()
    result = llm.answer_knowledge_query(body.query, passages)

    citations = [
        SourceCitation(
            source_title=p["source_title"],
            section=p["section"],
            content_snippet=p["content_snippet"],
            relevance_score=p["relevance_score"]
        )
        for p in passages
    ]

    return KnowledgeQueryResponse(
        query=body.query,
        answer=result["answer"],
        citations=citations,
        mode=result["mode"],
        sufficient_evidence=result["sufficient_evidence"]
    )

@router.get("/sources", response_model=List[KnowledgeDocumentSummary])
def get_knowledge_sources():
    rag = RAGService.get_instance()
    catalog = rag.get_document_catalog()
    return [
        KnowledgeDocumentSummary(
            title=c["title"],
            filename=c["filename"],
            sections_count=c["sections_count"],
            total_chunks=c["total_chunks"],
            topics=c["topics"]
        )
        for c in catalog
    ]

@router.get("/health")
def get_rag_health():
    rag = RAGService.get_instance()
    return {
        "status": "ready",
        "total_chunks_indexed": len(rag.chunks),
        "total_documents": len(rag.get_document_catalog()),
        "vectorizer": "TF-IDF + Cosine Similarity (Sublinear TF, N-grams 1-2)",
        "relevance_threshold": rag.relevance_threshold
    }
