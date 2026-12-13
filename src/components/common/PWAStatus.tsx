import React, { useState } from 'react';
import { Download, RefreshCw, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall, useServiceWorkerUpdate } from '../../hooks/usePWA';
import { Modal } from './Modal';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label="Install My Finance OS App"
        className={`flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[40px] px-3 text-xs font-medium' : 'w-full min-h-[42px] px-3.5 py-2 text-xs font-medium'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Install on iOS</span>
        </button>
        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Install My Finance OS on iPhone or iPad"
          maxWidthClass="max-w-sm"
        >
          <ol className="space-y-3 text-sm text-[var(--text-secondary)] list-decimal pl-5">
            <li>Tap the <strong>Share</strong> icon in the Safari toolbar.</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
            <li>Tap <strong>Add</strong> to launch My Finance OS offline anytime.</li>
          </ol>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="mt-5 w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors"
          >
            Got it
          </button>
        </Modal>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/15 backdrop-blur-md px-3.5 py-2 text-xs font-medium text-amber-500 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode · Local IndexedDB active</span>
    </div>
  );
};

export const SWUpdateBanner: React.FC = () => {
  const { needRefresh, applyUpdate, dismiss } = useServiceWorkerUpdate();
  if (!needRefresh) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-20 lg:bottom-4 right-4 z-50 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-[var(--bg-surface)] px-4 py-3 text-xs shadow-xl"
    >
      <RefreshCw className="w-4 h-4 text-emerald-500 shrink-0" />
      <span className="text-[var(--text-primary)] font-medium">
        A new version of My Finance OS is available.
      </span>
      <button
        type="button"
        onClick={applyUpdate}
        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium whitespace-nowrap shrink-0"
      >
        Update
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss update notification"
        className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
