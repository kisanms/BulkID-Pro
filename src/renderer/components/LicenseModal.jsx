import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Clock,
  Copy,
  Check,
  RefreshCw,
  AlertTriangle,
  WifiOff,
  X,
} from 'lucide-react';
import appIcon from '../assets/icon.png';

export default function LicenseModal({
  isOpen,
  license,
  onRegister,
  onCheckStatus,
  onTryDemo,
  onClose,
  allowClose = false,
}) {
  const [form, setForm] = useState({
    shopName: '',
    ownerName: '',
    mobile: '',
    city: '',
    gstNumber: '',
    planRequested: 'Yearly',
  });
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [forceForm, setForceForm] = useState(false);

  useEffect(() => {
    if (license?.registration) {
      setForm((prev) => ({ ...prev, ...license.registration }));
    }
  }, [license?.registration]);

  useEffect(() => {
    if (license?.status === 'active') setForceForm(false);
  }, [license?.status]);

  if (!isOpen) return null;

  const status = forceForm ? 'unactivated' : license?.status || 'unactivated';

  const handleCopyId = async () => {
    if (!license?.machineId) return;
    try {
      await navigator.clipboard.writeText(license.machineId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.shopName.trim() || !form.ownerName.trim() || !form.mobile.trim() || !form.city.trim()) {
      setError('Kripya Shop Name, Owner Name, Mobile Number aur City bharein.');
      return;
    }
    setSubmitting(true);
    try {
      await onRegister(form);
      setForceForm(false);
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheck = async () => {
    setError('');
    setChecking(true);
    try {
      await onCheckStatus();
    } catch (err) {
      setError(err.message || 'Status check failed.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white border border-slate-300 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-blue-50 border-b border-blue-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={appIcon}
              alt="BulkID Pro"
              className="w-10 h-10 rounded-xl shadow-sm object-contain"
            />
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                BulkID Pro Activation
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-300">
                  BulkID Pro
                </span>
              </h2>
              <p className="text-[11px] text-slate-600">
                Apni shop ki detail bhar kar license chalu karein
              </p>
            </div>
          </div>
          {allowClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-blue-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-6">
          {(status === 'unactivated' || status === 'demo') && (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Shop Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.shopName}
                    onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                    placeholder="e.g. Sharma Digital Press"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Owner Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    placeholder="e.g. Rajesh Sharma"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mobile Number <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    placeholder="9876543210"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    City <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g. Jaipur"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    GST Number <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={form.gstNumber}
                    onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                    placeholder="Optional"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Plan Chunein <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={form.planRequested}
                    onChange={(e) => setForm({ ...form, planRequested: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-600"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Yearly">Yearly</option>
                    <option value="Lifetime">Lifetime</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Machine ID (Computer ka Unique Number)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={license?.machineId || 'Generating...'}
                    className="flex-1 bg-slate-100 border border-slate-300 rounded-lg px-3 py-1.5 text-[11px] font-mono text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold flex items-center gap-1 border border-slate-300"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              {error && (
                <div className="bg-rose-50 border border-rose-300 rounded-lg px-3 py-2 text-xs text-rose-800 font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold shadow flex items-center justify-center gap-2 transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                {submitting ? 'Bhej rahe hain...' : 'Submit for License Approval'}
              </button>

              <button
                type="button"
                onClick={onTryDemo}
                className="w-full py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-400 text-amber-900 text-xs font-bold transition-colors"
              >
                Try Demo (Max 10 Cards with Watermark)
              </button>
            </form>
          )}

          {status === 'pending' && (
            <div className="text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center">
                <Clock className="w-7 h-7 text-amber-600 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Admin Approval Ka Intezaar Hai
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Aapki request bhej di gayi hai. Approval milte hi software apne-aap chalu ho jayega.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-300 rounded-xl p-3 text-left text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Shop:</span>
                  <span className="text-slate-900 font-bold">
                    {license?.registration?.shopName || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Plan:</span>
                  <span className="text-blue-700 font-bold">
                    {license?.plan || license?.registration?.planRequested || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Machine ID:</span>
                  <span className="text-slate-700 font-mono text-[10px]">
                    {license?.machineId?.slice(0, 18)}...
                  </span>
                </div>
              </div>

              {license?.message && (
                <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-300 rounded-lg px-3 py-2">
                  {license.message}
                </div>
              )}

              <div className="text-[11px] text-slate-500">
                Har 30 second mein apne-aap check ho raha hai...
              </div>

              <div className="space-y-2">
                <button
                  onClick={handleCheck}
                  disabled={checking}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                  {checking ? 'Check ho raha hai...' : 'Check Approval Status'}
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setForceForm(true)}
                    className="py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-300"
                  >
                    Detail Badlein
                  </button>
                  <button
                    onClick={onTryDemo}
                    className="py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold border border-amber-400"
                  >
                    Demo Chalayein
                  </button>
                </div>
              </div>
            </div>
          )}

          {(status === 'blocked' || status === 'expired' || status === 'sync_required') && (
            <div className="text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-rose-100 border border-rose-300 flex items-center justify-center">
                {status === 'sync_required' ? (
                  <WifiOff className="w-7 h-7 text-amber-600" />
                ) : (
                  <AlertTriangle className="w-7 h-7 text-rose-600" />
                )}
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {status === 'sync_required'
                    ? 'Internet Se License Verify Karein'
                    : status === 'expired'
                    ? 'License Khatam Ho Gaya Hai'
                    : 'License Block Kiya Gaya Hai'}
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {license?.message ||
                    (status === 'sync_required'
                      ? '7 din offline use complete ho gaye hain. Internet connect karke verify karein.'
                      : 'Kripya admin se sampark karein ya plan renew karein.')}
                </p>
              </div>
              <button
                onClick={handleCheck}
                disabled={checking}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                {checking ? 'Check ho raha hai...' : 'Check License Now'}
              </button>
              <button
                onClick={() => setForceForm(true)}
                className="w-full py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-300"
              >
                Nayi Request Bhejein
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
