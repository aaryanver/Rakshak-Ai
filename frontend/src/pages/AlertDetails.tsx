import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Shield,
  Clock,
  User,
  Globe,
  Sparkles,
  Terminal,
  FileText,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Send,
  HelpCircle
} from 'lucide-react';
import { api } from '../api/client';
import { Alert, AlertStatus } from '../types';
import { SeverityBadge, StatusBadge } from '../components/SeverityBadge';
import { LoadingState, ErrorMessage } from '../components/FeedbackStates';

interface AlertDetailsProps {
  alertId: string;
  onBack: () => void;
}

export const AlertDetails: React.FC<AlertDetailsProps> = ({ alertId, onBack }) => {
  const [alert, setAlert] = useState<Alert | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New Note
  const [newNote, setNewNote] = useState('');
  const [submittingNote, setSubmittingNote] = useState(false);

  // Status Change
  const [statusVal, setStatusVal] = useState<AlertStatus>('New');
  const [statusNotes, setStatusNotes] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Re-explain
  const [reexplaining, setReexplaining] = useState(false);

  const loadAlert = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAlert(alertId);
      setAlert(data);
      setStatusVal(data.status);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch alert forensics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlert();
  }, [alertId]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim() || !alert) return;
    setSubmittingNote(true);
    try {
      await api.addAlertNote(alert.id, newNote.trim(), 'Security Analyst');
      setNewNote('');
      loadAlert();
    } catch (err: any) {
      window.alert(`Failed to save note: ${err.message}`);
    } finally {
      setSubmittingNote(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!alert) return;
    setUpdatingStatus(true);
    try {
      const updated = await api.updateAlertStatus(
        alert.id,
        statusVal,
        statusNotes.trim() || undefined,
        'SOC Lead Analyst'
      );
      setAlert(updated);
      setStatusNotes('');
      window.alert('Investigation review status successfully updated.');
    } catch (err: any) {
      window.alert(`Error: ${err.message}`);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleReexplain = async () => {
    if (!alert) return;
    setReexplaining(true);
    try {
      const updated = await api.explainAlert(alert.id);
      setAlert(updated);
    } catch (err: any) {
      window.alert(`AI synthesis error: ${err.message}`);
    } finally {
      setReexplaining(false);
    }
  };

  if (loading) return <LoadingState message="Reconstructing alert evidence and threat telemetry..." />;
  if (error || !alert) return <div className="p-8"><ErrorMessage message={error || 'Alert not found'} onRetry={loadAlert} /></div>;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      {/* Back button & top bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center space-x-2 text-xs font-medium text-soc-muted hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Alerts Triage</span>
        </button>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleReexplain}
            disabled={reexplaining}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-soc-accent/15 border border-soc-accent/30 text-soc-accent hover:bg-soc-accent/25 transition disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${reexplaining ? 'animate-spin' : ''}`} />
            <span>{reexplaining ? 'Re-analyzing with AI...' : 'Regenerate AI Analysis'}</span>
          </button>
        </div>
      </div>

      {/* Main Alert Header Banner */}
      <div className="bg-soc-card border border-soc-border rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3 mb-2 font-mono text-xs">
              <span className="px-2 py-0.5 rounded bg-soc-accent/15 text-soc-accent font-bold border border-soc-accent/30">
                {alert.rule_id}
              </span>
              <span className="text-soc-muted font-medium">{alert.rule_name}</span>
              <span className="text-soc-muted">•</span>
              <span className="text-soc-muted">ID: {alert.id.slice(0, 13)}...</span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">{alert.title}</h2>
            <p className="text-xs text-soc-muted mt-1 max-w-2xl leading-relaxed">{alert.description}</p>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end gap-2 shrink-0">
            <SeverityBadge severity={alert.severity} />
            <StatusBadge status={alert.status} />
          </div>
        </div>

        {/* Telemetry metadata tags */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-soc-border font-mono text-xs">
          <div>
            <span className="text-soc-muted block text-[11px]">SOURCE IP</span>
            <span className="text-white font-semibold flex items-center space-x-1.5 mt-0.5">
              <Globe className="w-3.5 h-3.5 text-soc-accent" />
              <span>{alert.source_ip || 'Internal / N/A'}</span>
            </span>
          </div>
          <div>
            <span className="text-soc-muted block text-[11px]">TARGET ACCOUNT</span>
            <span className="text-white font-semibold flex items-center space-x-1.5 mt-0.5">
              <User className="w-3.5 h-3.5 text-soc-accent" />
              <span>{alert.username || 'System service'}</span>
            </span>
          </div>
          <div>
            <span className="text-soc-muted block text-[11px]">TRIGGER THRESHOLD</span>
            <span className="text-amber-400 font-semibold mt-0.5 block truncate">
              {alert.threshold_value || 'Strict baseline'}
            </span>
          </div>
          <div>
            <span className="text-soc-muted block text-[11px]">TIMESTAMP (UTC)</span>
            <span className="text-white font-semibold mt-0.5 block">
              {new Date(alert.created_at).toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Evidentiary Reasoning & AI Context */}
        <div className="lg:col-span-2 space-y-6">
          {/* Rule Evaluation Card */}
          <div className="bg-soc-card border border-soc-border rounded-xl p-5 space-y-3">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono flex items-center space-x-2">
              <Terminal className="w-4 h-4 text-soc-accent" />
              <span>Deterministic Detection Evidence</span>
            </h3>
            <div className="space-y-2 text-xs font-mono bg-soc-bg p-4 rounded-lg border border-soc-border">
              <div className="flex justify-between">
                <span className="text-soc-muted">Rule Logic:</span>
                <span className="text-soc-accent font-semibold">{alert.trigger_condition}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-soc-muted">Observed Value:</span>
                <span className="text-red-400 font-bold">{alert.observed_value || 'Exceeded'}</span>
              </div>
              <div className="pt-2 border-t border-soc-border">
                <span className="text-soc-muted block mb-1">Event Raw Summary:</span>
                <span className="text-white/90 leading-relaxed block break-words">
                  {alert.evidence_summary || 'No additional raw summary'}
                </span>
              </div>
            </div>
          </div>

          {/* GenAI Grounded Explanation */}
          <div className="bg-gradient-to-br from-soc-card to-soc-cardHover border border-soc-border rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>AI-Assisted Threat Explanation</span>
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800">
                Mode: {alert.ai_mode || 'fallback_rule_based'}
              </span>
            </div>

            <div className="text-xs text-soc-muted leading-relaxed whitespace-pre-line bg-soc-bg/60 p-4 rounded-lg border border-soc-border font-sans">
              {alert.ai_explanation || 'No explanation generated.'}
            </div>

            {/* Suggested Defensive Steps */}
            {alert.suggested_steps && (
              <div className="pt-3">
                <h4 className="text-xs font-semibold text-white uppercase tracking-wider font-mono mb-2 flex items-center space-x-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Recommended Defensive Investigation Playbook</span>
                </h4>
                <div className="text-xs text-soc-muted/90 whitespace-pre-line bg-soc-bg p-3.5 rounded-lg border border-soc-border font-mono leading-relaxed">
                  {alert.suggested_steps}
                </div>
              </div>
            )}

            {/* Confidence & Uncertainty Caveat */}
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 flex items-start space-x-2">
              <HelpCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-amber-300">Confidence & Analytical Limitations:</span>
                <p className="mt-0.5 text-[11px] leading-relaxed">
                  {alert.confidence_notes ||
                    'Automated anomaly detection indicator only. Telemetry deviation does not definitively prove malicious compromise without human cross-verification.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Analyst Review Actions & Investigation Timeline */}
        <div className="space-y-6">
          {/* Status Review Box */}
          <div className="bg-soc-card border border-soc-border rounded-xl p-5 space-y-3">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
              Human Analyst Review Signoff
            </h3>
            <div className="space-y-2 text-xs">
              <label className="text-soc-muted block font-medium">Investigation Disposition:</label>
              <select
                value={statusVal}
                onChange={(e) => setStatusVal(e.target.value as AlertStatus)}
                className="w-full bg-soc-bg border border-soc-border rounded-lg p-2 text-white font-medium focus:border-soc-accent focus:outline-none"
              >
                <option value="New">New</option>
                <option value="Under Review">Under Review</option>
                <option value="Confirmed Suspicious">Confirmed Suspicious</option>
                <option value="False Positive">False Positive</option>
              </select>

              <label className="text-soc-muted block font-medium pt-1">Analyst Justification:</label>
              <textarea
                value={statusNotes}
                onChange={(e) => setStatusNotes(e.target.value)}
                placeholder="Document your review reasoning..."
                rows={2}
                className="w-full bg-soc-bg border border-soc-border rounded-lg p-2 text-white placeholder-soc-muted/70 focus:border-soc-accent focus:outline-none text-xs"
              />

              <button
                onClick={handleUpdateStatus}
                disabled={updatingStatus}
                className="w-full py-2 rounded-lg text-xs font-bold bg-soc-accent text-black hover:bg-soc-accentHover transition disabled:opacity-50 mt-1"
              >
                {updatingStatus ? 'Saving...' : 'Update Disposition'}
              </button>
            </div>

            {alert.reviewed_at && (
              <div className="text-[11px] font-mono text-soc-muted pt-2 border-t border-soc-border">
                <span>Last reviewed by </span>
                <span className="text-white font-semibold">{alert.reviewed_by || 'SOC Analyst'}</span>
                <span> on {new Date(alert.reviewed_at).toLocaleString()}</span>
              </div>
            )}
          </div>

          {/* Analyst Notes Log */}
          <div className="bg-soc-card border border-soc-border rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
                Investigation Audit Trail
              </h3>
              <span className="text-xs font-mono text-soc-muted">
                {alert.notes?.length || 0} notes
              </span>
            </div>

            {/* Note List */}
            <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
              {(!alert.notes || alert.notes.length === 0) ? (
                <p className="text-xs text-soc-muted italic">No investigation notes recorded yet.</p>
              ) : (
                alert.notes.map((note) => (
                  <div key={note.id} className="p-2.5 rounded bg-soc-bg border border-soc-border text-xs space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-soc-accent font-semibold">{note.author}</span>
                      <span className="text-soc-muted">{new Date(note.created_at).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-white/90 text-xs leading-relaxed">{note.note_text}</p>
                  </div>
                ))
              )}
            </div>

            {/* Add Note Form */}
            <form onSubmit={handleAddNote} className="pt-2 border-t border-soc-border space-y-2">
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Append forensic observation..."
                className="w-full bg-soc-bg border border-soc-border rounded-lg px-3 py-2 text-xs text-white placeholder-soc-muted/70 focus:border-soc-accent focus:outline-none"
              />
              <button
                type="submit"
                disabled={submittingNote || !newNote.trim()}
                className="w-full py-1.5 rounded-lg text-xs font-semibold bg-soc-cardHover border border-soc-border hover:border-soc-accent text-white transition flex items-center justify-center space-x-1.5 disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5 text-soc-accent" />
                <span>{submittingNote ? 'Saving...' : 'Add Note'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
