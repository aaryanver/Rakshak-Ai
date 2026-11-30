from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

# ----------------- Health -----------------
class HealthResponse(BaseModel):
    status: str
    version: str
    app_name: str
    database: str
    gemini_provider: str
    knowledge_base: str

# ----------------- Security Event -----------------
class SecurityEventBase(BaseModel):
    timestamp: Optional[datetime] = None
    source_ip: Optional[str] = None
    username: Optional[str] = None
    event_type: Optional[str] = None
    status: Optional[str] = None
    failed_logins: Optional[int] = 0
    destination_port: Optional[int] = None
    bytes_transferred: Optional[int] = 0
    country: Optional[str] = None
    user_agent: Optional[str] = None

class SecurityEventResponse(SecurityEventBase):
    id: str
    analysis_id: str
    event_seq: int

    model_config = {"from_attributes": True}

# ----------------- Alert & Analyst Notes -----------------
class AnalystNoteCreate(BaseModel):
    author: Optional[str] = "Security Analyst"
    note_text: str = Field(..., min_length=1, description="Content of analyst note")

class AnalystNoteResponse(BaseModel):
    id: str
    alert_id: str
    author: str
    note_text: str
    created_at: datetime

    model_config = {"from_attributes": True}

class AlertStatusUpdate(BaseModel):
    status: str = Field(..., description="New, Under Review, Confirmed Suspicious, False Positive")
    reviewer_notes: Optional[str] = None
    reviewed_by: Optional[str] = "Security Analyst"

class AlertResponse(BaseModel):
    id: str
    analysis_id: str
    rule_id: str
    rule_name: str
    severity: str
    status: str
    title: str
    description: str
    trigger_condition: str
    observed_value: Optional[str] = None
    threshold_value: Optional[str] = None
    evidence_summary: Optional[str] = None
    ai_explanation: Optional[str] = None
    ai_mode: Optional[str] = "fallback_rule_based"
    suggested_steps: Optional[str] = None
    confidence_notes: Optional[str] = None
    relevant_event_ids: Optional[str] = None
    source_ip: Optional[str] = None
    username: Optional[str] = None
    event_timestamp: Optional[datetime] = None
    created_at: datetime
    reviewed_at: Optional[datetime] = None
    reviewed_by: Optional[str] = None
    reviewer_notes: Optional[str] = None
    notes: List[AnalystNoteResponse] = []

    model_config = {"from_attributes": True}

class AlertListResponse(BaseModel):
    items: List[AlertResponse]
    total: int
    page: int
    page_size: int

# ----------------- Analysis -----------------
class AnalysisResponse(BaseModel):
    id: str
    filename: str
    row_count: int
    total_events: int
    alert_count: int
    status: str
    summary: Optional[str] = None
    ai_provider_mode: str
    created_at: datetime

    model_config = {"from_attributes": True}

class AnalysisDetailResponse(AnalysisResponse):
    alerts: List[AlertResponse] = []

# ----------------- Dashboard -----------------
class SeverityCounts(BaseModel):
    critical: int = 0
    high: int = 0
    medium: int = 0
    low: int = 0

class DashboardSummaryResponse(BaseModel):
    total_events: int
    total_alerts: int
    pending_reviews: int
    total_analyses: int
    severity_counts: SeverityCounts
    latest_analysis: Optional[AnalysisResponse] = None
    ai_mode: str

class TimelinePoint(BaseModel):
    timestamp: str
    events_count: int
    alerts_count: int

class CategoryCount(BaseModel):
    name: str
    count: int

class DashboardTrendsResponse(BaseModel):
    timeline: List[TimelinePoint]
    event_types: List[CategoryCount]
    severities: List[CategoryCount]
    top_sources: List[CategoryCount]

# ----------------- Knowledge Base & RAG -----------------
class SourceCitation(BaseModel):
    source_title: str
    section: str
    content_snippet: str
    relevance_score: float

class KnowledgeQueryRequest(BaseModel):
    query: str = Field(..., min_length=2, description="Defensive cybersecurity question")
    top_k: Optional[int] = 3

class KnowledgeQueryResponse(BaseModel):
    query: str
    answer: str
    citations: List[SourceCitation]
    mode: str  # "gemini_grounded_rag" or "fallback_extractive_rag"
    sufficient_evidence: bool

class KnowledgeDocumentSummary(BaseModel):
    title: str
    filename: str
    sections_count: int
    total_chunks: int
    topics: List[str]

# ----------------- Report -----------------
class ReportGenerateRequest(BaseModel):
    analysis_id: Optional[str] = None
    alert_id: Optional[str] = None
    title: Optional[str] = None

class ReportResponse(BaseModel):
    id: str
    analysis_id: Optional[str] = None
    alert_id: Optional[str] = None
    title: str
    executive_summary: str
    scope: Optional[str] = None
    statistics_json: Optional[str] = None
    findings_json: Optional[str] = None
    rules_triggered_json: Optional[str] = None
    ai_explanation: Optional[str] = None
    recommendations_json: Optional[str] = None
    limitations: Optional[str] = None
    human_review_status: str
    created_at: datetime

    model_config = {"from_attributes": True}

# ----------------- Evaluation -----------------
class EvaluationMetrics(BaseModel):
    dataset_name: str
    total_samples: int
    true_positives: int
    false_positives: int
    true_negatives: int
    false_negatives: int
    precision: float
    recall: float
    f1_score: float
    accuracy: float
    disclaimer: str

# ----------------- Settings -----------------
class SettingsResponse(BaseModel):
    app_name: str
    app_version: str
    environment: str
    gemini_configured: bool
    gemini_model: str
    database_url: str
    knowledge_base_chunks: int
    knowledge_documents: List[str]
    thresholds: Dict[str, Any]
    demo_mode: bool
