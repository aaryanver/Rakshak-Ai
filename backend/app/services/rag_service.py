import re
from pathlib import Path
from typing import List, Dict, Any, Optional
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from app.config import settings

class KnowledgeChunk:
    def __init__(self, document_title: str, filename: str, section: str, text: str, chunk_id: str):
        self.document_title = document_title
        self.filename = filename
        self.section = section
        self.text = text
        self.chunk_id = chunk_id

class RAGService:
    _instance = None

    def __init__(self, kb_dir: Optional[Path] = None):
        self.kb_dir = kb_dir or settings.KNOWLEDGE_BASE_PATH
        self.chunks: List[KnowledgeChunk] = []
        self.vectorizer: Optional[TfidfVectorizer] = None
        self.tfidf_matrix = None
        self.relevance_threshold: float = 0.06
        self.load_and_index_documents()

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = RAGService()
        return cls._instance

    def load_and_index_documents(self):
        """Loads markdown files from knowledge base directory, chunks them, and builds TF-IDF index."""
        self.chunks = []
        if not self.kb_dir.exists():
            return

        md_files = list(self.kb_dir.glob("*.md"))
        for file_path in md_files:
            try:
                content = file_path.read_text(encoding="utf-8")
                self._parse_markdown_into_chunks(file_path.name, content)
            except Exception as e:
                print(f"Error loading {file_path.name}: {e}")

        if self.chunks:
            corpus = [f"{c.document_title} {c.section} {c.text}" for c in self.chunks]
            self.vectorizer = TfidfVectorizer(
                stop_words="english",
                ngram_range=(1, 2),
                max_features=5000,
                sublinear_tf=True
            )
            self.tfidf_matrix = self.vectorizer.fit_transform(corpus)

    def _parse_markdown_into_chunks(self, filename: str, content: str):
        lines = content.splitlines()
        doc_title = filename.replace(".md", "").replace("_", " ").title()
        current_section = "Introduction"
        current_text_lines = []
        chunk_idx = 1

        for line in lines:
            line_str = line.strip()
            if line_str.startswith("# "):
                doc_title = line_str.lstrip("# ").strip()
            elif line_str.startswith("## ") or line_str.startswith("### "):
                if current_text_lines:
                    text_block = "\n".join(current_text_lines).strip()
                    if len(text_block) > 40:
                        chunk_id = f"{filename}#chunk-{chunk_idx}"
                        self.chunks.append(KnowledgeChunk(
                            document_title=doc_title,
                            filename=filename,
                            section=current_section,
                            text=text_block,
                            chunk_id=chunk_id
                        ))
                        chunk_idx += 1
                    current_text_lines = []
                current_section = line_str.lstrip("# ").strip()
            else:
                if line_str:
                    current_text_lines.append(line_str)

        # Flush final chunk
        if current_text_lines:
            text_block = "\n".join(current_text_lines).strip()
            if len(text_block) > 40:
                chunk_id = f"{filename}#chunk-{chunk_idx}"
                self.chunks.append(KnowledgeChunk(
                    document_title=doc_title,
                    filename=filename,
                    section=current_section,
                    text=text_block,
                    chunk_id=chunk_id
                ))

    def retrieve(self, query: str, top_k: int = 3) -> List[Dict[str, Any]]:
        """Retrieves the top_k most relevant knowledge chunks using TF-IDF cosine similarity."""
        if not self.chunks or self.vectorizer is None or self.tfidf_matrix is None:
            return []

        query_cleaned = re.sub(r"[^\w\s]", " ", query).strip()
        if not query_cleaned:
            return []

        query_vec = self.vectorizer.transform([query_cleaned])
        scores = cosine_similarity(query_vec, self.tfidf_matrix)[0]

        # Pair scores with chunks
        ranked_indices = scores.argsort()[::-1]
        results = []

        for idx in ranked_indices:
            score = float(scores[idx])
            if score < self.relevance_threshold:
                break
            chunk = self.chunks[idx]
            results.append({
                "source_title": chunk.document_title,
                "filename": chunk.filename,
                "section": chunk.section,
                "content_snippet": chunk.text,
                "relevance_score": round(score, 4),
                "chunk_id": chunk.chunk_id
            })
            if len(results) >= top_k:
                break

        return results

    def get_document_catalog(self) -> List[Dict[str, Any]]:
        """Returns catalog of indexed defensive documents."""
        grouped = {}
        for c in self.chunks:
            if c.filename not in grouped:
                grouped[c.filename] = {
                    "title": c.document_title,
                    "filename": c.filename,
                    "sections": set(),
                    "total_chunks": 0
                }
            grouped[c.filename]["sections"].add(c.section)
            grouped[c.filename]["total_chunks"] += 1

        catalog = []
        for filename, data in grouped.items():
            catalog.append({
                "title": data["title"],
                "filename": data["filename"],
                "sections_count": len(data["sections"]),
                "total_chunks": data["total_chunks"],
                "topics": list(data["sections"])[:5]
            })
        return catalog
