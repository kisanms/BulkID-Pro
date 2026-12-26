import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  RefreshCw,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
  Store,
  Calendar,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

function formatExpiryInfo(expiresAt, plan, isActive) {
  const planLower = String(plan || '').toLowerCase();
  if (!expiresAt) {
    if (planLower.includes('lifetime')) {
      return { text: 'Lifetime (Never Expires)', tone: 'text-emerald-700' };
    }
    return {
      text: isActive ? 'Active (Click Check License to sync date)' : 'Not Activated',
      tone: 'text-slate-600',
    };
  }

  const date = new Date(expiresAt);
  if (Number.isNaN(date.getTime())) {
    return { text: String(expiresAt), tone: 'text-slate-800' };
  }

  const formatted = date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const diffDays = Math.ceil((date.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) {
    return { text: `${formatted} (Expired)`, tone: 'text-rose-700 font-bold' };
  }
  if (diffDays <= 15) {
    return { text: `${formatted} (${diffDays} days left)`, tone: 'text-amber-700 font-bold' };
  }
  return { text: `${formatted} (${diffDays} days left)`, tone: 'text-emerald-700 font-bold' };
}

export default function LicenseSettingsModal({
  isOpen,
  license,
  onClose,
  onCheckStatus,
  onOpenActivation,
  onDeactivate,
}) {
  // 0 = closed, 1 = ask reason, 2 = type "deactivate account"
  const [deactivateStep, setDeactivateStep] = useState(0);
  const [reason, setReason] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setDeactivateStep(0);
      setReason('');
      setConfirmText('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isActive = license?.status === 'active';
  const reg = license?.registration || null;
  const expiry = formatExpiryInfo(license?.expiresAt, license?.plan, isActive);
  const isConfirmPhraseValid = confirmText.trim().toLowerCase() === 'deactivate account';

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
    if (!isConfirmPhraseValid) return;
    setBusy(true);
    try {
      await onDeactivate(reason.trim());
      setDeactivateStep(0);
      setReason('');
      setConfirmText('');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const resetDeactivate = () => {
    setDeactivateStep(0);
    setReason('');
    setConfirmText('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-slate-300 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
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

        {/* Scrollable Content */}
        <div className="p-5 space-y-3.5 overflow-y-auto">
          {/* Shop Details Section */}
          <div className="bg-slate-50 border border-slate-300 rounded-xl p-3.5 text-xs space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1.5 mb-1">
              <Store className="w-3.5 h-3.5 text-blue-600" />
              Shop Details
            </div>
            {reg ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Shop Name</span>
                  <span className="text-slate-900 font-bold text-right truncate">
                    {reg.shopName || '-'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Owner Name</span>
                  <span className="text-slate-800 font-semibold text-right truncate">
                    {reg.ownerName || '-'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">Mobile</span>
                  <span className="text-slate-800 font-semibold">{reg.mobile || '-'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-600">City</span>
                  <span className="text-slate-800 font-semibold">{reg.city || '-'}</span>
                </div>
                {reg.gstNumber && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600">GST No.</span>
                    <span className="text-slate-800 font-mono text-[11px]">{reg.gstNumber}</span>
                  </div>
                )}
              </>
            ) : (
              <div className="text-slate-500 text-[11px]">
                No shop registered yet. Activate license to add shop details.
              </div>
            )}
          </div>

          {/* License & Plan Expiry Section */}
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
                {isActive
                  ? 'Pro Active'
                  : license?.status === 'demo'
                  ? 'Demo Mode'
                  : license?.status}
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
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-600 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                Plan Expires On
              </span>
              <span className={`text-right ${expiry.tone}`}>{expiry.text}</span>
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
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Sync / Activate Buttons */}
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

          {/* Double-Confirm Deactivate Account Flow */}
          <div className="pt-3 border-t border-slate-200">
            {deactivateStep === 0 && (
              <button
                onClick={() => setDeactivateStep(1)}
                className="w-full py-2 px-3 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Account / Deactivate License
              </button>
            )}

            {/* Step 1 of 2: Ask Reason */}
            {deactivateStep === 1 && (
              <div className="bg-rose-50 border border-rose-300 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Step 1 of 2: Deactivate Reason
                  </div>
                </div>
                <p className="text-[11px] text-rose-700">
                  Kripya license band karne ki wajah batayein:
                </p>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Changing PC, Shop closed..."
                  className="w-full bg-white border border-rose-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-rose-500"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => setDeactivateStep(2)}
                    disabled={!reason.trim()}
                    className="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-1"
                  >
                    Next Confirm
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={resetDeactivate}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-300"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Step 2 of 2: Type "deactivate account" */}
            {deactivateStep === 2 && (
              <div className="bg-rose-50 border border-rose-400 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Step 2 of 2: Final Confirmation
                </div>
                <div className="text-[11px] text-rose-800 bg-white/80 border border-rose-200 rounded-lg px-2.5 py-1.5">
                  Reason: <strong>{reason}</strong>
                </div>
                <p className="text-[11px] text-rose-700">
                  Confirm karne ke liye niche{' '}
                  <code className="font-mono font-bold bg-rose-100 px-1 py-0.5 rounded">
                    deactivate account
                  </code>{' '}
                  likhein:
                </p>
                <input
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type: deactivate account"
                  autoFocus
                  className="w-full bg-white border border-rose-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-rose-600"
                />
                <div className="flex gap-2">
                  <button
                    onClick={handleDeactivate}
                    disabled={!isConfirmPhraseValid || busy}
                    className="flex-1 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold"
                  >
                    {busy ? 'Deactivating...' : 'Confirm Deactivate Account'}
                  </button>
                  <button
                    onClick={() => {
                      setConfirmText('');
                      setDeactivateStep(1);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-300 flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    Back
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
