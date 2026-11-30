import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { Dashboard } from './pages/Dashboard';
import { AnalyzeLogs } from './pages/AnalyzeLogs';
import { Alerts } from './pages/Alerts';
import { AlertDetails } from './pages/AlertDetails';
import { KnowledgeAssistant } from './pages/KnowledgeAssistant';
import { Reports } from './pages/Reports';
import { Evaluation } from './pages/Evaluation';
import { Settings } from './pages/Settings';
import { api } from './api/client';
import { HealthStatus, DashboardSummary, DashboardTrends, Alert, Analysis } from './types';

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);

  // Global cached data
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [trends, setTrends] = useState<DashboardTrends | null>(null);
  const [recentAlerts, setRecentAlerts] = useState<Alert[]>([]);
  const [recentAnalyses, setRecentAnalyses] = useState<Analysis[]>([]);
  const [loadingSample, setLoadingSample] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const refreshGlobalData = async () => {
    try {
      const [h, s, t, a, an] = await Promise.all([
        api.getHealth(),
        api.getDashboardSummary(),
        api.getDashboardTrends(),
        api.getAlerts({ page: 1, page_size: 10 }),
        api.getAnalyses(),
      ]);
      setHealth(h);
      setSummary(s);
      setTrends(t);
      setRecentAlerts(a.items);
      setRecentAnalyses(an);
    } catch (err) {
      console.error('Failed refreshing telemetry:', err);
    }
  };

  useEffect(() => {
    refreshGlobalData();
  }, []);

  const handleLoadSample = async () => {
    setLoadingSample(true);
    try {
      const newAnalysis = await api.loadSampleDataset();
      await refreshGlobalData();
      showToast(`Sample dataset ingested: ${newAnalysis.total_events} events, ${newAnalysis.alert_count} alerts flagged.`);
      setCurrentTab('dashboard');
    } catch (err: any) {
      showToast(`Error: ${err.message}`);
    } finally {
      setLoadingSample(false);
    }
  };

  const handleNavigate = (tab: string, alertId?: string) => {
    if (alertId) {
      setSelectedAlertId(alertId);
      setCurrentTab('alert_detail');
    } else {
      setCurrentTab(tab);
    }
  };

  return (
    <div className="flex h-screen bg-soc-bg text-white overflow-hidden font-sans">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-xl bg-soc-card border border-soc-accent/40 shadow-xl text-xs font-mono text-soc-accent flex items-center space-x-2 animate-bounce">
          <span className="w-2 h-2 rounded-full bg-soc-accent animate-ping"></span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Sidebar */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={(tab) => {
          setSelectedAlertId(null);
          setCurrentTab(tab);
        }}
        pendingAlertsCount={summary?.pending_reviews || 0}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <Header
          currentTab={currentTab}
          health={health}
          onLoadSample={handleLoadSample}
          loadingSample={loadingSample}
        />

        <main className="flex-1 overflow-y-auto">
          {currentTab === 'dashboard' && (
            <Dashboard
              summary={summary}
              trends={trends}
              recentAlerts={recentAlerts}
              recentAnalyses={recentAnalyses}
              onNavigate={handleNavigate}
              onLoadSample={handleLoadSample}
              loadingSample={loadingSample}
            />
          )}

          {currentTab === 'analyze' && (
            <AnalyzeLogs
              onAnalysisComplete={async (analysis) => {
                await refreshGlobalData();
                showToast(`Log analysis complete: ${analysis.alert_count} alerts flagged.`);
              }}
              onNavigateAlerts={() => setCurrentTab('alerts')}
            />
          )}

          {currentTab === 'alerts' && (
            <Alerts
              onSelectAlert={(id) => {
                setSelectedAlertId(id);
                setCurrentTab('alert_detail');
              }}
            />
          )}

          {currentTab === 'alert_detail' && selectedAlertId && (
            <AlertDetails
              alertId={selectedAlertId}
              onBack={() => setCurrentTab('alerts')}
            />
          )}

          {currentTab === 'knowledge' && <KnowledgeAssistant />}

          {currentTab === 'reports' && <Reports />}

          {currentTab === 'evaluation' && <Evaluation />}

          {currentTab === 'settings' && (
            <Settings
              onResetComplete={async () => {
                await refreshGlobalData();
                showToast('Demo data successfully reset.');
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
