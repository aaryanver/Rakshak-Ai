import {
  HealthStatus,
  DashboardSummary,
  DashboardTrends,
  Analysis,
  Alert,
  KnowledgeQueryResponse,
  KnowledgeDocumentSummary,
  Report,
  EvaluationMetrics,
  SettingsData
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  if (import.meta.env.PROD && !API_BASE) {
    throw new Error(
      'Backend API URL is not configured (VITE_API_BASE_URL is empty). Set VITE_API_BASE_URL in your Vercel environment variables.'
    );
  }

  try {
    return await fetch(`${API_BASE}${input}`, init);
  } catch (err: any) {
    const msg = err?.message || '';
    if (err instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(msg)) {
      const target = API_BASE || 'the configured API server';
      throw new Error(
        `Cannot reach the Rakshak AI backend server (${target}). Please ensure the FastAPI backend is running and CORS is enabled.`
      );
    }
    throw err;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';

  if (!res.ok) {
    let errorMsg = `Server error (${res.status})`;
    try {
      if (contentType.includes('application/json')) {
        const errJson = await res.json();
        if (errJson.detail) {
          errorMsg = typeof errJson.detail === 'string' ? errJson.detail : JSON.stringify(errJson.detail);
        }
      }
    } catch {
      // ignore
    }
    throw new Error(errorMsg);
  }

  if (contentType.includes('text/html')) {
    throw new Error(
      'Received an HTML page instead of API JSON. Verify VITE_API_BASE_URL points to your FastAPI backend.'
    );
  }

  return res.json();
}

export const api = {
  // Health
  getHealth: async (): Promise<HealthStatus> => {
    const res = await apiFetch('/health');
    return handleResponse<HealthStatus>(res);
  },

  // Dashboard
  getDashboardSummary: async (): Promise<DashboardSummary> => {
    const res = await apiFetch('/api/dashboard/summary');
    return handleResponse<DashboardSummary>(res);
  },

  getDashboardTrends: async (): Promise<DashboardTrends> => {
    const res = await apiFetch('/api/dashboard/trends');
    return handleResponse<DashboardTrends>(res);
  },

  // Analysis & CSV
  uploadLogs: async (file: File): Promise<Analysis> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiFetch('/api/analysis/upload', {
      method: 'POST',
      body: formData,
    });
    return handleResponse<Analysis>(res);
  },

  loadSampleDataset: async (): Promise<Analysis> => {
    const res = await apiFetch('/api/analysis/sample', {
      method: 'POST',
    });
    return handleResponse<Analysis>(res);
  },

  getAnalyses: async (): Promise<Analysis[]> => {
    const res = await apiFetch('/api/analysis');
    return handleResponse<Analysis[]>(res);
  },

  getAnalysisDetail: async (id: string): Promise<Analysis & { alerts: Alert[] }> => {
    const res = await apiFetch(`/api/analysis/${id}`);
    return handleResponse<Analysis & { alerts: Alert[] }>(res);
  },

  deleteAnalysis: async (id: string): Promise<void> => {
    const res = await apiFetch(`/api/analysis/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok && res.status !== 204) {
      throw new Error('Failed to delete analysis');
    }
  },

  // Alerts
  getAlerts: async (params?: {
    page?: number;
    page_size?: number;
    severity?: string;
    rule_id?: string;
    status?: string;
    search?: string;
  }): Promise<{ items: Alert[]; total: number; page: number; page_size: number }> => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.page_size) searchParams.append('page_size', params.page_size.toString());
    if (params?.severity) searchParams.append('severity', params.severity);
    if (params?.rule_id) searchParams.append('rule_id', params.rule_id);
    if (params?.status) searchParams.append('status', params.status);
    if (params?.search) searchParams.append('search', params.search);

    const res = await apiFetch(`/api/alerts?${searchParams.toString()}`);
    return handleResponse<{ items: Alert[]; total: number; page: number; page_size: number }>(res);
  },

  getAlert: async (id: string): Promise<Alert> => {
    const res = await apiFetch(`/api/alerts/${id}`);
    return handleResponse<Alert>(res);
  },

  updateAlertStatus: async (
    id: string,
    status: string,
    reviewer_notes?: string,
    reviewed_by?: string
  ): Promise<Alert> => {
    const res = await apiFetch(`/api/alerts/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reviewer_notes, reviewed_by }),
    });
    return handleResponse<Alert>(res);
  },

  addAlertNote: async (id: string, note_text: string, author?: string): Promise<any> => {
    const res = await apiFetch(`/api/alerts/${id}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note_text, author }),
    });
    return handleResponse(res);
  },

  explainAlert: async (id: string): Promise<Alert> => {
    const res = await apiFetch(`/api/alerts/${id}/explain`, {
      method: 'POST',
    });
    return handleResponse<Alert>(res);
  },

  // Knowledge & RAG
  queryKnowledge: async (query: string, top_k = 3): Promise<KnowledgeQueryResponse> => {
    const res = await apiFetch('/api/knowledge/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, top_k }),
    });
    return handleResponse<KnowledgeQueryResponse>(res);
  },

  getKnowledgeSources: async (): Promise<KnowledgeDocumentSummary[]> => {
    const res = await apiFetch('/api/knowledge/sources');
    return handleResponse<KnowledgeDocumentSummary[]>(res);
  },

  // Reports
  getReports: async (): Promise<Report[]> => {
    const res = await apiFetch('/api/reports');
    return handleResponse<Report[]>(res);
  },

  getReport: async (id: string): Promise<Report> => {
    const res = await apiFetch(`/api/reports/${id}`);
    return handleResponse<Report>(res);
  },

  generateReport: async (analysis_id?: string, title?: string): Promise<Report> => {
    const res = await apiFetch('/api/reports/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ analysis_id, title }),
    });
    return handleResponse<Report>(res);
  },

  getReportDownloadUrl: (id: string): string => `${API_BASE}/api/reports/${id}/download`,

  // Evaluation
  getEvaluationSummary: async (): Promise<EvaluationMetrics> => {
    const res = await apiFetch('/api/evaluation/summary');
    return handleResponse<EvaluationMetrics>(res);
  },

  runEvaluation: async (): Promise<EvaluationMetrics> => {
    const res = await apiFetch('/api/evaluation/run', {
      method: 'POST',
    });
    return handleResponse<EvaluationMetrics>(res);
  },

  // Settings
  getSettings: async (): Promise<SettingsData> => {
    const res = await apiFetch('/api/settings');
    return handleResponse<SettingsData>(res);
  },

  resetDemoData: async (): Promise<{ status: string; message: string }> => {
    const res = await apiFetch('/api/settings/reset-demo?confirm=true', {
      method: 'POST',
    });
    return handleResponse<{ status: string; message: string }>(res);
  },
};
