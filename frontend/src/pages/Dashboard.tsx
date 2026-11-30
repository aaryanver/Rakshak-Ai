import React from 'react';
import {
  ShieldAlert,
  Activity,
  UserCheck,
  FileSearch,
  Upload,
  ArrowRight,
  Clock,
  Sparkles,
  Server
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';
import { DashboardSummary, DashboardTrends, Alert, Analysis } from '../types';
import { StatCard } from '../components/StatCard';
import { SeverityBadge, StatusBadge } from '../components/SeverityBadge';
import { EmptyState } from '../components/FeedbackStates';

interface DashboardProps {
  summary: DashboardSummary | null;
  trends: DashboardTrends | null;
  recentAlerts: Alert[];
  recentAnalyses: Analysis[];
  onNavigate: (tab: string, alertId?: string) => void;
  onLoadSample: () => void;
  loadingSample: boolean;
}

export const Dashboard: React.FC<DashboardProps> = ({
  summary,
  trends,
  recentAlerts,
  recentAnalyses,
  onNavigate,
  onLoadSample,
  loadingSample
}) => {
  const sevColors: Record<string, string> = {
    Critical: '#ef4444',
    High: '#f59e0b',
    Medium: '#eab308',
    Low: '#3b82f6'
  };

  const hasData = (summary?.total_events || 0) > 0;

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Top Banner / Welcome if empty */}
      {!hasData ? (
        <div className="bg-gradient-to-r from-soc-card to-soc-cardHover border border-soc-border p-6 rounded-2xl relative overflow-hidden">
          <div className="max-w-2xl">
            <div className="inline-flex items-center space-x-2 px-2.5 py-1 rounded-full text-xs font-mono bg-soc-accent/10 text-soc-accent border border-soc-accent/20 mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ready for Threat Ingestion</span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Welcome to Rakshak AI Cyber Defence Intelligence
            </h2>
            <p className="text-sm text-soc-muted mt-2 leading-relaxed">
              Rakshak AI combines deterministic security detection rules, grounded RAG documentation retrieval, and GenAI incident synthesis. Upload your security event CSV logs or instantly initialize with synthetic demo telemetry.
            </p>
            <div className="flex items-center space-x-3 mt-5">
              <button
                onClick={onLoadSample}
                disabled={loadingSample}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-soc-accent text-black hover:bg-soc-accentHover transition shadow-sm flex items-center space-x-2"
              >
                <Server className="w-4 h-4" />
                <span>{loadingSample ? 'Analyzing Sample...' : 'Demo: Ingest Synthetic Dataset'}</span>
              </button>
              <button
                onClick={() => onNavigate('analyze')}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-soc-card border border-soc-border text-white hover:bg-soc-border/50 transition flex items-center space-x-2"
              >
                <Upload className="w-4 h-4 text-soc-muted" />
                <span>Upload Custom CSV</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Events Analyzed"
          value={summary?.total_events?.toLocaleString() || 0}
          subtitle="Processed across ingested logs"
          icon={Activity}
          variant="cyan"
          onClick={() => onNavigate('analyze')}
        />
        <StatCard
          title="Security Alerts Flagged"
          value={summary?.total_alerts || 0}
          subtitle={`${summary?.severity_counts?.critical || 0} Critical, ${summary?.severity_counts?.high || 0} High`}
          icon={ShieldAlert}
          variant="red"
          onClick={() => onNavigate('alerts')}
        />
        <StatCard
          title="Pending Analyst Reviews"
          value={summary?.pending_reviews || 0}
          subtitle="Requires human signoff"
          icon={UserCheck}
          variant="amber"
          onClick={() => onNavigate('alerts')}
        />
        <StatCard
          title="Completed Ingestions"
          value={summary?.total_analyses || 0}
          subtitle="Persistent audit analyses"
          icon={FileSearch}
          variant="emerald"
          onClick={() => onNavigate('reports')}
        />
      </div>

      {/* Charts Section */}
      {hasData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Timeline Chart */}
          <div className="lg:col-span-2 bg-soc-card border border-soc-border rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-white">Event Telemetry & Threat Volume</h3>
                <p className="text-xs text-soc-muted">Chronological event distribution across recent activity</p>
              </div>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-soc-bg border border-soc-border text-soc-muted">
                UTC Timeline
              </span>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends?.timeline || []}>
                  <defs>
                    <linearGradient id="colorEvents" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorAlerts" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.6} />
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="timestamp" stroke="#64748b" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#111726', borderColor: '#1f2a40', borderRadius: '8px' }}
                    labelStyle={{ color: '#f1f5f9', fontSize: '12px' }}
                  />
                  <Area type="monotone" dataKey="events_count" name="Security Events" stroke="#06b6d4" fillOpacity={1} fill="url(#colorEvents)" strokeWidth={2} />
                  <Area type="monotone" dataKey="alerts_count" name="Alerts Fired" stroke="#ef4444" fillOpacity={1} fill="url(#colorAlerts)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Severity Distribution Donut */}
          <div className="bg-soc-card border border-soc-border rounded-xl p-5 flex flex-col">
            <div className="mb-2">
              <h3 className="text-sm font-semibold text-white">Alerts by Severity</h3>
              <p className="text-xs text-soc-muted">Deterministic rule severity classifications</p>
            </div>
            <div className="h-52 flex-1 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={trends?.severities || []}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {(trends?.severities || []).map((entry) => (
                      <Cell key={`cell-${entry.name}`} fill={sevColors[entry.name] || '#8884d8'} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#111726', borderColor: '#1f2a40', borderRadius: '8px' }}
                    itemStyle={{ color: '#f1f5f9', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-soc-border text-xs">
              {(trends?.severities || []).map((s) => (
                <div key={s.name} className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sevColors[s.name] || '#8884d8' }} />
                  <span className="text-soc-muted">{s.name}:</span>
                  <span className="font-mono text-white font-medium">{s.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Secondary Distribution Rows: Top Event Types & Sources */}
      {hasData && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Event Types Bar Chart */}
          <div className="bg-soc-card border border-soc-border rounded-xl p-5">
            <h3 className="text-sm font-semibold text-white mb-1">Telemetry Event Distribution</h3>
            <p className="text-xs text-soc-muted mb-4">Breakdown by observed event types in dataset</p>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trends?.event_types || []} layout="vertical" margin={{ left: 20 }}>
                  <XAxis type="number" stroke="#64748b" fontSize={10} tickLine={false} />
                  <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} width={100} />
                  <Tooltip contentStyle={{ backgroundColor: '#111726', borderColor: '#1f2a40', borderRadius: '8px' }} />
                  <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Source IPs */}
          <div className="bg-soc-card border border-soc-border rounded-xl p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white mb-1">Top Active Source IPs</h3>
              <p className="text-xs text-soc-muted mb-4">Endpoints generating highest event frequency</p>
              <div className="space-y-2.5">
                {(trends?.top_sources || []).map((src, i) => (
                  <div key={src.name} className="flex items-center justify-between p-2 rounded bg-soc-bg border border-soc-border text-xs">
                    <div className="flex items-center space-x-2 font-mono">
                      <span className="text-soc-muted">#{i + 1}</span>
                      <span className="text-white font-semibold">{src.name}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-soc-accent/10 text-soc-accent font-mono font-medium">
                      {src.count} events
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-soc-border text-xs text-soc-muted flex items-center justify-between">
              <span>Automated reputation correlation active</span>
              <button onClick={() => onNavigate('alerts')} className="text-soc-accent hover:underline flex items-center space-x-1">
                <span>View Flagged IPs</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recent Alerts Table Preview */}
      <div className="bg-soc-card border border-soc-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-white">Recent Security Alerts</h3>
            <p className="text-xs text-soc-muted">High-priority detections requiring review</p>
          </div>
          <button
            onClick={() => onNavigate('alerts')}
            className="text-xs text-soc-accent hover:underline flex items-center space-x-1 font-medium"
          >
            <span>View All Alerts ({summary?.total_alerts || 0})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentAlerts.length === 0 ? (
          <EmptyState
            title="No alerts logged"
            description="Upload a security event CSV or click 'Demo: Load Synthetic Logs' to start detection analysis."
            actionText="Demo: Ingest Synthetic Logs"
            onAction={onLoadSample}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-soc-bg text-soc-muted uppercase tracking-wider font-mono border-y border-soc-border">
                <tr>
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Rule ID</th>
                  <th className="py-2.5 px-3">Alert Title</th>
                  <th className="py-2.5 px-3">Source IP / User</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soc-border">
                {recentAlerts.slice(0, 6).map((al) => (
                  <tr key={al.id} className="hover:bg-soc-cardHover transition">
                    <td className="py-3 px-3">
                      <SeverityBadge severity={al.severity} />
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-soc-accent">
                      {al.rule_id}
                    </td>
                    <td className="py-3 px-3 font-medium text-white max-w-xs truncate">
                      {al.title}
                    </td>
                    <td className="py-3 px-3 font-mono text-soc-muted">
                      {al.source_ip || 'N/A'} {al.username ? `(${al.username})` : ''}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={al.status} />
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => onNavigate('alert_detail', al.id)}
                        className="px-2.5 py-1 rounded bg-soc-accent/10 text-soc-accent hover:bg-soc-accent/20 transition font-medium"
                      >
                        Investigate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
