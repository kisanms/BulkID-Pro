import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  RefreshCw,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
} from 'lucide-react';

export default function LicenseSettingsModal({
  isOpen,
  license,
  onClose,
  onCheckStatus,
  onOpenActivation,
  onDeactivate,
}) {
  const [reason, setReason] = useState('');
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const isActive = license?.status === 'active';

  const handleCopy = async () => {
    if (!license?.machineId) return;
    try {
      await navigator.clipboard.writeText(license.machineId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleCheck = async () => {
    setBusy(true);
    try {
      await onCheckStatus();
    } finally {
      setBusy(false);
    }
  };

  const handleDeactivate = async () => {
    setBusy(true);
    try {
      await onDeactivate(reason);
      setConfirmDeactivate(false);
      setReason('');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-slate-300 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            License &amp; Account Settings
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-slate-50 border border-slate-300 rounded-xl p-3.5 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Status</span>
              <span
                className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${
                  isActive
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                }`}
              >
                {isActive ? 'Pro Active' : license?.status === 'demo' ? 'Demo Mode' : license?.status}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Software</span>
              <span className="text-slate-900 font-bold">BulkID Pro</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Plan</span>
              <span className="text-blue-700 font-bold">{license?.plan || 'Demo Mode'}</span>
            </div>
            {isActive && (
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Offline Grace</span>
                <span className="text-emerald-700 font-semibold">
                  {license?.graceDaysLeft ?? 7} din bache hain
                </span>
              </div>
            )}
            <div className="pt-2 border-t border-slate-200">
              <div className="text-[11px] font-semibold text-slate-600 mb-1">Machine ID</div>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-[10px] font-mono text-slate-800 bg-white border border-slate-300 px-2 py-1 rounded truncate">
                  {license?.machineId || '-'}
                </code>
                <button
                  onClick={handleCopy}
                  className="p-1.5 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-300"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleCheck}
              disabled={busy}
              className="flex-1 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
              Check License
            </button>
            {!isActive && (
              <button
                onClick={() => {
                  onClose();
                  onOpenActivation();
                }}
                className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                Activate Full License
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200">
            {!confirmDeactivate ? (
              <button
                onClick={() => setConfirmDeactivate(true)}
                className="w-full py-2 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Account / Deactivate License
              </button>
            ) : (
              <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  License band karna chahte hain?
                </div>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Wajah likhein (optional)"
                  className="w-full bg-white border border-rose-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                />
                <div className="flex gap-2">
                  <button
                    onClick={handleDeactivate}
                    disabled={busy}
                    className="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                  >
                    {busy ? 'Band ho raha hai...' : 'Haan, Deactivate Karein'}
                  </button>
                  <button
                    onClick={() => setConfirmDeactivate(false)}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
