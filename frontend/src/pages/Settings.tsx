import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Shield,
  Key,
  Database,
  BookOpen,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  FileCode,
  Sparkles
} from 'lucide-react';
import { api } from '../api/client';
import { SettingsData } from '../types';
import { LoadingState, ErrorMessage } from '../components/FeedbackStates';

interface SettingsProps {
  onResetComplete: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ onResetComplete }) => {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const fetchSettings = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getSettings();
      setSettings(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load system settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await api.resetDemoData();
      setShowResetModal(false);
      setResetSuccess(true);
      setTimeout(() => setResetSuccess(false), 4000);
      onResetComplete();
      fetchSettings();
    } catch (err: any) {
      window.alert(`Reset error: ${err.message}`);
    } finally {
      setResetting(false);
    }
  };

  if (loading) return <LoadingState message="Loading engine settings and operational policies..." />;

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      {/* Settings Header */}
      <div className="bg-soc-card border border-soc-border rounded-xl p-6">
        <h2 className="text-lg font-bold text-white tracking-tight flex items-center space-x-2">
          <Sliders className="w-5 h-5 text-soc-accent" />
          <span>Platform Architecture & Operational Settings</span>
        </h2>
        <p className="text-xs text-soc-muted mt-1 leading-relaxed">
          Diagnostic overview of Rakshak AI runtime parameters, deterministic detection thresholds, and privacy guardrails.
        </p>
      </div>

      {resetSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center space-x-2 font-mono">
          <CheckCircle2 className="w-4 h-4" />
          <span>Demo database records cleared. Database schema remains active.</span>
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={fetchSettings} />}

      {settings && (
        <div className="space-y-6">
          {/* Engine Parameters Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* AI Provider Status */}
            <div className="bg-soc-card border border-soc-border rounded-xl p-5 space-y-2">
              <div className="flex items-center space-x-2 text-soc-accent text-xs font-mono font-semibold">
                <Sparkles className="w-4 h-4" />
                <span>AI INFERENCE ENGINE</span>
              </div>
              <div className="text-sm font-bold text-white">
                {settings.gemini_configured ? 'Google Gemini 1.5' : 'Rule-Based Fallback Mode'}
              </div>
              <p className="text-[11px] text-soc-muted leading-relaxed">
                {settings.gemini_configured
                  ? `Configured via GEMINI_API_KEY environment variable. Active model: ${settings.gemini_model}`
                  : 'Operating in zero-key deterministic mode. Synthesizes telemetry strictly from detection rules without generative hallucination.'}
              </p>
              <div className="text-[10px] font-mono text-soc-muted pt-2 border-t border-soc-border">
                Status: {settings.gemini_configured ? 'API Connected' : 'Deterministic Mode (Demo Safe)'}
              </div>
            </div>

            {/* Storage Status */}
            <div className="bg-soc-card border border-soc-border rounded-xl p-5 space-y-2">
              <div className="flex items-center space-x-2 text-emerald-400 text-xs font-mono font-semibold">
                <Database className="w-4 h-4" />
                <span>PERSISTENCE LAYER</span>
              </div>
              <div className="text-sm font-bold text-white">SQLite + SQLAlchemy ORM</div>
              <p className="text-[11px] text-soc-muted leading-relaxed">
                Local persistent relational storage preserving analyses, raw security events, alerts, and analyst notes across server restarts.
              </p>
              <div className="text-[10px] font-mono text-soc-muted pt-2 border-t border-soc-border">
                Target: {settings.database_url}
              </div>
            </div>

            {/* Knowledge Retrieval Status */}
            <div className="bg-soc-card border border-soc-border rounded-xl p-5 space-y-2">
              <div className="flex items-center space-x-2 text-blue-400 text-xs font-mono font-semibold">
                <BookOpen className="w-4 h-4" />
                <span>RAG KNOWLEDGE INDEX</span>
              </div>
              <div className="text-sm font-bold text-white">
                {settings.knowledge_base_chunks} Passage Chunks Indexed
              </div>
              <p className="text-[11px] text-soc-muted leading-relaxed">
                Sublinear TF-IDF vectorizer + Cosine Similarity matching over local defensive markdown documents.
              </p>
              <div className="text-[10px] font-mono text-soc-muted pt-2 border-t border-soc-border">
                Catalog: {settings.knowledge_documents.length} verified documents
              </div>
            </div>
          </div>

          {/* Configured Detection Thresholds Table */}
          <div className="bg-soc-card border border-soc-border rounded-xl p-5 space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Configured Detection Thresholds (Deterministic Engine)
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-soc-bg text-soc-muted uppercase border-y border-soc-border">
                  <tr>
                    <th className="py-2.5 px-3">Rule / Metric</th>
                    <th className="py-2.5 px-3">Threshold Parameter</th>
                    <th className="py-2.5 px-3">Configured Value</th>
                    <th className="py-2.5 px-3">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-soc-border text-white/90">
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-soc-accent">RULE-001</td>
                    <td className="py-2.5 px-3">FAILED_LOGIN_THRESHOLD</td>
                    <td className="py-2.5 px-3 font-bold text-amber-400">{settings.thresholds.failed_login_threshold} attempts</td>
                    <td className="py-2.5 px-3 text-soc-muted">Excessive failures on single event counter</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-soc-accent">RULE-002</td>
                    <td className="py-2.5 px-3">AUTH_FAILURE_COUNT_THRESHOLD</td>
                    <td className="py-2.5 px-3 font-bold text-amber-400">{settings.thresholds.auth_failure_count_threshold} in {settings.thresholds.auth_failure_window_minutes}m</td>
                    <td className="py-2.5 px-3 text-soc-muted">Discrete auth failure burst window</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-soc-accent">RULE-003</td>
                    <td className="py-2.5 px-3">PRIVILEGED_USERS</td>
                    <td className="py-2.5 px-3 font-bold text-amber-400">admin, root, secops...</td>
                    <td className="py-2.5 px-3 text-soc-muted">Strict policy monitoring on admin accounts</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-soc-accent">RULE-004</td>
                    <td className="py-2.5 px-3">UNUSUAL_PORTS</td>
                    <td className="py-2.5 px-3 font-bold text-amber-400">4444, 1337, 31337, 6667...</td>
                    <td className="py-2.5 px-3 text-soc-muted">Known Metasploit/C2/Trojan listener ports</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-soc-accent">RULE-005</td>
                    <td className="py-2.5 px-3">LARGE_TRANSFER_THRESHOLD_BYTES</td>
                    <td className="py-2.5 px-3 font-bold text-amber-400">50 MB (50,000,000 bytes)</td>
                    <td className="py-2.5 px-3 text-soc-muted">High-volume outbound data transfer spike</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-soc-accent">RULE-006</td>
                    <td className="py-2.5 px-3">MULTI_IP_WINDOW_MINUTES</td>
                    <td className="py-2.5 px-3 font-bold text-amber-400">30 minutes</td>
                    <td className="py-2.5 px-3 text-soc-muted">Concurrent access from distinct IP addresses</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Privacy & Responsible Use Notice */}
          <div className="bg-soc-card border border-soc-border rounded-xl p-5 space-y-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Privacy, Safety & Ethical Boundaries
            </h3>
            <p className="text-xs text-soc-muted leading-relaxed">
              Rakshak AI is a defensive decision-support system. It is designed never to execute disruptive commands on target infrastructure, initiate automated port blocks, deploy malware, or exploit external systems. All security event telemetry in demonstration mode uses synthetic and anonymized records.
            </p>
          </div>

          {/* Danger Zone: Demo Reset */}
          <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-red-400 flex items-center space-x-2">
                <Trash2 className="w-4 h-4" />
                <span>Reset Demo Records</span>
              </h4>
              <p className="text-xs text-soc-muted mt-1 max-w-xl">
                Clears all ingested analyses, events, alerts, notes, and generated reports from the local SQLite database. Database schema and knowledge index remain intact.
              </p>
            </div>
            <button
              onClick={() => setShowResetModal(true)}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-red-500/20 text-red-300 hover:bg-red-500/30 border border-red-500/30 transition shrink-0"
            >
              Reset Demo Data
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-soc-card border border-red-500/30 rounded-xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center space-x-3 text-red-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-bold text-white">Confirm Demo Data Reset</h3>
            </div>
            <p className="text-xs text-soc-muted leading-relaxed">
              Are you sure you want to clear all demo analysis records, security events, alerts, and reports? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-soc-border">
              <button
                onClick={() => setShowResetModal(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-soc-muted hover:text-white bg-soc-bg border border-soc-border"
              >
                Cancel
              </button>
              <button
                onClick={handleResetDemo}
                disabled={resetting}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition disabled:opacity-50"
              >
                {resetting ? 'Resetting...' : 'Yes, Purge Demo Data'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
