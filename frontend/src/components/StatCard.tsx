import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  variant?: 'cyan' | 'red' | 'amber' | 'emerald' | 'blue';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'cyan',
  onClick
}) => {
  const colorMap = {
    cyan: {
      border: 'border-cyan-500/20 hover:border-cyan-500/40',
      bgIcon: 'bg-cyan-500/15 text-cyan-400',
      glow: 'group-hover:shadow-cyan-950/30'
    },
    red: {
      border: 'border-red-500/20 hover:border-red-500/40',
      bgIcon: 'bg-red-500/15 text-red-400',
      glow: 'group-hover:shadow-red-950/30'
    },
    amber: {
      border: 'border-amber-500/20 hover:border-amber-500/40',
      bgIcon: 'bg-amber-500/15 text-amber-400',
      glow: 'group-hover:shadow-amber-950/30'
    },
    emerald: {
      border: 'border-emerald-500/20 hover:border-emerald-500/40',
      bgIcon: 'bg-emerald-500/15 text-emerald-400',
      glow: 'group-hover:shadow-emerald-950/30'
    },
    blue: {
      border: 'border-blue-500/20 hover:border-blue-500/40',
      bgIcon: 'bg-blue-500/15 text-blue-400',
      glow: 'group-hover:shadow-blue-950/30'
    }
  };

  const style = colorMap[variant];

  return (
    <div
      onClick={onClick}
      className={`group bg-soc-card border rounded-xl p-5 transition-all duration-200 shadow-sm ${style.border} ${
        onClick ? 'cursor-pointer hover:-translate-y-0.5' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-soc-muted uppercase tracking-wider">{title}</p>
          <p className="text-2xl font-bold font-mono text-white mt-1.5">{value}</p>
          {subtitle && <p className="text-xs text-soc-muted/80 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-lg ${style.bgIcon} transition group-hover:scale-105`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
