import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Target,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Info,
  ShieldCheck
} from 'lucide-react';
import { api } from '../api/client';
import { EvaluationMetrics } from '../types';
import { LoadingState, ErrorMessage } from '../components/FeedbackStates';

export const Evaluation: React.FC = () => {
  const [metrics, setMetrics] = useState<EvaluationMetrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getEvaluationSummary();
      setMetrics(data);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch evaluation metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  const handleRunBenchmark = async () => {
    setRunning(true);
    setError(null);
    try {
      const data = await api.runEvaluation();
      setMetrics(data);
    } catch (err: any) {
      setError(err.message || 'Failed to run detection evaluation');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      {/* Intro Header */}
      <div className="bg-soc-card border border-soc-border rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded bg-soc-accent/15 border border-soc-accent/30 text-soc-accent text-xs font-mono mb-2">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Detection Quality Benchmark</span>
          </div>
          <h2 className="text-xl font-bold text-white tracking-tight">Detection Performance & Evaluation</h2>
          <p className="text-xs text-soc-muted mt-1 max-w-2xl leading-relaxed">
            Evaluates deterministic rule precision, recall, and F1 score against the controlled synthetic ground-truth dataset (`evaluation_labeled_events.csv`).
          </p>
        </div>

        <button
          onClick={handleRunBenchmark}
          disabled={running}
          className="px-4 py-2 rounded-lg text-xs font-bold bg-soc-accent text-black hover:bg-soc-accentHover transition flex items-center space-x-2 disabled:opacity-50 shrink-0 shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
          <span>{running ? 'Evaluating Rules...' : 'Run Benchmark Evaluation'}</span>
        </button>
      </div>

      {error && <ErrorMessage message={error} onRetry={loadMetrics} />}

      {loading ? (
        <LoadingState message="Calculating benchmark confusion matrix..." />
      ) : metrics ? (
        <div className="space-y-6">
          {/* Top Score Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
            <div className="p-4 rounded-xl bg-soc-card border border-soc-border">
              <span className="text-xs text-soc-muted block">PRECISION</span>
              <span className="text-2xl font-bold text-soc-accent mt-1 block">
                {(metrics.precision * 100).toFixed(1)}%
              </span>
              <span className="text-[11px] text-soc-muted">TP / (TP + FP)</span>
            </div>

            <div className="p-4 rounded-xl bg-soc-card border border-soc-border">
              <span className="text-xs text-soc-muted block">RECALL (SENSITIVITY)</span>
              <span className="text-2xl font-bold text-emerald-400 mt-1 block">
                {(metrics.recall * 100).toFixed(1)}%
              </span>
              <span className="text-[11px] text-soc-muted">TP / (TP + FN)</span>
            </div>

            <div className="p-4 rounded-xl bg-soc-card border border-soc-border">
              <span className="text-xs text-soc-muted block">F1 SCORE</span>
              <span className="text-2xl font-bold text-cyan-300 mt-1 block">
                {(metrics.f1_score * 100).toFixed(1)}%
              </span>
              <span className="text-[11px] text-soc-muted">Harmonic Mean</span>
            </div>

            <div className="p-4 rounded-xl bg-soc-card border border-soc-border">
              <span className="text-xs text-soc-muted block">OVERALL ACCURACY</span>
              <span className="text-2xl font-bold text-blue-400 mt-1 block">
                {(metrics.accuracy * 100).toFixed(1)}%
              </span>
              <span className="text-[11px] text-soc-muted">Across {metrics.total_samples} samples</span>
            </div>
          </div>

          {/* 2x2 Confusion Matrix Visualization */}
          <div className="bg-soc-card border border-soc-border rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-soc-border pb-3">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center space-x-2">
                <Target className="w-4 h-4 text-soc-accent" />
                <span>Detection Engine Confusion Matrix</span>
              </h3>
              <span className="text-xs font-mono text-soc-muted">
                Validation Dataset: {metrics.dataset_name}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 max-w-2xl mx-auto pt-2 font-mono text-center">
              {/* True Positive */}
              <div className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wide block">
                  True Positives (TP)
                </span>
                <span className="text-3xl font-extrabold text-white mt-1.5 block">
                  {metrics.true_positives}
                </span>
                <span className="text-[11px] text-emerald-300/80 mt-1 block">
                  Malicious events correctly flagged
                </span>
              </div>

              {/* False Positive */}
              <div className="p-5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wide block">
                  False Positives (FP)
                </span>
                <span className="text-3xl font-extrabold text-white mt-1.5 block">
                  {metrics.false_positives}
                </span>
                <span className="text-[11px] text-amber-300/80 mt-1 block">
                  Benign events flagged (Over-sensitive)
                </span>
              </div>

              {/* False Negative */}
              <div className="p-5 rounded-xl bg-red-500/10 border border-red-500/30">
                <span className="text-xs font-bold text-red-400 uppercase tracking-wide block">
                  False Negatives (FN)
                </span>
                <span className="text-3xl font-extrabold text-white mt-1.5 block">
                  {metrics.false_negatives}
                </span>
                <span className="text-[11px] text-red-300/80 mt-1 block">
                  Malicious events missed (Under-sensitive)
                </span>
              </div>

              {/* True Negative */}
              <div className="p-5 rounded-xl bg-blue-500/10 border border-blue-500/30">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wide block">
                  True Negatives (TN)
                </span>
                <span className="text-3xl font-extrabold text-white mt-1.5 block">
                  {metrics.true_negatives}
                </span>
                <span className="text-[11px] text-blue-300/80 mt-1 block">
                  Benign events correctly ignored
                </span>
              </div>
            </div>
          </div>

          {/* Mandatory Academic Disclaimer Card */}
          <div className="p-4 rounded-xl bg-soc-card border border-soc-border text-xs text-soc-muted space-y-1.5">
            <div className="flex items-center space-x-2 text-white font-semibold">
              <Info className="w-4 h-4 text-soc-accent" />
              <span>Scientific & Evaluation Disclaimer</span>
            </div>
            <p className="leading-relaxed text-[11px]">
              {metrics.disclaimer}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
};
