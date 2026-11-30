import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { api } from '../api/client';
import { Alert, Severity, AlertStatus } from '../types';
import { SeverityBadge, StatusBadge } from '../components/SeverityBadge';
import { EmptyState, LoadingState, ErrorMessage } from '../components/FeedbackStates';

interface AlertsProps {
  onSelectAlert: (alertId: string) => void;
}

export const Alerts: React.FC<AlertsProps> = ({ onSelectAlert }) => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ruleFilter, setRuleFilter] = useState('all');

  // Quick Status Edit Modal State
  const [editingAlert, setEditingAlert] = useState<Alert | null>(null);
  const [newStatus, setNewStatus] = useState<AlertStatus>('Under Review');
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchAlerts = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAlerts({
        page,
        page_size: pageSize,
        severity: severityFilter,
        status: statusFilter,
        rule_id: ruleFilter,
        search: search.trim() || undefined,
      });
      setAlerts(data.items);
      setTotal(data.total);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [page, severityFilter, statusFilter, ruleFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchAlerts();
  };

  const handleStatusUpdate = async () => {
    if (!editingAlert) return;
    setUpdatingStatus(true);
    try {
      await api.updateAlertStatus(
        editingAlert.id,
        newStatus,
        reviewerNotes.trim() || undefined,
        'SOC Analyst'
      );
      setEditingAlert(null);
      setReviewerNotes('');
      fetchAlerts();
    } catch (err: any) {
      alert(`Error updating status: ${err.message}`);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Search & Filter Toolbar */}
      <div className="bg-soc-card border border-soc-border rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          {/* Search Form */}
          <form onSubmit={handleSearchSubmit} className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-soc-muted absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, username, IP, rule..."
              className="w-full bg-soc-bg border border-soc-border rounded-lg pl-9 pr-4 py-2 text-xs text-white placeholder-soc-muted focus:outline-none focus:border-soc-accent font-mono"
            />
          </form>

          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Severity Filter */}
            <select
              value={severityFilter}
              onChange={(e) => { setSeverityFilter(e.target.value); setPage(1); }}
              className="bg-soc-bg border border-soc-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-soc-accent font-medium"
            >
              <option value="all">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="bg-soc-bg border border-soc-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-soc-accent font-medium"
            >
              <option value="all">All Review Statuses</option>
              <option value="New">New</option>
              <option value="Under Review">Under Review</option>
              <option value="Confirmed Suspicious">Confirmed Suspicious</option>
              <option value="False Positive">False Positive</option>
            </select>

            {/* Rule Filter */}
            <select
              value={ruleFilter}
              onChange={(e) => { setRuleFilter(e.target.value); setPage(1); }}
              className="bg-soc-bg border border-soc-border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-soc-accent font-mono"
            >
              <option value="all">All Detection Rules</option>
              <option value="RULE-001">RULE-001 (Failed Logins)</option>
              <option value="RULE-002">RULE-002 (Auth Burst Window)</option>
              <option value="RULE-003">RULE-003 (Privileged Anomaly)</option>
              <option value="RULE-004">RULE-004 (Unusual Port)</option>
              <option value="RULE-005">RULE-005 (Large Transfer)</option>
              <option value="RULE-006">RULE-006 (Multi-IP Account)</option>
            </select>

            <button
              onClick={() => {
                setSearch('');
                setSeverityFilter('all');
                setStatusFilter('all');
                setRuleFilter('all');
                setPage(1);
              }}
              className="p-2 rounded-lg bg-soc-bg border border-soc-border text-soc-muted hover:text-white"
              title="Reset Filters"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Results summary line */}
        <div className="flex items-center justify-between text-xs text-soc-muted pt-2 border-t border-soc-border font-mono">
          <span>Found {total} security alerts matching criteria</span>
          <span>Page {page} of {totalPages}</span>
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={fetchAlerts} />}

      {/* Alerts Table */}
      <div className="bg-soc-card border border-soc-border rounded-xl overflow-hidden">
        {loading ? (
          <LoadingState message="Fetching security alerts from database..." />
        ) : alerts.length === 0 ? (
          <EmptyState
            title="No alerts found"
            description="No security alerts match the selected search and filter criteria. Adjust your filters or analyze new security logs."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-soc-bg text-soc-muted uppercase font-mono tracking-wider border-b border-soc-border">
                <tr>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Rule</th>
                  <th className="py-3 px-4">Alert Title & Observed Evidence</th>
                  <th className="py-3 px-4">Identity / IP</th>
                  <th className="py-3 px-4">Review Status</th>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soc-border">
                {alerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-soc-cardHover/70 transition">
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <SeverityBadge severity={alert.severity} />
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-soc-accent whitespace-nowrap">
                      {alert.rule_id}
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-semibold text-white tracking-tight">{alert.title}</div>
                      <div className="text-[11px] text-soc-muted font-mono mt-0.5 truncate">
                        {alert.observed_value || alert.description}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs whitespace-nowrap">
                      <div className="text-white font-medium">{alert.username || 'System / None'}</div>
                      <div className="text-soc-muted text-[11px]">{alert.source_ip || 'N/A'}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        onClick={() => {
                          setEditingAlert(alert);
                          setNewStatus(alert.status);
                        }}
                        className="hover:opacity-80 transition"
                        title="Click to update status"
                      >
                        <StatusBadge status={alert.status} />
                      </button>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-soc-muted text-[11px] whitespace-nowrap">
                      {new Date(alert.created_at).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => {
                          setEditingAlert(alert);
                          setNewStatus(alert.status);
                        }}
                        className="px-2.5 py-1 rounded bg-soc-bg border border-soc-border hover:bg-soc-border text-soc-muted text-xs font-medium"
                      >
                        Review
                      </button>
                      <button
                        onClick={() => onSelectAlert(alert.id)}
                        className="px-2.5 py-1 rounded bg-soc-accent/15 border border-soc-accent/30 text-soc-accent hover:bg-soc-accent/25 text-xs font-semibold inline-flex items-center space-x-1"
                      >
                        <span>Forensics</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {!loading && alerts.length > 0 && (
          <div className="p-4 border-t border-soc-border flex items-center justify-between text-xs font-mono bg-soc-bg/40">
            <span className="text-soc-muted">
              Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, total)} of {total} alerts
            </span>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded bg-soc-card border border-soc-border text-soc-muted hover:text-white disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 py-1 rounded bg-soc-card border border-soc-border text-white font-semibold">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded bg-soc-card border border-soc-border text-soc-muted hover:text-white disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Status Review Modal */}
      {editingAlert && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-soc-card border border-soc-border rounded-xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-soc-border pb-3">
              <div>
                <span className="text-[10px] font-mono text-soc-accent font-semibold">{editingAlert.rule_id}</span>
                <h3 className="text-sm font-bold text-white mt-0.5">{editingAlert.title}</h3>
              </div>
              <SeverityBadge severity={editingAlert.severity} />
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-soc-muted mb-1 font-semibold">Update Investigation Status:</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as AlertStatus)}
                  className="w-full bg-soc-bg border border-soc-border rounded-lg p-2.5 text-white font-medium focus:border-soc-accent focus:outline-none"
                >
                  <option value="New">New</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Confirmed Suspicious">Confirmed Suspicious</option>
                  <option value="False Positive">False Positive</option>
                </select>
              </div>

              <div>
                <label className="block text-soc-muted mb-1 font-semibold">Analyst Justification & Triage Notes:</label>
                <textarea
                  value={reviewerNotes}
                  onChange={(e) => setReviewerNotes(e.target.value)}
                  placeholder="Record investigation findings (e.g. verified off-hours maintenance, or confirmed adversary password spraying)..."
                  rows={3}
                  className="w-full bg-soc-bg border border-soc-border rounded-lg p-2.5 text-white placeholder-soc-muted/70 focus:border-soc-accent focus:outline-none text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-soc-border">
              <button
                onClick={() => setEditingAlert(null)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-soc-muted hover:text-white bg-soc-bg border border-soc-border"
              >
                Cancel
              </button>
              <button
                onClick={handleStatusUpdate}
                disabled={updatingStatus}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-soc-accent text-black hover:bg-soc-accentHover transition disabled:opacity-50"
              >
                {updatingStatus ? 'Updating...' : 'Save Review Decision'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
