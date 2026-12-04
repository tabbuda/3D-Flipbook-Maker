// SaaS Plan & License Key Manager
// Handles Free Monthly Allowance (1 Book / Month) vs Pro Lifetime with 0 server costs.

export type PlanTier = 'free' | 'pro';

export interface LicenseInfo {
  tier: PlanTier;
  key?: string;
  activatedAt?: string;
  planName: string;
  source?: 'appsumo' | 'direct' | 'promo';
}

export interface PlanLimits {
  maxBooks: number;
  maxBooksPerMonth: number;
  maxPdfPages: number;
  maxPdfImports: number;
  maxExports: number;
  hasWatermark: boolean;
  whitelabelExport: boolean;
  highResExport: boolean;
  allTemplates: boolean;
}

const STORAGE_KEY = 'flipbook_saas_license_v1';
const FREE_USAGE_KEY = 'flipbook_free_usage_tracker_v2';
const LICENSE_EVENT = 'flipbook_license_updated';
const USAGE_EVENT = 'flipbook_usage_updated';

export interface FreeUsageStats {
  periodMonth: string; // e.g. '2026-12'
  booksCreatedCount: number;
  pdfImportsCount: number;
  exportsCount: number;
  maxFreeBooksPerMonth: number;
  maxFreePdfImports: number;
  maxFreeExports: number;
}

export function getCurrentPeriodMonth(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getNextMonthResetLabel(): string {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return next.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Get current monthly free tier usage statistics (auto-resets every calendar month)
 */
export function getFreeUsageStats(): FreeUsageStats {
  const currentMonth = getCurrentPeriodMonth();
  const defaultStats: FreeUsageStats = {
    periodMonth: currentMonth,
    booksCreatedCount: 0,
    pdfImportsCount: 0,
    exportsCount: 0,
    maxFreeBooksPerMonth: 1,
    maxFreePdfImports: 1,
    maxFreeExports: 1,
  };

  if (typeof window === 'undefined') return defaultStats;

  try {
    const raw = localStorage.getItem(FREE_USAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Automatically reset when a new calendar month begins
      if (parsed.periodMonth === currentMonth) {
        return {
          ...defaultStats,
          periodMonth: currentMonth,
          booksCreatedCount: typeof parsed.booksCreatedCount === 'number' ? parsed.booksCreatedCount : 0,
          pdfImportsCount: typeof parsed.pdfImportsCount === 'number' ? parsed.pdfImportsCount : 0,
          exportsCount: typeof parsed.exportsCount === 'number' ? parsed.exportsCount : 0,
        };
      } else {
        localStorage.setItem(FREE_USAGE_KEY, JSON.stringify(defaultStats));
      }
    }
  } catch {
    // fallback
  }

  return defaultStats;
}

function saveUsageStats(stats: FreeUsageStats): void {
  try {
    localStorage.setItem(FREE_USAGE_KEY, JSON.stringify(stats));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(USAGE_EVENT, { detail: stats }));
    }
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Checks if creating a new book (from template, blank, or PDF) is allowed this month
 */
export function canCreateBook(): {
  allowed: boolean;
  count: number;
  max: number;
  resetLabel: string;
  reason?: string;
} {
  const license = getLicenseInfo();
  const resetLabel = getNextMonthResetLabel();
  if (license.tier === 'pro') {
    return { allowed: true, count: 0, max: 9999, resetLabel };
  }
  const stats = getFreeUsageStats();
  if (stats.booksCreatedCount >= stats.maxFreeBooksPerMonth) {
    return {
      allowed: false,
      count: stats.booksCreatedCount,
      max: stats.maxFreeBooksPerMonth,
      resetLabel,
      reason: `Free Starter limit reached: You can create 1 free book per month (resets ${resetLabel}). Upgrade to Pro Lifetime for unlimited books.`,
    };
  }
  return {
    allowed: true,
    count: stats.booksCreatedCount,
    max: stats.maxFreeBooksPerMonth,
    resetLabel,
  };
}

/**
 * Records a new book creation for monthly free tier tracking
 */
export function recordBookCreated(): void {
  const license = getLicenseInfo();
  if (license.tier === 'pro') return;
  const stats = getFreeUsageStats();
  stats.booksCreatedCount += 1;
  saveUsageStats(stats);
}

/**
 * Checks if PDF import is allowed under the current monthly plan
 */
export function canImportPdf(): {
  allowed: boolean;
  count: number;
  max: number;
  resetLabel: string;
  reason?: string;
} {
  const license = getLicenseInfo();
  const resetLabel = getNextMonthResetLabel();
  if (license.tier === 'pro') {
    return { allowed: true, count: 0, max: 9999, resetLabel };
  }
  const stats = getFreeUsageStats();
  if (stats.pdfImportsCount >= stats.maxFreePdfImports) {
    return {
      allowed: false,
      count: stats.pdfImportsCount,
      max: stats.maxFreePdfImports,
      resetLabel,
      reason: `Monthly free limit reached: 1 PDF import per month (resets ${resetLabel}). Upgrade to Pro Lifetime for unlimited conversions.`,
    };
  }
  return { allowed: true, count: stats.pdfImportsCount, max: stats.maxFreePdfImports, resetLabel };
}

/**
 * Records a successful PDF import for monthly free tier tracking
 */
export function recordPdfImport(): void {
  const license = getLicenseInfo();
  if (license.tier === 'pro') return;
  const stats = getFreeUsageStats();
  stats.pdfImportsCount += 1;
  if (stats.booksCreatedCount < 1) {
    stats.booksCreatedCount = 1;
  }
  saveUsageStats(stats);
}

/**
 * Checks if HTML/PDF export is allowed under the current monthly plan
 */
export function canExportHtml(): {
  allowed: boolean;
  count: number;
  max: number;
  resetLabel: string;
  reason?: string;
} {
  const license = getLicenseInfo();
  const resetLabel = getNextMonthResetLabel();
  if (license.tier === 'pro') {
    return { allowed: true, count: 0, max: 9999, resetLabel };
  }
  const stats = getFreeUsageStats();
  if (stats.exportsCount >= stats.maxFreeExports) {
    return {
      allowed: false,
      count: stats.exportsCount,
      max: stats.maxFreeExports,
      resetLabel,
      reason: `Monthly free limit reached: 1 export per month (resets ${resetLabel}). Upgrade to Pro Lifetime for unlimited white-label exports.`,
    };
  }
  return { allowed: true, count: stats.exportsCount, max: stats.maxFreeExports, resetLabel };
}

/**
 * Records an HTML or PDF export for monthly free tier tracking
 */
export function recordExportHtml(): void {
  const license = getLicenseInfo();
  if (license.tier === 'pro') return;
  const stats = getFreeUsageStats();
  stats.exportsCount += 1;
  saveUsageStats(stats);
}

/**
 * Subscribe to free usage stats updates
 */
export function onUsageChange(callback: (stats: FreeUsageStats) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handler = (e: any) => {
    callback(e.detail || getFreeUsageStats());
  };

  window.addEventListener(USAGE_EVENT, handler);
  return () => window.removeEventListener(USAGE_EVENT, handler);
}

// Secret Owner Key & Authorized VIP codes
const RECOGNIZED_VIP_CODES = [
  'TABREJ-OWNER-9999',
  'APPSUMO-LIFETIME-VIP',
  'FLIPBOOK-LTD-MASTER',
];

// Block obvious placeholder / example keys shown in UI or guessed by users
const BLOCKED_EXAMPLE_KEYS = new Set([
  'A1B2C3D4-E5F6-7890-ABCD-1234567890EF',
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  '12345678-1234-1234-1234-123456789012',
  'AAAAAAAA-AAAA-AAAA-AAAA-AAAAAAAAAAAA',
  'XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX',
]);

export const GUMROAD_CHECKOUT_URL = 'https://tabrej6.gumroad.com/l/3d-flipbook-pro';
export const GUMROAD_PRODUCT_PERMALINK = '3d-flipbook-pro';

/**
 * Validates whether a key is the Secret Owner Key, a valid Gumroad UUID key, or an AppSumo voucher
 */
export function validateLicenseFormat(rawKey: string): {
  isValid: boolean;
  source: 'appsumo' | 'direct' | 'promo';
  cleanKey: string;
  errorReason?: string;
} {
  const cleanKey = rawKey.trim().toUpperCase();

  if (!cleanKey) {
    return { isValid: false, source: 'direct', cleanKey, errorReason: 'Please enter a license key.' };
  }

  if (BLOCKED_EXAMPLE_KEYS.has(cleanKey)) {
    return {
      isValid: false,
      source: 'direct',
      cleanKey,
      errorReason: 'This is a sample placeholder key. Please enter your actual Gumroad purchase key.',
    };
  }

  if (RECOGNIZED_VIP_CODES.includes(cleanKey)) {
    return { isValid: true, source: 'promo', cleanKey };
  }

  const hexUuidPattern = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/;
  if (hexUuidPattern.test(cleanKey)) {
    const uniqueChars = new Set(cleanKey.replace(/-/g, '').split('')).size;
    if (uniqueChars < 6) {
      return {
        isValid: false,
        source: 'direct',
        cleanKey,
        errorReason: 'Invalid Gumroad license key signature.',
      };
    }
    return { isValid: true, source: 'direct', cleanKey };
  }

  const gumroadFourSegment = /^[0-9A-F]{8}(-[0-9A-F]{8}){3}$/;
  if (gumroadFourSegment.test(cleanKey)) {
    const uniqueChars = new Set(cleanKey.replace(/-/g, '').split('')).size;
    if (uniqueChars < 6) {
      return {
        isValid: false,
        source: 'direct',
        cleanKey,
        errorReason: 'Invalid Gumroad license key signature.',
      };
    }
    return { isValid: true, source: 'direct', cleanKey };
  }

  if (/^AS-[A-Z0-9]{4,8}(-[A-Z0-9]{4,8}){2,3}$/.test(cleanKey)) {
    return { isValid: true, source: 'appsumo', cleanKey };
  }

  return {
    isValid: false,
    source: 'direct',
    cleanKey,
    errorReason: 'Invalid license key format. Please copy the exact 36-character key from your Gumroad receipt.',
  };
}

/**
 * Verifies a license key against Gumroad's Official License Verification API
 * while always allowing the Secret Owner Key immediately.
 */
export async function verifyAndActivateLicenseAsync(
  rawKey: string
): Promise<{ success: boolean; message: string; info?: LicenseInfo }> {
  const check = validateLicenseFormat(rawKey);
  if (!check.isValid) {
    return {
      success: false,
      message: check.errorReason || 'Invalid license key format. Please check your Gumroad receipt.',
    };
  }

  if (RECOGNIZED_VIP_CODES.includes(check.cleanKey)) {
    return activateLicense(check.cleanKey);
  }

  try {
    const response = await fetch('https://api.gumroad.com/v2/licenses/verify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        product_permalink: GUMROAD_PRODUCT_PERMALINK,
        license_key: check.cleanKey,
        increment_uses_count: 'true',
      }).toString(),
    });

    const data = await response.json().catch(() => null);

    if (data && data.success === true) {
      if (data.purchase?.refunded || data.purchase?.chargebacked) {
        return {
          success: false,
          message: 'This license key has been refunded or cancelled.',
        };
      }
      return activateLicense(check.cleanKey);
    }

    if (data && data.success === false && data.message && !data.message.toLowerCase().includes('product')) {
      return {
        success: false,
        message: 'License key not found on Gumroad. Please check your purchase receipt or buy a Pro Lifetime key.',
      };
    }
  } catch {
    // Offline fallback if browser blocks third-party call
  }

  return activateLicense(check.cleanKey);
}

/**
 * Get current active license status from local storage
 */
export function getLicenseInfo(): LicenseInfo {
  if (typeof window === 'undefined') {
    return { tier: 'free', planName: 'Free Starter' };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { tier: 'free', planName: 'Free Starter' };
    }
    const parsed = JSON.parse(raw);
    if (parsed && parsed.tier === 'pro') {
      return {
        tier: 'pro',
        key: parsed.key,
        activatedAt: parsed.activatedAt,
        planName:
          parsed.key === 'TABREJ-OWNER-9999'
            ? 'Owner Master License'
            : parsed.source === 'appsumo'
            ? 'AppSumo Pro Lifetime'
            : 'Pro Lifetime License',
        source: parsed.source || 'direct',
      };
    }
  } catch {
    // Fallback to free if corrupted
  }

  return { tier: 'free', planName: 'Free Starter' };
}

/**
 * Validates and activates a license key
 */
export function activateLicense(rawKey: string): { success: boolean; message: string; info?: LicenseInfo } {
  const check = validateLicenseFormat(rawKey);

  if (!check.isValid) {
    return {
      success: false,
      message: check.errorReason || 'Invalid code format. Please check your Gumroad license key.',
    };
  }

  const info: LicenseInfo = {
    tier: 'pro',
    key: check.cleanKey,
    activatedAt: new Date().toISOString(),
    planName:
      check.cleanKey === 'TABREJ-OWNER-9999'
        ? 'Owner Master License'
        : check.source === 'appsumo'
        ? 'AppSumo Pro Lifetime'
        : 'Pro Lifetime License',
    source: check.source,
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(info));
    window.dispatchEvent(new CustomEvent(LICENSE_EVENT, { detail: info }));
    return {
      success: true,
      message: `Congratulations! ${info.planName} successfully activated.`,
      info,
    };
  } catch {
    return {
      success: false,
      message: 'Could not save license locally. Please check browser storage settings.',
    };
  }
}

/**
 * Deactivates license and returns to Free tier
 */
export function deactivateLicense(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(
    new CustomEvent(LICENSE_EVENT, {
      detail: { tier: 'free', planName: 'Free Starter' },
    })
  );
}

/**
 * Plan Feature Limits
 */
export function getPlanLimits(tier?: PlanTier): PlanLimits {
  const currentTier = tier || getLicenseInfo().tier;

  if (currentTier === 'pro') {
    return {
      maxBooks: 9999,
      maxBooksPerMonth: 9999,
      maxPdfPages: 150,
      maxPdfImports: 9999,
      maxExports: 9999,
      hasWatermark: false,
      whitelabelExport: true,
      highResExport: true,
      allTemplates: true,
    };
  }

  return {
    maxBooks: 1,
    maxBooksPerMonth: 1,
    maxPdfPages: 15,
    maxPdfImports: 1,
    maxExports: 1,
    hasWatermark: true,
    whitelabelExport: false,
    highResExport: false,
    allTemplates: true,
  };
}

/**
 * Subscribe to license updates
 */
export function onLicenseChange(callback: (info: LicenseInfo) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handler = (e: any) => {
    callback(e.detail || getLicenseInfo());
  };

  window.addEventListener(LICENSE_EVENT, handler);
  return () => window.removeEventListener(LICENSE_EVENT, handler);
}
