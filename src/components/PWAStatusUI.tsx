import React from 'react';
import { Download, CheckCircle2, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface PWAInstallButtonProps {
  className?: string;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ className = '', compact = false }) => {
  const { canInstall, isInstalled, install } = usePWAInstall();

  if (isInstalled) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-300 ${className}`}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>{compact ? 'Offline Ready' : 'Installed for Offline Play'}</span>
      </div>
    );
  }

  if (!canInstall) return null;

  return (
    <button
      type="button"
      onClick={() => void install()}
      className={`inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-500/30 active:scale-95 ${className}`}
    >
      <Download className="h-3.5 w-3.5 shrink-0" />
      <span>{compact ? 'Install App' : 'Install Offline App'}</span>
    </button>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="pointer-events-none inline-flex items-center gap-1 rounded-md border border-amber-400/45 bg-amber-950/85 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 shadow-sm backdrop-blur-sm">
      <WifiOff className="h-2.5 w-2.5 text-amber-400" />
      <span>Offline Ready</span>
    </div>
  );
};
