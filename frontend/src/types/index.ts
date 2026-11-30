export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';
export type AlertStatus = 'New' | 'Under Review' | 'Confirmed Suspicious' | 'False Positive';

export interface HealthStatus {
  status: string;
  version: string;
  app_name: string;
  database: string;
  gemini_provider: string;
  knowledge_base: string;
}

export interface SeverityCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface Analysis {
  id: string;
  filename: string;
  row_count: number;
  total_events: number;
  alert_count: number;
  status: string;
  summary?: string;
  ai_provider_mode: string;
  created_at: string;
}

export interface DashboardSummary {
  total_events: number;
  total_alerts: number;
  pending_reviews: number;
  total_analyses: number;
  severity_counts: SeverityCounts;
  latest_analysis: Analysis | null;
  ai_mode: string;
}

export interface TimelinePoint {
  timestamp: string;
  events_count: number;
  alerts_count: number;
}

export interface CategoryCount {
  name: string;
  count: number;
}

export interface DashboardTrends {
  timeline: TimelinePoint[];
  event_types: CategoryCount[];
  severities: CategoryCount[];
  top_sources: CategoryCount[];
}

export interface AnalystNote {
  id: string;
  alert_id: string;
  author: string;
  note_text: string;
  created_at: string;
}

export interface Alert {
  id: string;
  analysis_id: string;
  rule_id: string;
  rule_name: string;
  severity: Severity;
  status: AlertStatus;
  title: string;
  description: string;
  trigger_condition: string;
  observed_value?: string;
  threshold_value?: string;
  evidence_summary?: string;
  ai_explanation?: string;
  ai_mode?: string;
  suggested_steps?: string;
  confidence_notes?: string;
  relevant_event_ids?: string;
  source_ip?: string;
  username?: string;
  event_timestamp?: string;
  created_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
  reviewer_notes?: string;
  notes?: AnalystNote[];
}

export interface SourceCitation {
  source_title: string;
  section: string;
  content_snippet: string;
  relevance_score: number;
}

export interface KnowledgeQueryResponse {
  query: string;
  answer: string;
  citations: SourceCitation[];
  mode: string;
  sufficient_evidence: boolean;
}

export interface KnowledgeDocumentSummary {
  title: string;
  filename: string;
  sections_count: number;
  total_chunks: number;
  topics: string[];
}

export interface Report {
  id: string;
  analysis_id?: string;
  alert_id?: string;
  title: string;
  executive_summary: string;
  scope?: string;
  statistics_json?: string;
  findings_json?: string;
  rules_triggered_json?: string;
  ai_explanation?: string;
  recommendations_json?: string;
  limitations?: string;
  human_review_status: string;
  created_at: string;
}

export interface EvaluationMetrics {
  dataset_name: string;
  total_samples: number;
  true_positives: number;
  false_positives: number;
  true_negatives: number;
  false_negatives: number;
  precision: number;
  recall: number;
  f1_score: number;
  accuracy: number;
  total_alerts_fired?: number;
  disclaimer: string;
}

export interface SettingsData {
  app_name: string;
  app_version: string;
  environment: string;
  gemini_configured: boolean;
  gemini_model: string;
  database_url: string;
  knowledge_base_chunks: number;
  knowledge_documents: string[];
  thresholds: Record<string, any>;
  demo_mode: boolean;
}
