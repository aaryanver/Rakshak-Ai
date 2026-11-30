from app.services.rag_service import RAGService

def test_rag_service_loading():
    rag = RAGService.get_instance()
    assert len(rag.chunks) > 0
    catalog = rag.get_document_catalog()
    assert len(catalog) >= 5
    filenames = [c["filename"] for c in catalog]
    assert "incident_response.md" in filenames
    assert "authentication_security.md" in filenames

def test_rag_retrieval_relevance():
    rag = RAGService.get_instance()
    results = rag.retrieve("repeated failed logins brute force credential spraying", top_k=2)
    assert len(results) > 0
    assert any("authentication" in r["filename"].lower() or "incident" in r["filename"].lower() or "mitre" in r["filename"].lower() for r in results)
    assert results[0]["relevance_score"] > 0.06

def test_rag_unrelated_query_threshold():
    rag = RAGService.get_instance()
    # Query completely unrelated to cybersecurity knowledge base
    results = rag.retrieve("baking chocolate strawberry cake recipe ingredients", top_k=2)
    assert len(results) == 0
