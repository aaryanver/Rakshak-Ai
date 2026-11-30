import React from 'react';
import { Severity, AlertStatus } from '../types';

export const SeverityBadge: React.FC<{ severity: Severity | string }> = ({ severity }) => {
  const sevLower = severity.toLowerCase();

  if (sevLower === 'critical') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-red-500/15 text-red-400 border border-red-500/30">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500 mr-1.5 animate-pulse"></span>
        CRITICAL
      </span>
    );
  }
  if (sevLower === 'high') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mr-1.5"></span>
        HIGH
      </span>
    );
  }
  if (sevLower === 'medium') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-yellow-500/15 text-yellow-300 border border-yellow-500/30">
        <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 mr-1.5"></span>
        MEDIUM
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">
      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mr-1.5"></span>
      LOW
    </span>
  );
};

export const StatusBadge: React.FC<{ status: AlertStatus | string }> = ({ status }) => {
  const statLower = status.toLowerCase();

  if (statLower === 'new') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-blue-500/15 text-blue-400 border border-blue-500/30">
        New
      </span>
    );
  }
  if (statLower === 'under review') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30">
        Under Review
      </span>
    );
  }
  if (statLower === 'confirmed suspicious') {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-red-500/15 text-red-400 border border-red-500/30">
        Confirmed Suspicious
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
      False Positive
    </span>
  );
};
