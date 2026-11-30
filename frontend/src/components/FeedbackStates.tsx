import React from 'react';
import { Shield, AlertTriangle, FolderOpen, RefreshCw } from 'lucide-react';

export const LoadingState: React.FC<{ message?: string }> = ({ message = 'Processing security telemetry...' }) => (
  <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
    <div className="relative w-16 h-16 mb-4">
      <div className="absolute inset-0 rounded-full border-2 border-soc-accent/20"></div>
      <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-soc-accent animate-spin"></div>
      <div className="absolute inset-2 rounded-full border border-soc-border flex items-center justify-center">
        <Shield className="w-5 h-5 text-soc-accent/80" />
      </div>
    </div>
    <p className="text-sm font-medium text-white tracking-wide">{message}</p>
    <p className="text-xs text-soc-muted mt-1 font-mono">Running deterministic verification & grounding...</p>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
}> = ({ title, description, actionText, onAction }) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-soc-card/40 border border-soc-border/60 rounded-xl">
    <div className="w-12 h-12 rounded-xl bg-soc-border/50 flex items-center justify-center text-soc-muted mb-4">
      <FolderOpen className="w-6 h-6" />
    </div>
    <h3 className="text-base font-semibold text-white">{title}</h3>
    <p className="text-xs text-soc-muted max-w-md mt-1 mb-5">{description}</p>
    {actionText && onAction && (
      <button
        onClick={onAction}
        className="px-4 py-2 rounded-lg text-xs font-semibold bg-soc-accent text-black hover:bg-soc-accentHover transition shadow-sm"
      >
        {actionText}
      </button>
    )}
  </div>
);

export const ErrorMessage: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start justify-between">
    <div className="flex items-start space-x-3">
      <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
      <div>
        <h4 className="text-sm font-semibold text-red-300">Operational Notice</h4>
        <p className="text-xs text-red-200/80 mt-0.5">{message}</p>
      </div>
    </div>
    {onRetry && (
      <button
        onClick={onRetry}
        className="flex items-center space-x-1.5 px-3 py-1 rounded-md text-xs font-medium bg-red-500/20 text-red-300 hover:bg-red-500/30 transition shrink-0"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Retry</span>
      </button>
    )}
  </div>
);
