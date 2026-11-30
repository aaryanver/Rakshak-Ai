import React, { useState, useEffect } from 'react';
import { Sparkles, Terminal, Database, Clock, RefreshCw } from 'lucide-react';
import { HealthStatus } from '../types';

interface HeaderProps {
  currentTab: string;
  health: HealthStatus | null;
  onLoadSample: () => void;
  loadingSample: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  health,
  onLoadSample,
  loadingSample
}) => {
  const [utcTime, setUtcTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setUtcTime(now.toUTCString().replace('GMT', 'UTC'));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const titles: Record<string, { title: string; subtitle: string }> = {
    dashboard: { title: 'Security Operations Dashboard', subtitle: 'Live threat telemetry and detection analytics' },
    analyze: { title: 'Security Log Ingestion & Inspection', subtitle: 'Deterministic rule evaluation and CSV validation' },
    alerts: { title: 'Security Alert Triage & Response', subtitle: 'Investigate triggered detections and manage analyst reviews' },
    alert_detail: { title: 'Alert Forensic Investigation', subtitle: 'Detailed evidentiary analysis and AI explanations' },
    knowledge: { title: 'Cybersecurity Knowledge Assistant', subtitle: 'Grounded RAG retrieval over local defensive documentation' },
    reports: { title: 'Incident Assessment Reports', subtitle: 'Evidence-grounded summaries and Markdown incident exports' },
    evaluation: { title: 'Detection Engine Benchmark', subtitle: 'Confusion matrix & performance metrics on labeled ground truth' },
    settings: { title: 'System Settings & Architecture', subtitle: 'Thresholds, engine diagnostics, and configuration' },
  };

  const currentInfo = titles[currentTab] || { title: 'Cyber Defence Platform', subtitle: 'Rakshak AI' };
  const isGemini = health?.gemini_provider?.includes('configured');

  return (
    <header className="h-20 bg-soc-card/70 backdrop-blur-md border-b border-soc-border px-8 flex items-center justify-between shrink-0 sticky top-0 z-10">
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
          <span>{currentInfo.title}</span>
        </h1>
        <p className="text-xs text-soc-muted tracking-tight mt-0.5">{currentInfo.subtitle}</p>
      </div>

      <div className="flex items-center space-x-4">
        {/* Load Sample Dataset Shortcut Button */}
        <button
          onClick={onLoadSample}
          disabled={loadingSample}
          className="flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-soc-accent/15 text-soc-accent border border-soc-accent/30 hover:bg-soc-accent/25 transition disabled:opacity-50"
          title="Analyze built-in synthetic cybersecurity dataset"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingSample ? 'animate-spin' : ''}`} />
          <span>{loadingSample ? 'Analyzing...' : 'Demo: Load Synthetic Logs'}</span>
        </button>

        {/* AI Provider Status Badge */}
        <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border text-xs font-mono bg-soc-bg border-soc-border">
          <Sparkles className={`w-3.5 h-3.5 ${isGemini ? 'text-cyan-400 animate-pulse' : 'text-amber-400'}`} />
          <span className="text-soc-muted hidden sm:inline">AI Engine:</span>
          <span className={`font-semibold ${isGemini ? 'text-cyan-400' : 'text-amber-400'}`}>
            {isGemini ? 'Google Gemini 1.5' : 'Deterministic Fallback'}
          </span>
        </div>

        {/* Backend DB Status */}
        <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg border text-xs font-mono bg-soc-bg border-soc-border">
          <Database className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-soc-muted hidden sm:inline">DB:</span>
          <span className="text-emerald-400 font-semibold">SQLite Active</span>
        </div>

        {/* UTC Clock */}
        <div className="hidden lg:flex items-center space-x-2 text-xs font-mono text-soc-muted bg-soc-bg px-3 py-1.5 rounded-lg border border-soc-border">
          <Clock className="w-3.5 h-3.5 text-soc-muted" />
          <span>{utcTime}</span>
        </div>
      </div>
    </header>
  );
};
