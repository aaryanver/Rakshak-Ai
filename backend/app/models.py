import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text, Float
from sqlalchemy.orm import relationship
from app.database import Base

def generate_uuid():
    return str(uuid.uuid4())

def utc_now():
    return datetime.now(timezone.utc)

class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    filename = Column(String(255), nullable=False)
    row_count = Column(Integer, default=0)
    total_events = Column(Integer, default=0)
    alert_count = Column(Integer, default=0)
    status = Column(String(50), default="completed")
    summary = Column(Text, nullable=True)
    ai_provider_mode = Column(String(100), default="fallback_rule_based")
    created_at = Column(DateTime, default=utc_now)

    events = relationship("SecurityEvent", back_populates="analysis", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="analysis", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="analysis", cascade="all, delete-orphan")

class SecurityEvent(Base):
    __tablename__ = "security_events"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    analysis_id = Column(String(36), ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False, index=True)
    event_seq = Column(Integer, default=0)
    timestamp = Column(DateTime, nullable=True, index=True)
    source_ip = Column(String(50), nullable=True, index=True)
    username = Column(String(100), nullable=True, index=True)
    event_type = Column(String(100), nullable=True, index=True)
    status = Column(String(50), nullable=True)
    failed_logins = Column(Integer, default=0)
    destination_port = Column(Integer, nullable=True)
    bytes_transferred = Column(Integer, default=0)
    country = Column(String(100), nullable=True)
    user_agent = Column(String(255), nullable=True)
    raw_data = Column(Text, nullable=True)

    analysis = relationship("Analysis", back_populates="events")

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    analysis_id = Column(String(36), ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False, index=True)
    rule_id = Column(String(50), nullable=False, index=True)
    rule_name = Column(String(255), nullable=False)
    severity = Column(String(20), nullable=False, index=True)  # Critical, High, Medium, Low
    status = Column(String(50), default="New", index=True)     # New, Under Review, Confirmed Suspicious, False Positive
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    trigger_condition = Column(Text, nullable=False)
    observed_value = Column(Text, nullable=True)
    threshold_value = Column(Text, nullable=True)
    evidence_summary = Column(Text, nullable=True)
    ai_explanation = Column(Text, nullable=True)
    ai_mode = Column(String(100), default="fallback_rule_based")
    suggested_steps = Column(Text, nullable=True)
    confidence_notes = Column(Text, nullable=True)
    relevant_event_ids = Column(Text, nullable=True)  # JSON array of event IDs
    source_ip = Column(String(50), nullable=True)
    username = Column(String(100), nullable=True)
    event_timestamp = Column(DateTime, nullable=True)

    created_at = Column(DateTime, default=utc_now, index=True)
    reviewed_at = Column(DateTime, nullable=True)
    reviewed_by = Column(String(100), nullable=True)
    reviewer_notes = Column(Text, nullable=True)

    analysis = relationship("Analysis", back_populates="alerts")
    notes = relationship("AnalystNote", back_populates="alert", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="alert")

class AnalystNote(Base):
    __tablename__ = "analyst_notes"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    alert_id = Column(String(36), ForeignKey("alerts.id", ondelete="CASCADE"), nullable=False, index=True)
    author = Column(String(100), default="Security Analyst")
    note_text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utc_now)

    alert = relationship("Alert", back_populates="notes")

class Report(Base):
    __tablename__ = "reports"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    analysis_id = Column(String(36), ForeignKey("analyses.id", ondelete="SET NULL"), nullable=True, index=True)
    alert_id = Column(String(36), ForeignKey("alerts.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(255), nullable=False)
    executive_summary = Column(Text, nullable=False)
    scope = Column(Text, nullable=True)
    statistics_json = Column(Text, nullable=True)
    findings_json = Column(Text, nullable=True)
    rules_triggered_json = Column(Text, nullable=True)
    ai_explanation = Column(Text, nullable=True)
    recommendations_json = Column(Text, nullable=True)
    limitations = Column(Text, nullable=True)
    human_review_status = Column(String(100), default="Pending Analyst Signoff")
    created_at = Column(DateTime, default=utc_now)

    analysis = relationship("Analysis", back_populates="reports")
    alert = relationship("Alert", back_populates="reports")
