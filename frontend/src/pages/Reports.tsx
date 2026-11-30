import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Plus,
  Clock,
  Shield,
  FileCheck,
  AlertTriangle,
  Code,
  ArrowRight
} from 'lucide-react';
import { api } from '../api/client';
import { Report, Analysis } from '../types';
import { LoadingState, EmptyState, ErrorMessage } from '../components/FeedbackStates';

export const Reports: React.FC = () => {
  const [reports, setReports] = useState<Report[]>([]);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string>('');
  const [customTitle, setCustomTitle] = useState('');
  const [showJsonModal, setShowJsonModal] = useState(false);

  const fetchReportsAndAnalyses = async () => {
    setLoading(true);
    setError(null);
    try {
      const [reps, anas] = await Promise.all([api.getReports(), api.getAnalyses()]);
      setReports(reps);
      setAnalyses(anas);
      if (reps.length > 0 && !selectedReport) {
        setSelectedReport(reps[0]);
      }
      if (anas.length > 0) {
        setSelectedAnalysisId(anas[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsAndAnalyses();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      const newRep = await api.generateReport(
        selectedAnalysisId || undefined,
        customTitle.trim() || undefined
      );
      setReports((prev) => [newRep, ...prev]);
      setSelectedReport(newRep);
      setCustomTitle('');
    } catch (err: any) {
      setError(err.message || 'Report generation failed');
    } finally {
      setGenerating(false);
    }
  };

  // Helper parsing JSON fields safely
  const parsedStats = selectedReport?.statistics_json
    ? JSON.parse(selectedReport.statistics_json)
    : {};
  const parsedFindings = selectedReport?.findings_json
    ? JSON.parse(selectedReport.findings_json)
    : [];
  const parsedRules = selectedReport?.rules_triggered_json
    ? JSON.parse(selectedReport.rules_triggered_json)
    : [];
  const parsedRecs = selectedReport?.recommendations_json
    ? JSON.parse(selectedReport.recommendations_json)
    : [];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Banner / Generator Form */}
      <div className="bg-soc-card border border-soc-border rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center space-x-2">
              <FileText className="w-5 h-5 text-soc-accent" />
              <span>Incident Assessment & Compliance Reports</span>
            </h2>
            <p className="text-xs text-soc-muted mt-1 leading-relaxed">
              Compile evidence-grounded incident summaries correlating detection rules, AI telemetry synthesis, and recommended defensive actions into formal reports.
            </p>
          </div>

          <form onSubmit={handleGenerate} className="flex flex-wrap items-center gap-2">
            <select
              value={selectedAnalysisId}
              onChange={(e) => setSelectedAnalysisId(e.target.value)}
              className="bg-soc-bg border border-soc-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-soc-accent font-mono"
            >
              {analyses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.filename} ({a.alert_count} alerts)
                </option>
              ))}
            </select>

            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Report Title (Optional)"
              className="bg-soc-bg border border-soc-border rounded-lg px-3 py-2 text-xs text-white placeholder-soc-muted focus:outline-none focus:border-soc-accent w-48"
            />

            <button
              type="submit"
              disabled={generating || analyses.length === 0}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-soc-accent text-black hover:bg-soc-accentHover transition flex items-center space-x-1.5 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{generating ? 'Compiling...' : 'Generate Report'}</span>
            </button>
          </form>
        </div>
      </div>

      {error && <ErrorMessage message={error} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Historical Reports List */}
        <div className="bg-soc-card border border-soc-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-soc-border">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
              Generated Reports ({reports.length})
            </h3>
          </div>

          {loading ? (
            <LoadingState message="Loading reports..." />
          ) : reports.length === 0 ? (
            <p className="text-xs text-soc-muted italic py-6 text-center">
              No reports generated yet. Select an analysis above and click "Generate Report".
            </p>
          ) : (
            <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
              {reports.map((rep) => (
                <button
                  key={rep.id}
                  onClick={() => setSelectedReport(rep)}
                  className={`w-full p-3 rounded-lg text-left transition border ${
                    selectedReport?.id === rep.id
                      ? 'bg-soc-accent/15 border-soc-accent/40 text-white'
                      : 'bg-soc-bg border-soc-border text-soc-muted hover:text-white hover:bg-soc-cardHover'
                  }`}
                >
                  <div className="font-semibold text-xs truncate text-white">{rep.title}</div>
                  <div className="flex items-center justify-between text-[11px] font-mono mt-1 text-soc-muted">
                    <span>{new Date(rep.created_at).toLocaleDateString()}</span>
                    <span className="text-soc-accent">{rep.human_review_status}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right 2 Columns: Report Viewer */}
        <div className="lg:col-span-2 space-y-4">
          {selectedReport ? (
            <div className="bg-soc-card border border-soc-border rounded-xl p-6 space-y-6">
              {/* Report Header Bar */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-soc-border pb-5">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-soc-accent/10 text-soc-accent border border-soc-accent/20 font-semibold">
                    Formal SOC Assessment
                  </span>
                  <h2 className="text-xl font-bold text-white mt-1">{selectedReport.title}</h2>
                  <div className="flex items-center space-x-3 text-xs font-mono text-soc-muted mt-1">
                    <span>Created: {new Date(selectedReport.created_at).toLocaleString()}</span>
                    <span>•</span>
                    <span className="text-amber-400 font-semibold">{selectedReport.human_review_status}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    onClick={() => setShowJsonModal(true)}
                    className="p-2 rounded-lg bg-soc-bg border border-soc-border hover:bg-soc-border text-soc-muted hover:text-white"
                    title="View Raw Structured JSON"
                  >
                    <Code className="w-4 h-4" />
                  </button>
                  <a
                    href={api.getReportDownloadUrl(selectedReport.id)}
                    download
                    className="px-3.5 py-2 rounded-lg text-xs font-bold bg-soc-accent text-black hover:bg-soc-accentHover transition flex items-center space-x-1.5 shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Markdown (.md)</span>
                  </a>
                </div>
              </div>

              {/* 1. Executive Summary */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono text-soc-accent">
                  1. Executive Summary
                </h3>
                <p className="text-xs text-white/90 leading-relaxed bg-soc-bg p-4 rounded-lg border border-soc-border">
                  {selectedReport.executive_summary}
                </p>
              </div>

              {/* 2. Scope & Incident Statistics */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono text-soc-accent">
                  2. Incident Telemetry Statistics
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
                  <div className="p-3 rounded-lg bg-soc-bg border border-soc-border">
                    <span className="text-soc-muted text-[11px] block">TOTAL EVENTS</span>
                    <span className="text-lg font-bold text-white">{parsedStats.total_events || 0}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-soc-bg border border-soc-border">
                    <span className="text-soc-muted text-[11px] block">TOTAL ALERTS</span>
                    <span className="text-lg font-bold text-red-400">{parsedStats.total_alerts || 0}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-soc-bg border border-soc-border">
                    <span className="text-soc-muted text-[11px] block">CRITICAL</span>
                    <span className="text-lg font-bold text-red-500">{parsedStats.severity_counts?.Critical || 0}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-soc-bg border border-soc-border">
                    <span className="text-soc-muted text-[11px] block">HIGH</span>
                    <span className="text-lg font-bold text-amber-400">{parsedStats.severity_counts?.High || 0}</span>
                  </div>
                </div>
              </div>

              {/* 3. Rules Triggered */}
              {parsedRules.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono text-soc-accent">
                    3. Security Detection Rules Triggered
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead className="bg-soc-bg text-soc-muted uppercase border-y border-soc-border">
                        <tr>
                          <th className="py-2 px-3">Rule ID</th>
                          <th className="py-2 px-3">Rule Name</th>
                          <th className="py-2 px-3">Severity</th>
                          <th className="py-2 px-3 text-right">Fired Count</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-soc-border">
                        {parsedRules.map((r: any, idx: number) => (
                          <tr key={idx}>
                            <td className="py-2 px-3 text-soc-accent font-semibold">{r.rule_id}</td>
                            <td className="py-2 px-3 text-white">{r.rule_name}</td>
                            <td className="py-2 px-3 text-amber-400">{r.severity}</td>
                            <td className="py-2 px-3 text-right font-bold text-white">{r.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 4. AI Explanation & Recommendations */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono text-soc-accent">
                  4. Recommended Defensive Actions
                </h3>
                <div className="space-y-1.5 text-xs text-white/90 font-mono bg-soc-bg p-4 rounded-lg border border-soc-border">
                  {parsedRecs.map((rec: string, i: number) => (
                    <div key={i} className="leading-relaxed">{rec}</div>
                  ))}
                </div>
              </div>

              {/* 5. Limitations */}
              <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200/90 space-y-1">
                <span className="font-semibold text-amber-300">Evidentiary Limitations:</span>
                <p className="text-[11px] leading-relaxed">{selectedReport.limitations}</p>
              </div>
            </div>
          ) : (
            <EmptyState
              title="No report selected"
              description="Select a report from the list on the left, or generate a new assessment report."
            />
          )}
        </div>
      </div>

      {/* Raw JSON Modal */}
      {showJsonModal && selectedReport && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-soc-card border border-soc-border rounded-xl p-6 max-w-2xl w-full space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-soc-border pb-3">
              <h3 className="text-sm font-bold text-white font-mono">Structured JSON Export</h3>
              <button
                onClick={() => setShowJsonModal(false)}
                className="text-xs text-soc-muted hover:text-white"
              >
                Close
              </button>
            </div>
            <pre className="flex-1 overflow-y-auto bg-soc-bg p-4 rounded-lg text-[11px] font-mono text-soc-accent border border-soc-border">
              {JSON.stringify(selectedReport, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
