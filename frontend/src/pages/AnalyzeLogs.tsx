import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileCheck,
  AlertCircle,
  FileText,
  Download,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Info
} from 'lucide-react';
import { api } from '../api/client';
import { Analysis } from '../types';
import { ErrorMessage } from '../components/FeedbackStates';

interface AnalyzeLogsProps {
  onAnalysisComplete: (analysis: Analysis) => void;
  onNavigateAlerts: () => void;
}

export const AnalyzeLogs: React.FC<AnalyzeLogsProps> = ({
  onAnalysisComplete,
  onNavigateAlerts
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewRows, setPreviewRows] = useState<string[][]>([]);
  const [previewHeaders, setPreviewHeaders] = useState<string[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAnalysis, setLastAnalysis] = useState<Analysis | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (selectedFile: File) => {
    setError(null);
    setLastAnalysis(null);

    const lowerName = selectedFile.name.toLowerCase();
    if (!lowerName.endsWith('.csv') && !lowerName.endsWith('.txt')) {
      setFile(null);
      setPreviewHeaders([]);
      setPreviewRows([]);
      setError('Invalid file format. Please select a .csv or .txt security log file.');
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('File size exceeds maximum upload limit of 5 MB.');
      return;
    }

    setFile(selectedFile);

    // Read first few rows for client preview (supports comma, tab, semicolon, or pipe)
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = (e.target?.result as string) || '';
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length > 0) {
        const headerLine = lines[0].replace(/^\uFEFF/, '');
        const delimiter = [',', '\t', ';', '|'].find((d) => headerLine.includes(d)) || ',';
        const headers = headerLine.split(delimiter).map((h) => h.trim().replace(/"/g, ''));
        setPreviewHeaders(headers);
        const rows = lines
          .slice(1, 6)
          .map((l) => l.split(delimiter).map((c) => c.trim().replace(/"/g, '')));
        setPreviewRows(rows);
      } else {
        setPreviewHeaders([]);
        setPreviewRows([]);
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleUploadAndAnalyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    setError(null);
    try {
      const result = await api.uploadLogs(file);
      setLastAnalysis(result);
      onAnalysisComplete(result);
    } catch (err: any) {
      setError(err.message || 'Analysis failed. Please verify CSV schema.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLoadSample = async () => {
    setAnalyzing(true);
    setError(null);
    try {
      const result = await api.loadSampleDataset();
      setLastAnalysis(result);
      onAnalysisComplete(result);
    } catch (err: any) {
      setError(err.message || 'Failed to load sample dataset.');
    } finally {
      setAnalyzing(false);
    }
  };

  const downloadAnalysisJson = () => {
    if (!lastAnalysis) return;
    const blob = new Blob([JSON.stringify(lastAnalysis, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rakshak_analysis_${lastAnalysis.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      {/* Overview Card */}
      <div className="bg-soc-card border border-soc-border rounded-xl p-6">
        <h2 className="text-lg font-bold text-white mb-2">Security Event CSV Log Ingestion</h2>
        <p className="text-xs text-soc-muted leading-relaxed">
          Upload structured event logs for automated threat detection. The ingestion engine validates timestamps, normalizes telemetry columns, and processes events through deterministic detection rules (excessive failed logins, sliding auth bursts, privileged account anomalies, unusual ports, and anomalous egress byte volume).
        </p>

        {/* Expected Schema Badges */}
        <div className="mt-4 pt-4 border-t border-soc-border">
          <div className="flex items-center space-x-2 text-xs text-soc-muted mb-2 font-mono">
            <Info className="w-3.5 h-3.5 text-soc-accent" />
            <span>Supported Log Schema Fields:</span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
            {['timestamp', 'source_ip', 'username', 'event_type*', 'status*', 'failed_logins', 'destination_port', 'bytes_transferred', 'country', 'user_agent'].map((f) => (
              <span key={f} className={`px-2 py-0.5 rounded border ${f.includes('*') ? 'bg-soc-accent/15 text-soc-accent border-soc-accent/30 font-semibold' : 'bg-soc-bg text-soc-muted border-soc-border'}`}>
                {f}
              </span>
            ))}
          </div>
          <p className="text-[10px] text-soc-muted mt-1.5">* Mandatory fields. Optional fields will be gracefully defaulted.</p>
        </div>
      </div>

      {error && <ErrorMessage message={error} />}

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
          dragOver
            ? 'border-soc-accent bg-soc-accent/5'
            : 'border-soc-border bg-soc-card hover:border-soc-borderLight'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileSelect(e.target.files[0]);
            }
            e.target.value = '';
          }}
        />

        <div className="w-14 h-14 rounded-full bg-soc-accent/10 border border-soc-accent/20 flex items-center justify-center mx-auto text-soc-accent mb-4">
          <UploadCloud className="w-7 h-7" />
        </div>

        {file ? (
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded bg-soc-accent/15 border border-soc-accent/30 text-soc-accent font-mono text-xs font-semibold mb-2">
              <FileCheck className="w-4 h-4" />
              <span>{file.name}</span>
            </div>
            <p className="text-xs text-soc-muted">
              Size: {(file.size / 1024).toFixed(1)} KB — Ready to inspect
            </p>
            <div className="mt-4 flex items-center justify-center space-x-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-soc-bg border border-soc-border text-soc-muted hover:text-white"
              >
                Change File
              </button>
              <button
                type="button"
                onClick={handleUploadAndAnalyze}
                disabled={analyzing}
                className="px-5 py-2 rounded-lg text-xs font-bold bg-soc-accent text-black hover:bg-soc-accentHover transition flex items-center space-x-2 disabled:opacity-50 shadow-md shadow-cyan-950/40"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`} />
                <span>{analyzing ? 'Executing Threat Analysis...' : 'Start Threat Analysis'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div>
            <h3 className="text-sm font-semibold text-white">
              Drag & Drop your Security Log CSV or TXT here, or{' '}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-soc-accent hover:underline font-semibold"
              >
                browse local files
              </button>
            </h3>
            <p className="text-xs text-soc-muted mt-1.5">
              Maximum file size: 5 MB. Formats: .csv, .txt (Comma, tab, semicolon, or pipe-separated)
            </p>
            <div className="mt-5 flex items-center justify-center space-x-3">
              <button
                type="button"
                onClick={handleLoadSample}
                disabled={analyzing}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-soc-cardHover border border-soc-border hover:border-soc-accent text-soc-accent transition flex items-center space-x-2"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${analyzing ? 'animate-spin' : ''}`} />
                <span>Quick Demo: Load Bundled Sample Logs (159 Events)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CSV Preview Table */}
      {previewRows.length > 0 && (
        <div className="bg-soc-card border border-soc-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono">
              Raw Log Preview (First {previewRows.length} Events)
            </h3>
            <span className="text-xs font-mono text-soc-muted">
              {previewHeaders.length} columns detected
            </span>
          </div>
          <div className="overflow-x-auto max-h-48 overflow-y-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-soc-bg text-soc-muted uppercase border-y border-soc-border">
                <tr>
                  {previewHeaders.map((h, i) => (
                    <th key={i} className="py-2 px-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-soc-border">
                {previewRows.map((r, ri) => (
                  <tr key={ri} className="hover:bg-soc-bg/40">
                    {r.map((c, ci) => (
                      <td key={ci} className="py-1.5 px-3 whitespace-nowrap text-soc-muted/90">{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Post-Analysis Completion Card */}
      {lastAnalysis && (
        <div className="bg-gradient-to-br from-soc-card to-soc-cardHover border border-soc-accent/40 rounded-xl p-6 shadow-lg shadow-cyan-950/20">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-4">
              <div className="w-12 h-12 rounded-xl bg-soc-accent/15 border border-soc-accent/30 flex items-center justify-center text-soc-accent">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-soc-accent/10 text-soc-accent border border-soc-accent/20 font-semibold">
                  Analysis Complete
                </span>
                <h3 className="text-base font-bold text-white mt-1">
                  {lastAnalysis.filename}
                </h3>
                <p className="text-xs text-soc-muted mt-1 leading-relaxed max-w-xl">
                  {lastAnalysis.summary}
                </p>
                <div className="flex items-center space-x-6 mt-4 text-xs font-mono">
                  <div>
                    <span className="text-soc-muted">Total Events:</span>{' '}
                    <span className="text-white font-bold">{lastAnalysis.total_events}</span>
                  </div>
                  <div>
                    <span className="text-soc-muted">Alerts Flagged:</span>{' '}
                    <span className="text-red-400 font-bold">{lastAnalysis.alert_count}</span>
                  </div>
                  <div>
                    <span className="text-soc-muted">Engine Mode:</span>{' '}
                    <span className="text-soc-accent">{lastAnalysis.ai_provider_mode}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col space-y-2">
              <button
                onClick={onNavigateAlerts}
                className="px-4 py-2 rounded-lg text-xs font-bold bg-soc-accent text-black hover:bg-soc-accentHover transition flex items-center space-x-2"
              >
                <span>Triage {lastAnalysis.alert_count} Alerts</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={downloadAnalysisJson}
                className="px-4 py-2 rounded-lg text-xs font-medium bg-soc-card border border-soc-border hover:bg-soc-border/60 text-white transition flex items-center space-x-2 justify-center"
              >
                <Download className="w-3.5 h-3.5 text-soc-muted" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
