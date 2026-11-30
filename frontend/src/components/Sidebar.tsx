import React from 'react';
import {
  Shield,
  LayoutDashboard,
  UploadCloud,
  ShieldAlert,
  BookOpen,
  FileText,
  Sliders,
  TrendingUp,
  Cpu
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  pendingAlertsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setCurrentTab, pendingAlertsCount = 0 }) => {
  const navItems = [
    { id: 'dashboard', label: 'SOC Dashboard', icon: LayoutDashboard },
    { id: 'analyze', label: 'Analyze Logs', icon: UploadCloud },
    { id: 'alerts', label: 'Alerts & Triage', icon: ShieldAlert, badge: pendingAlertsCount },
    { id: 'knowledge', label: 'Knowledge Assistant', icon: BookOpen },
    { id: 'reports', label: 'Incident Reports', icon: FileText },
    { id: 'evaluation', label: 'Evaluation Metrics', icon: TrendingUp },
    { id: 'settings', label: 'Settings & About', icon: Sliders },
  ];

  return (
    <aside className="w-64 bg-soc-card border-r border-soc-border flex flex-col h-screen select-none shrink-0">
      {/* Brand */}
      <div className="p-5 border-b border-soc-border flex items-center space-x-3">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-soc-accent to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-950/40">
          <Shield className="w-6 h-6 text-black font-bold" />
        </div>
        <div>
          <div className="flex items-center space-x-1.5">
            <span className="font-bold text-lg tracking-wide text-white">RAKSHAK</span>
            <span className="text-xs px-1.5 py-0.5 rounded font-mono bg-soc-accent/15 text-soc-accent border border-soc-accent/30 font-semibold">AI</span>
          </div>
          <p className="text-[11px] text-soc-muted tracking-tight">Cyber Defence Platform</p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <div className="px-3 py-2 text-[10px] font-bold text-soc-muted uppercase tracking-wider">
          Security Operations
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-soc-accent/15 text-soc-accent border border-soc-accent/30 shadow-sm'
                  : 'text-soc-muted hover:text-white hover:bg-soc-cardHover border border-transparent'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-soc-accent' : 'text-soc-muted'}`} />
                <span>{item.label}</span>
              </div>
              {Boolean(item.badge && item.badge > 0) && (
                <span className="px-1.5 py-0.5 text-xs font-mono rounded-full bg-soc-danger/20 text-soc-danger border border-soc-danger/30 font-semibold">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Node Status */}
      <div className="p-4 border-t border-soc-border bg-soc-bg/40 m-3 rounded-lg border">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-soc-muted flex items-center space-x-1.5">
            <Cpu className="w-3.5 h-3.5 text-soc-accent" />
            <span>Node Status</span>
          </span>
          <span className="flex items-center space-x-1">
            <span className="w-2 h-2 rounded-full bg-soc-success animate-pulse"></span>
            <span className="text-soc-success font-mono font-medium text-[11px]">ACTIVE</span>
          </span>
        </div>
        <div className="text-[11px] text-soc-muted/90 flex justify-between">
          <span>Engine:</span>
          <span className="font-mono text-white">v1.0.0-PROD</span>
        </div>
      </div>
    </aside>
  );
};
