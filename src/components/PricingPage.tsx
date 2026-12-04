import React, { useState, useEffect } from 'react';
import {
  Check,
  Crown,
  ExternalLink,
  Key,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Calendar,
  BookOpen,
} from 'lucide-react';
import {
  getLicenseInfo,
  onLicenseChange,
  getFreeUsageStats,
  onUsageChange,
  getNextMonthResetLabel,
  verifyAndActivateLicenseAsync,
  deactivateLicense,
  GUMROAD_CHECKOUT_URL,
} from '../utils/licenseManager';

interface PricingPageProps {
  onStartCreating: () => void;
  onOpenPdfModal?: () => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({
  onStartCreating,
  onOpenPdfModal,
}) => {
  const [license, setLicense] = useState(() => getLicenseInfo());
  const [usage, setUsage] = useState(() => getFreeUsageStats());
  const [inputKey, setInputKey] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const unsubLic = onLicenseChange((info) => setLicense(info));
    const unsubUsage = onUsageChange((stats) => setUsage(stats));
    return () => {
      unsubLic();
      unsubUsage();
    };
  }, []);

  const isPro = license.tier === 'pro';
  const resetLabel = getNextMonthResetLabel();

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputKey.trim()) {
      setStatusMessage({ text: 'Please paste your Gumroad license key.', isError: true });
      return;
    }
    setIsSubmitting(true);
    setStatusMessage(null);
    const res = await verifyAndActivateLicenseAsync(inputKey);
    setIsSubmitting(false);

    if (res.success && res.info) {
      setLicense(res.info);
      setInputKey('');
      setStatusMessage({ text: res.message, isError: false });
    } else {
      setStatusMessage({ text: res.message, isError: true });
    }
  };

  const handleDeactivate = () => {
    deactivateLicense();
    setLicense(getLicenseInfo());
    setStatusMessage({ text: 'Returned to Free Monthly plan.', isError: false });
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#F8FAFC] text-slate-900 pb-24 md:pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
        {/* Clean Editorial Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-semibold tracking-wide text-emerald-700">
            Simple Lifetime Licensing
          </p>
          <h1
            className="font-extrabold text-slate-950 tracking-tight leading-tight"
            style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.75rem)', textWrap: 'balance' } as React.CSSProperties}
          >
            Pay Once. Own Your 3D Publishing Studio Forever.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Create 1 free 3D book every month, or unlock unlimited books, 150-page PDFs, and white-label exports with a single one-time key.
          </p>
        </div>

        {/* Current Plan & Monthly Allowance Strip */}
        <div className="rounded-2xl bg-white p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {isPro ? (
            <>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-950">{license.planName} Active</p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    Key: {license.key || 'PRO-ACTIVE'} · Unlimited Books &amp; Exports
                  </p>
                </div>
              </div>
              <button
                onClick={handleDeactivate}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-center"
              >
                Deactivate Key
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-950">Free Monthly Plan Active</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    This month: {usage.booksCreatedCount}/{usage.maxFreeBooksPerMonth} Book ·{' '}
                    {usage.pdfImportsCount}/{usage.maxFreePdfImports} PDF Import ·{' '}
                    {usage.exportsCount}/{usage.maxFreeExports} Export
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                Resets {resetLabel}
              </span>
            </>
          )}
        </div>

        {/* 3-Tier Clean Flutter-Style Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {/* Tier 1: Free Monthly */}
          <div className="rounded-3xl bg-white p-6 sm:p-7 shadow-xs flex flex-col justify-between">
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold text-slate-500">Free Starter</p>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold text-slate-950 tabular-nums">$0</span>
                  <span className="text-xs text-slate-500">/ month</span>
                </div>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Try the full 3D engine with 1 new book every month.
                </p>
              </div>

              <ul className="space-y-3 text-xs sm:text-sm text-slate-700 pt-4 border-t border-slate-100">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>1 Free 3D Book per Month</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>1 PDF Import / Month (up to 15 pages)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>1 Book Export / Month (.HTML or .PDF)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Embed Code &amp; Printable QR</span>
                </li>
                <li className="flex items-center gap-2.5 text-slate-400 text-xs">
                  <span>Includes FlipApp 3D badge</span>
                </li>
              </ul>
            </div>

            <button
              onClick={onStartCreating}
              className="mt-8 w-full py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              Start Free in Studio
            </button>
          </div>

          {/* Tier 2: Pro Creator Lifetime */}
          <div className="rounded-3xl bg-slate-950 text-white p-6 sm:p-7 shadow-xl flex flex-col justify-between relative">
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-emerald-400">Pro Creator Lifetime</p>
                <span className="text-[11px] font-bold text-amber-300">Most Popular</span>
              </div>

              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-white tabular-nums">$19</span>
                  <span className="text-sm text-slate-500 line-through tabular-nums">$29</span>
                  <span className="text-xs text-slate-400">one-time</span>
                </div>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  For authors, creators &amp; businesses publishing regularly.
                </p>
              </div>

              <ul className="space-y-3 text-xs sm:text-sm text-slate-200 pt-4 border-t border-slate-800">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Unlimited Books &amp; Templates</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Unlimited PDFs (up to 150 pages each)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Unlimited Offline .HTML &amp; Vector .PDF</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>100% White-Label (Zero Watermark)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Custom Brand Logo &amp; Website Link</span>
                </li>
              </ul>
            </div>

            <a
              href={GUMROAD_CHECKOUT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Crown className="w-4 h-4" />
              <span>Get Pro Lifetime ($19)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Tier 3: Agency Commercial */}
          <div className="rounded-3xl bg-white p-6 sm:p-7 shadow-xs flex flex-col justify-between">
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold text-amber-700">Agency Commercial</p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-slate-950 tabular-nums">$49</span>
                  <span className="text-xs text-slate-500">one-time</span>
                </div>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                  Deliver custom 3D flipbooks and QR menus to unlimited clients.
                </p>
              </div>

              <ul className="space-y-3 text-xs sm:text-sm text-slate-700 pt-4 border-t border-slate-100">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Everything in Pro Creator</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Full Client Commercial Rights</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Client Custom Logo &amp; Domain Link</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Activate on up to 5 Team Devices</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Lifetime Engine Updates</span>
                </li>
              </ul>
            </div>

            <a
              href={GUMROAD_CHECKOUT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 w-full py-3 px-4 rounded-2xl bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Get Agency License ($49)</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Inline License Activation Card */}
        {!isPro && (
          <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                  <Key className="w-4 h-4" />
                  <span>Instant Activation</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-950">
                  Already bought a Gumroad key?
                </h2>
                <p className="text-xs sm:text-sm text-slate-600">
                  Paste your 36-character Gumroad license key to unlock Pro instantly on this browser.
                </p>
              </div>

              <form onSubmit={handleActivate} className="lg:col-span-7 space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={inputKey}
                    onChange={(e) => setInputKey(e.target.value)}
                    placeholder="Paste your Gumroad license key..."
                    className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-3 rounded-2xl bg-slate-950 hover:bg-emerald-900 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    {isSubmitting ? 'Verifying...' : 'Activate Key'}
                  </button>
                </div>

                {statusMessage && (
                  <div
                    className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-xl ${
                      statusMessage.isError
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {statusMessage.isError ? (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>{statusMessage.text}</span>
                  </div>
                )}
              </form>
            </div>
          </div>
        )}

        {/* Why FlipApp Comparison Table (Clean & Minimal) */}
        <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-950">
                Why pay once instead of monthly?
              </h3>
              <p className="text-xs text-slate-500">
                Compare FlipApp 3D against cloud flipbook subscriptions.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
              <ShieldCheck className="w-4 h-4" />
              <span>100% Local Privacy</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 text-xs">
                  <th className="py-3 pr-4 font-semibold">Feature</th>
                  <th className="py-3 px-4 font-bold text-emerald-800">FlipApp 3D</th>
                  <th className="py-3 pl-4 font-semibold">Cloud SaaS (Issuu / Flipsnack)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3.5 pr-4 font-medium text-slate-900">Cost</td>
                  <td className="py-3.5 px-4 font-bold text-emerald-700 tabular-nums">
                    $0/mo or $19 Once
                  </td>
                  <td className="py-3.5 pl-4 text-slate-500 tabular-nums">$288 – $1,150 / year</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-medium text-slate-900">Hosting &amp; Ownership</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    Self-Contained .HTML File
                  </td>
                  <td className="py-3.5 pl-4 text-slate-500">Locked behind active subscription</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-medium text-slate-900">Document Privacy</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    100% Local Browser Sandbox
                  </td>
                  <td className="py-3.5 pl-4 text-slate-500">Uploaded to external servers</td>
                </tr>
              </tbody>
            </table>
          </div>

          {onOpenPdfModal && (
            <div className="pt-2 flex justify-end">
              <button
                onClick={onOpenPdfModal}
                className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Try converting 1 PDF free this month</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
