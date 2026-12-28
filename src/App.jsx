import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard, FileText, FileCheck, Users, Package, Receipt,
  Wrench, BarChart3, Sparkles, Settings, Menu, X, ChevronRight,
  ChevronLeft, ChevronDown, Plus, Trash2, Printer, Check,
  MessageCircle, CheckCircle2, ArrowRight, Search, LogOut,
  Car, HardHat, Briefcase, ShoppingBag, SprayCan, Laptop,
  Download, Lock, Send, Copy, Archive, RotateCcw, Edit3, AlertTriangle,
  Upload, Mail, Barcode, Building2, Calendar, Clock, Globe, RefreshCw
} from 'lucide-react';

// ============================================================================
// OPTIONAL SUPABASE CLIENT (SAFE FALLBACK TO LOCAL DEMO STATE)
// ============================================================================

const VITE_ENV = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
const SUPABASE_URL =
  VITE_ENV.VITE_SUPABASE_URL ||
  (typeof window !== 'undefined' ? window.__SUPABASE_URL__ || '' : '');
const SUPABASE_ANON_KEY =
  VITE_ENV.VITE_SUPABASE_ANON_KEY ||
  (typeof window !== 'undefined' ? window.__SUPABASE_ANON_KEY__ || '' : '');

const createSupabaseRestClient = (url, anonKey) => {
  if (!url || !anonKey) return null;
  let accessToken = anonKey;
  return {
    setSessionToken(token) {
      accessToken = token || anonKey;
    },
    async authSignIn(email, password) {
      const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error_description || data.msg || 'Sign-in failed');
      accessToken = data.access_token;
      return data;
    },
    async authSignUp(email, password) {
      const res = await fetch(`${url}/auth/v1/signup`, {
        method: 'POST',
        headers: { apikey: anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || 'Sign-up failed');
      return data;
    },
    async select(table) {
      const res = await fetch(`${url}/rest/v1/${table}?select=*`, {
        headers: { apikey: anonKey, Authorization: `Bearer ${accessToken}` },
      });
      if (!res.ok) throw new Error(`Failed loading ${table}`);
      return res.json();
    },
    async upsert(table, row) {
      const res = await fetch(`${url}/rest/v1/${table}`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify(row),
      });
      if (!res.ok) throw new Error(`Failed saving ${table}`);
      return res.json();
    },
  };
};

class PortalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#F3F6F9] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white rounded-2xl border border-rose-200 p-6 space-y-3">
            <h1 className="text-lg font-extrabold text-[#10264B]">Workspace Recovery</h1>
            <p className="text-sm text-slate-600">
              A rendering error occurred ({this.state.error.message || 'unknown'}). Your saved data was not deleted.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-[#10264B] text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// BRAND SYSTEM, ISO 4217 MULTI-CURRENCY & INTEGER-MINOR HELPERS
// ============================================================================

const CURRENCY_CATALOG = {
  ZAR: { symbol: 'R', decimals: 2, locale: 'en-ZA', name: 'South African Rand (ZAR)' },
  USD: { symbol: '$', decimals: 2, locale: 'en-US', name: 'US Dollar (USD)' },
  GBP: { symbol: '£', decimals: 2, locale: 'en-GB', name: 'British Pound (GBP)' },
  EUR: { symbol: '€', decimals: 2, locale: 'de-DE', name: 'Euro (EUR)' },
  CAD: { symbol: 'CA$', decimals: 2, locale: 'en-CA', name: 'Canadian Dollar (CAD)' },
  AUD: { symbol: 'A$', decimals: 2, locale: 'en-AU', name: 'Australian Dollar (AUD)' },
  NZD: { symbol: 'NZ$', decimals: 2, locale: 'en-NZ', name: 'New Zealand Dollar (NZD)' },
  AED: { symbol: 'AED', decimals: 2, locale: 'en-AE', name: 'UAE Dirham (AED)' },
  BWP: { symbol: 'P', decimals: 2, locale: 'en-BW', name: 'Botswana Pula (BWP)' },
  NAD: { symbol: 'N$', decimals: 2, locale: 'en-NA', name: 'Namibian Dollar (NAD)' },
  KES: { symbol: 'KSh', decimals: 2, locale: 'en-KE', name: 'Kenyan Shilling (KES)' },
  NGN: { symbol: '₦', decimals: 2, locale: 'en-NG', name: 'Nigerian Naira (NGN)' },
  GHS: { symbol: 'GH₵', decimals: 2, locale: 'en-GH', name: 'Ghanaian Cedi (GHS)' },
  INR: { symbol: '₹', decimals: 2, locale: 'en-IN', name: 'Indian Rupee (INR)' },
  CHF: { symbol: 'CHF', decimals: 2, locale: 'de-CH', name: 'Swiss Franc (CHF)' },
  SGD: { symbol: 'S$', decimals: 2, locale: 'en-SG', name: 'Singapore Dollar (SGD)' },
  JPY: { symbol: '¥', decimals: 0, locale: 'ja-JP', name: 'Japanese Yen (JPY)' },
  CNY: { symbol: '¥', decimals: 2, locale: 'zh-CN', name: 'Chinese Yuan (CNY)' },
  BRL: { symbol: 'R$', decimals: 2, locale: 'pt-BR', name: 'Brazilian Real (BRL)' },
  MXN: { symbol: 'MX$', decimals: 2, locale: 'es-MX', name: 'Mexican Peso (MXN)' },
};

const getCurrencyMeta = (code = 'ZAR') =>
  CURRENCY_CATALOG[code] || { symbol: code, decimals: 2, locale: 'en-US', name: code };

const toMinorUnits = (amount, currency = 'ZAR') => {
  const { decimals } = getCurrencyMeta(currency);
  const factor = 10 ** decimals;
  const cleaned = String(amount ?? '').replace(/[^0-9.-]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? Math.round(parsed * factor) : 0;
};

const toCents = (amount, currency = 'ZAR') => toMinorUnits(amount, currency);

const roundHalfUpDiv = (numerator, denominator) => {
  if (denominator === 0) return 0;
  const neg = numerator < 0;
  const absNum = Math.abs(numerator);
  const res = Math.floor((absNum + Math.floor(denominator / 2)) / denominator);
  return neg ? -res : res;
};

const formatCents = (cents, currency = 'ZAR') => {
  const meta = getCurrencyMeta(currency);
  const val = Number(cents) || 0;
  const factor = 10 ** meta.decimals;
  const absVal = Math.abs(val) / factor;
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: meta.decimals,
      maximumFractionDigits: meta.decimals,
    }).format(val < 0 ? -absVal : absVal);
  } catch {
    const formatted = absVal.toLocaleString('en-US', {
      minimumFractionDigits: meta.decimals,
      maximumFractionDigits: meta.decimals,
    });
    return `${val < 0 ? '-' : ''}${meta.symbol} ${formatted}`;
  }
};

// Default approximate rates relative to ZAR (1 unit of currency = X ZAR) for offline fallback
const DEFAULT_FX_TO_ZAR = {
  ZAR: 1,
  USD: 18.2,
  GBP: 23.1,
  EUR: 19.7,
  CAD: 13.1,
  AUD: 11.9,
  NZD: 10.8,
  AED: 4.95,
  BWP: 1.34,
  NAD: 1,
  KES: 0.14,
  NGN: 0.011,
  GHS: 1.2,
  INR: 0.21,
  CHF: 20.6,
  SGD: 13.5,
  JPY: 0.12,
  CNY: 2.5,
  BRL: 3.1,
  MXN: 0.92,
};

const convertMinorBetweenCurrencies = (amountMinor, fromCode, toCode, fxToZar = DEFAULT_FX_TO_ZAR) => {
  if (fromCode === toCode) return Number(amountMinor) || 0;
  const fromRate = Number(fxToZar[fromCode]) || 1;
  const toRate = Number(fxToZar[toCode]) || 1;
  const fromMeta = getCurrencyMeta(fromCode);
  const toMeta = getCurrencyMeta(toCode);
  const majorInFrom = (Number(amountMinor) || 0) / 10 ** fromMeta.decimals;
  const majorInZar = majorInFrom * fromRate;
  const majorInTo = majorInZar / toRate;
  return Math.round(majorInTo * 10 ** toMeta.decimals);
};

// South Africa Standard Time (SAST, UTC+2) local date helpers
const todaySASTISO = () => {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Johannesburg',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  }
};

const addDaysISO = (iso, days) => {
  const [y, m, d] = (iso || todaySASTISO()).split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  return dt.toISOString().slice(0, 10);
};

const formatSADate = (iso, locale = 'en-ZA') => {
  if (!iso) return '—';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00+02:00`);
  if (isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(d);
  } catch {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(d.getUTCDate()).padStart(2, '0')} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }
};

const daysOverdue = (dueDateISO, refISO = todaySASTISO()) => {
  if (!dueDateISO) return 0;
  const dDue = Date.parse(`${dueDateISO.slice(0, 10)}T00:00:00+02:00`);
  const dRef = Date.parse(`${refISO.slice(0, 10)}T00:00:00+02:00`);
  return Math.max(0, Math.floor((dRef - dDue) / (1000 * 60 * 60 * 24)));
};

const calcDocTotalsCents = (
  items = [],
  vatRatePct = 15,
  vatMode = 'exclusive',
  amountPaidCents = 0,
  adjustments = []
) => {
  const rateBps = Math.round((Number(vatRatePct) || 0) * 100);
  let netCents = 0;
  let vatCents = 0;

  items.forEach((item) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const unitCents = Math.max(0, Number(item.unitPriceCents) || 0);
    const discBps = Math.min(10000, Math.max(0, Math.round((Number(item.discount) || 0) * 100)));
    const grossCents = Math.round(qty * unitCents);
    const afterDiscCents = grossCents - roundHalfUpDiv(grossCents * discBps, 10000);

    const treatment = item.taxTreatment || 'standard';
    const isTaxable = vatMode !== 'none' && treatment === 'standard';

    if (!isTaxable) {
      netCents += afterDiscCents;
      return;
    }

    if (vatMode === 'inclusive') {
      const itemNet = roundHalfUpDiv(afterDiscCents * 10000, 10000 + rateBps);
      netCents += itemNet;
      vatCents += afterDiscCents - itemNet;
    } else {
      const itemVat = roundHalfUpDiv(afterDiscCents * rateBps, 10000);
      netCents += afterDiscCents;
      vatCents += itemVat;
    }
  });

  const baseGrossCents = netCents + vatCents;

  let adjNetDeltaCents = 0;
  let adjVatDeltaCents = 0;
  let adjGrossDeltaCents = 0;

  (adjustments || []).forEach((a) => {
    const grossAmt = Math.abs(Number(a.amountCents) || 0);
    const sign = a.kind === 'debit_note' ? 1 : -1;
    adjGrossDeltaCents += sign * grossAmt;

    if (vatMode === 'none' || rateBps === 0 || baseGrossCents === 0) {
      adjNetDeltaCents += sign * grossAmt;
    } else {
      const adjVat = roundHalfUpDiv(grossAmt * vatCents, baseGrossCents);
      const adjNet = grossAmt - adjVat;
      adjNetDeltaCents += sign * adjNet;
      adjVatDeltaCents += sign * adjVat;
    }
  });

  const adjustedNetCents = Math.max(0, netCents + adjNetDeltaCents);
  const adjustedVatCents = vatMode === 'none' ? 0 : Math.max(0, vatCents + adjVatDeltaCents);
  const totalCents = Math.max(0, baseGrossCents + adjGrossDeltaCents);
  const paid = Math.max(0, Number(amountPaidCents) || 0);
  const balanceDueCents = Math.max(0, totalCents - paid);

  return {
    netCents,
    vatCents,
    adjNetDeltaCents,
    adjVatDeltaCents,
    adjGrossDeltaCents,
    adjustedNetCents,
    adjustedVatCents,
    totalCents,
    balanceDueCents,
  };
};

const deriveInvoiceStatus = (inv, totalsCents) => {
  if (inv.status === 'draft') return 'Draft';
  if (inv.status === 'void') return 'Void';
  if (totalsCents.balanceDueCents === 0 && totalsCents.totalCents > 0) return 'Paid';
  if (inv.dueDate && daysOverdue(inv.dueDate) > 0) return 'Overdue';
  if ((inv.amountPaidCents || 0) > 0) return 'Partial';
  return 'Issued';
};

const downloadCSV = (filename, rows) => {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const CurrencyInput = ({ valueCents, onChangeCents, currency = 'ZAR', className = '', disabled = false, placeholder = '0.00' }) => {
  const { decimals } = getCurrencyMeta(currency);
  const factor = 10 ** decimals;
  const [text, setText] = useState(((Number(valueCents) || 0) / factor).toFixed(decimals));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(((Number(valueCents) || 0) / factor).toFixed(decimals));
    }
  }, [valueCents, focused, factor, decimals]);

  return (
    <input
      type="text"
      inputMode="decimal"
      disabled={disabled}
      value={text}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const val = e.target.value;
        setText(val);
        onChangeCents(toMinorUnits(val, currency));
      }}
      onBlur={() => {
        setFocused(false);
        const minor = toMinorUnits(text, currency);
        onChangeCents(minor);
        setText((minor / factor).toFixed(decimals));
      }}
      className={className}
    />
  );
};

const BrandLogo = ({ variant = 'light', size = 'md', showTagline = false }) => {
  const isDark = variant === 'dark';
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 44 : 34;
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg width={iconSize} height={iconSize} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="GetBetterInvoices Logo Emblem">
        <rect x="6" y="4" width="52" height="56" rx="10" fill={isDark ? '#1A3668' : '#10264B'} />
        <path d="M16 14H40L48 22V50H16V14Z" fill="#FFFFFF" fillOpacity="0.96" />
        <path d="M16 38L48 24V50H16V38Z" fill="#079AA8" />
        <rect x="22" y="21" width="14" height="3.2" rx="1.6" fill="#10264B" />
        <rect x="22" y="27" width="10" height="3.2" rx="1.6" fill="#10264B" />
        <rect x="22" y="38" width="18" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.9" />
        <rect x="22" y="43.5" width="12" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.85" />
        <path d="M14 40L27 29L33 34L50 18" stroke="#D9A52D" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="leading-tight">
        <div className={`${textSize} font-extrabold tracking-tight`} style={{ fontFamily: 'Manrope, sans-serif', color: isDark ? '#FFFFFF' : '#10264B' }}>
          GetBetter<span style={{ color: '#079AA8' }}>Invoices</span>
        </div>
        {showTagline && (
          <div className="text-[10px] font-medium tracking-wide uppercase" style={{ color: isDark ? '#CBD5E1' : '#64748B' }}>
            Invoice Better. Manage Smarter.
          </div>
        )}
      </div>
    </div>
  );
};

const StatusBadge = ({ status }) => {
  const map = {
    Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Complete: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Converted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Partial: 'bg-amber-50 text-amber-800 border-amber-200',
    'In Progress': 'bg-sky-50 text-sky-700 border-sky-200',
    Issued: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    Sent: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    Overdue: 'bg-rose-50 text-rose-700 border-rose-200',
    Draft: 'bg-slate-100 text-slate-600 border-slate-200',
    Void: 'bg-slate-200 text-slate-600 border-slate-300',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${map[status] || map.Draft}`}>
      {status}
    </span>
  );
};

const SponsoredBanner = ({ planMode, trialDaysLeft, onUpgrade }) => {
  if (planMode === 'pro') return null;
  const isTrial = planMode === 'trial';
  return (
    <div className="no-print mb-5 rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
      <div className="flex items-start sm:items-center gap-3">
        <span className="shrink-0 inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 border border-slate-200">
          {isTrial ? `Trial • ${trialDaysLeft}d left` : 'Sponsored'}
        </span>
        <p className="text-xs sm:text-sm text-slate-600">
          {isTrial
            ? `7-day free trial active (${trialDaysLeft} day(s) remaining).`
            : 'Free post-trial preview notice.'}{' '}
          <span className="text-slate-400">Never shown on invoices, quotes, or receipts.</span>
        </p>
      </div>
      <button onClick={onUpgrade} className="shrink-0 text-xs font-semibold text-[#079AA8] hover:text-[#10264B] cursor-pointer">
        Remove ads with Pro →
      </button>
    </div>
  );
};

// ============================================================================
// SAVING, INDUSTRY WORKSPACES & INVOICE BRANDING
// ============================================================================

const STORAGE_PREFIX = 'gbi_ledger_v2.';

const useSavedState = (key, initial) => {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + key);
      return raw === null ? initial : JSON.parse(raw);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    } catch {
      window.dispatchEvent(new Event('gbi-save-failed'));
    }
  }, [key, value]);
  return [value, setValue];
};

const INDUSTRIES = [
  { id: 'general', label: 'General Business', desc: 'Invoices, quotes, customers, stock, expenses and tax.' },
  { id: 'retail', label: 'Retail & Shops', desc: 'Quick sale, barcodes, cash-up and purchase orders.' },
  { id: 'mechanics', label: 'Mechanics & Auto', desc: 'Job cards with vehicle, mileage, parts and approval.' },
  { id: 'construction', label: 'Construction', desc: 'Projects, budgets and milestone billing.' },
  { id: 'cleaning', label: 'Cleaning Services', desc: 'Sites, staff, checklists, sign-off and monthly billing.' },
  { id: 'agencies', label: 'Agencies', desc: 'Retainers, hours and margin.' },
  { id: 'freelancers', label: 'Freelancers', desc: 'Simple invoicing with a tax set-aside guide.' },
];

const INDUSTRY_TOOLS = {
  retail: { id: 'retail', label: 'Quick Sale & Cash-Up', icon: Barcode },
  mechanics: { id: 'industry', label: 'Job Cards', icon: Wrench },
  construction: { id: 'projects', label: 'Projects', icon: Building2 },
  cleaning: { id: 'sites', label: 'Sites & Visits', icon: Calendar },
  agencies: { id: 'retainers', label: 'Retainers & Time', icon: Clock },
};

const DocumentBrand = ({ biz, logos }) => (
  <div className="flex items-center gap-3">
    {biz.logoId && logos[biz.logoId] && (
      <img src={logos[biz.logoId]} alt={`${biz.businessName} logo`} style={{ maxHeight: 56, maxWidth: 180 }} />
    )}
    <span className="text-lg font-extrabold" style={{ color: biz.brandColor || '#10264B' }}>{biz.businessName}</span>
  </div>
);

// ============================================================================
// INITIAL DEMO DATA
// ============================================================================

const INITIAL_SETTINGS = {
  businessName: 'Demo Business (Pty) Ltd',
  countryCode: 'ZA',
  timezone: 'Africa/Johannesburg',
  locale: 'en-ZA',
  taxLabel: 'VAT',
  website: 'https://getbetterinvoices.com',
  regNumber: '2021/489210/07',
  isVatRegistered: true,
  vatNumber: '4820193847',
  email: 'accounts@demobusiness.co.za',
  phone: '+27 11 555 0142',
  address: '42 Rivonia Road, Sandton, Johannesburg, 2196',
  currency: 'ZAR',
  reportingCurrency: 'ZAR',
  defaultVatRate: 15,
  bankName: 'First National Bank (FNB)',
  accountHolder: 'Demo Business (Pty) Ltd',
  accountNumber: '62849103847',
  branchCode: '250655',
  paymentNote: 'Use your invoice number as the EFT reference.',
  industryType: 'general',
  onboardingComplete: false,
  invoiceTemplate: 'classic',
  brandColor: '#10264B',
  logoId: '',
  pricesIncludeVat: false,
  taxReservePct: 18,
};

const INITIAL_SEQUENCES = { invoice: 106, quote: 22, receipt: 44, credit_note: 2, debit_note: 1, job_card: 89, po: 1 };

const INITIAL_CUSTOMERS = [
  { id: 'c1', name: 'Nkosi Logistics (Pty) Ltd', contact: 'Thabo Nkosi', email: 'thabo@nkosilogistics.co.za', phone: '+27 82 555 1920', countryCode: 'ZA', address: '18 Industrial Park Rd, Midrand, 1685', vatNo: '4110293811', archived: false },
  { id: 'c2', name: 'Cape Coastal Motors', contact: 'Sarah van der Merwe', email: 'finance@capecoastal.co.za', phone: '+27 21 555 8832', countryCode: 'ZA', address: '9 Voortrekker Rd, Bellville, 7530', vatNo: '4901283746', archived: false },
  { id: 'c3', name: 'Sandton Digital Studio', contact: 'Priya Naidoo', email: 'priya@sandtondigital.co.za', phone: '+27 11 555 4490', countryCode: 'ZA', address: '101 West St, Sandton, 2196', vatNo: '4728192031', archived: false },
  { id: 'c4', name: 'Pretoria Cleaning Co.', contact: 'David Mokoena', email: 'david@ptacleaning.co.za', phone: '+27 12 555 7710', countryCode: 'ZA', address: '55 Church St, Pretoria Central, 0002', vatNo: '4391827364', archived: false },
  { id: 'c5', name: 'Highveld Builders', contact: 'Jaco Botha', email: 'jaco@highveldbuilders.co.za', phone: '+27 83 555 6122', countryCode: 'ZA', address: '71 Main Reef Rd, Germiston, 1401', vatNo: '4558291029', archived: false },
];

const INITIAL_PRODUCTS = [
  { id: 'p1', sku: 'SVC-001', barcode: '600100000001', name: 'Business Consulting (Hour)', type: 'Service', unitPriceCents: 95000, costPriceCents: 35000, taxTreatment: 'standard', stock: 999, lowStock: 0, archived: false },
  { id: 'p2', sku: 'AUTO-204', barcode: '600100000002', name: 'Full Vehicle Service Kit', type: 'Product', unitPriceCents: 245000, costPriceCents: 132000, taxTreatment: 'standard', stock: 14, lowStock: 5, archived: false },
  { id: 'p3', sku: 'AUTO-310', barcode: '600100000003', name: 'Brake Pad Set (Front)', type: 'Product', unitPriceCents: 118000, costPriceCents: 64000, taxTreatment: 'standard', stock: 3, lowStock: 5, archived: false },
  { id: 'p4', sku: 'CLN-102', barcode: '600100000004', name: 'Commercial Degreaser (25L)', type: 'Product', unitPriceCents: 68000, costPriceCents: 39000, taxTreatment: 'standard', stock: 4, lowStock: 6, archived: false },
  { id: 'p5', sku: 'RET-001', barcode: '600100000005', name: 'Monthly Support Retainer', type: 'Service', unitPriceCents: 650000, costPriceCents: 180000, taxTreatment: 'standard', stock: 999, lowStock: 0, archived: false },
  { id: 'p6', sku: 'MAT-501', barcode: '600100000006', name: 'Industrial Diagnostic Scan', type: 'Service', unitPriceCents: 75000, costPriceCents: 15000, taxTreatment: 'standard', stock: 999, lowStock: 0, archived: false },
];

const buildSnapshot = (customer, settings, currency = settings.currency) => ({
  business: {
    businessName: settings.businessName,
    countryCode: settings.countryCode || 'ZA',
    taxLabel: settings.taxLabel || 'VAT',
    regNumber: settings.regNumber,
    isVatRegistered: settings.isVatRegistered,
    vatNumber: settings.vatNumber,
    email: settings.email,
    phone: settings.phone,
    address: settings.address,
    currency,
    bankName: settings.bankName,
    accountHolder: settings.accountHolder,
    accountNumber: settings.accountNumber,
    branchCode: settings.branchCode,
    paymentNote: settings.paymentNote,
    brandColor: settings.brandColor,
    logoId: settings.logoId,
  },
  customer: {
    name: customer?.name || 'Unknown Customer',
    contact: customer?.contact || '',
    email: customer?.email || '',
    phone: customer?.phone || '',
    address: customer?.address || '',
    vatNo: customer?.vatNo || '',
  },
});

const INITIAL_INVOICES = [
  {
    id: 'inv-1', number: 'INV-2026-0101', customerId: 'c1', currency: 'ZAR', issueDate: '2026-11-10', dueDate: '2026-11-24',
    status: 'issued', issuedAt: '2026-11-10T09:00:00+02:00', vatRate: 15, vatMode: 'exclusive', amountPaidCents: 0,
    sourceQuoteId: null, sourceJobCardId: null, archived: false,
    snapshot: buildSnapshot(INITIAL_CUSTOMERS[0], INITIAL_SETTINGS, 'ZAR'),
    items: [
      { id: 'l1', description: 'Full Vehicle Service Kit — Fleet Truck GP 44', qty: 2, unitPriceCents: 245000, discount: 0, taxTreatment: 'standard' },
      { id: 'l2', description: 'Industrial Diagnostic Scan', qty: 2, unitPriceCents: 75000, discount: 0, taxTreatment: 'standard' },
    ],
    adjustments: [], payments: [], notes: 'Follow up via WhatsApp reminder.',
  },
  {
    id: 'inv-2', number: 'INV-2026-0102', customerId: 'c3', currency: 'ZAR', issueDate: '2026-12-01', dueDate: '2026-12-15',
    status: 'issued', issuedAt: '2026-12-01T09:00:00+02:00', vatRate: 15, vatMode: 'exclusive', amountPaidCents: 1495000,
    sourceQuoteId: null, sourceJobCardId: null, archived: false,
    snapshot: buildSnapshot(INITIAL_CUSTOMERS[2], INITIAL_SETTINGS, 'ZAR'),
    items: [{ id: 'l3', description: 'Monthly Support Retainer — December 2026', qty: 2, unitPriceCents: 650000, discount: 0, taxTreatment: 'standard' }],
    adjustments: [], payments: [{ id: 'pay-1', date: '2026-12-12', amountCents: 1495000, method: 'EFT', receiptNo: 'REC-2026-0041' }], notes: 'Paid via EFT.',
  },
  {
    id: 'inv-3', number: 'INV-2026-0103', customerId: 'c2', currency: 'ZAR', issueDate: '2026-12-05', dueDate: '2026-12-19',
    status: 'issued', issuedAt: '2026-12-05T09:00:00+02:00', vatRate: 15, vatMode: 'exclusive', amountPaidCents: 500000,
    sourceQuoteId: null, sourceJobCardId: null, archived: false,
    snapshot: buildSnapshot(INITIAL_CUSTOMERS[1], INITIAL_SETTINGS, 'ZAR'),
    items: [
      { id: 'l4', description: 'Brake Pad Set (Front) — Bulk Order', qty: 6, unitPriceCents: 118000, discount: 5, taxTreatment: 'standard' },
      { id: 'l5', description: 'Business Consulting (Hour)', qty: 3, unitPriceCents: 95000, discount: 0, taxTreatment: 'standard' },
    ],
    adjustments: [], payments: [{ id: 'pay-2', date: '2026-12-08', amountCents: 500000, method: 'EFT', receiptNo: 'REC-2026-0042' }], notes: 'Part-paid & past due — needs follow-up.',
  },
  {
    id: 'inv-4', number: 'INV-2026-0104', customerId: 'c4', currency: 'ZAR', issueDate: '2026-12-18', dueDate: '2027-02-15',
    status: 'issued', issuedAt: '2026-12-18T09:00:00+02:00', vatRate: 15, vatMode: 'exclusive', amountPaidCents: 0,
    sourceQuoteId: null, sourceJobCardId: null, archived: false,
    snapshot: buildSnapshot(INITIAL_CUSTOMERS[3], INITIAL_SETTINGS, 'ZAR'),
    items: [{ id: 'l6', description: 'Commercial Degreaser (25L)', qty: 10, unitPriceCents: 68000, discount: 0, taxTreatment: 'standard' }],
    adjustments: [], payments: [], notes: 'Delivered to depot.',
  },
  {
    id: 'inv-5', number: 'INV-2026-0105', customerId: 'c5', currency: 'ZAR', issueDate: '2026-12-20', dueDate: '2027-01-15',
    status: 'issued', issuedAt: '2026-12-20T09:00:00+02:00', vatRate: 15, vatMode: 'exclusive', amountPaidCents: 1092500,
    sourceQuoteId: null, sourceJobCardId: null, archived: false,
    snapshot: buildSnapshot(INITIAL_CUSTOMERS[4], INITIAL_SETTINGS, 'ZAR'),
    items: [{ id: 'l7', description: 'Project Milestone 1 — Site Audit & Setup', qty: 1, unitPriceCents: 950000, discount: 0, taxTreatment: 'standard' }],
    adjustments: [], payments: [{ id: 'pay-3', date: '2026-12-22', amountCents: 1092500, method: 'EFT', receiptNo: 'REC-2026-0043' }], notes: 'Paid.',
  },
];

const INITIAL_QUOTES = [
  {
    id: 'q-1', number: 'QUO-2026-0021', customerId: 'c5', currency: 'ZAR', issueDate: '2026-12-22', validUntil: '2027-02-20',
    status: 'sent', vatRate: 15, vatMode: 'exclusive', convertedInvoiceId: null, archived: false,
    items: [{ id: 'ql1', description: 'Project Milestone 2 — Equipment Installation', qty: 1, unitPriceCents: 1450000, discount: 0, taxTreatment: 'standard' }],
    notes: '50% deposit required.',
  },
];

const INITIAL_EXPENSES = [
  { id: 'e1', date: '2026-12-03', currency: 'ZAR', category: 'Rent', supplier: 'Sandton Properties', description: 'Office & Workshop Lease', amountCents: 850000, vatCents: 110870, hasValidTaxInvoice: true, method: 'EFT', recurring: true, archived: false },
  { id: 'e2', date: '2026-12-09', currency: 'ZAR', category: 'Supplies', supplier: 'AutoParts SA Wholesale', description: 'Brake pads & service kits', amountCents: 642000, vatCents: 83739, hasValidTaxInvoice: true, method: 'Card', recurring: false, archived: false },
  { id: 'e3', date: '2026-12-14', currency: 'ZAR', category: 'Fuel', supplier: 'Engen Fleet', description: 'Diesel for delivery bakkie', amountCents: 215000, vatCents: 0, hasValidTaxInvoice: false, method: 'Card', recurring: false, archived: false },
  { id: 'e4', date: '2026-12-16', currency: 'ZAR', category: 'Software', supplier: 'Cloud Hosting & Email', description: 'Business software bundle', amountCents: 129000, vatCents: 16826, hasValidTaxInvoice: true, method: 'Card', recurring: true, archived: false },
  { id: 'e5', date: '2026-12-21', currency: 'ZAR', category: 'Subcontractors', supplier: 'K. Dlamini Electrical', description: 'Diagnostic calibration support', amountCents: 320000, vatCents: 0, hasValidTaxInvoice: false, method: 'EFT', recurring: false, archived: false },
];

const INITIAL_JOBCARDS = [
  {
    id: 'jc-1', jobNo: 'JC-2026-0088', customerId: 'c1', vehicle: 'Isuzu NPR 400 (2022)', reg: 'KH 44 NP GP', mileage: '148,200 km',
    status: 'complete', convertedInvoiceId: null, archived: false,
    items: [{ id: 'jci1', description: 'Full Vehicle Service Kit', qty: 1, unitPriceCents: 245000, discount: 0, taxTreatment: 'standard' }],
  },
];

// ============================================================================
// MAIN APPLICATION
// ============================================================================

function AppInner() {
  const [appView, setAppView] = useState('portal');
  const [portalTab, setPortalTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [planMode, setPlanMode] = useSavedState('planMode', 'trial');
  const [billingInterval, setBillingInterval] = useSavedState('billingInterval', 'monthly');
  const [trialEndsAt] = useSavedState('trialEndsAt', addDaysISO(todaySASTISO(), 7));
  const [role, setRole] = useState('owner');
  const [showArchived, setShowArchived] = useState(false);
  const [toast, setToast] = useState(null);

  // FX rates state (optional live fetch + manual override)
  const [fxState, setFxState] = useSavedState('fxState', {
    ratesToZar: DEFAULT_FX_TO_ZAR,
    source: 'Offline fallback (ZAR baseline)',
    updatedAt: todaySASTISO(),
  });
  const [fxLoading, setFxLoading] = useState(false);
  const [convertByFxInReports, setConvertByFxInReports] = useState(false);

  // Supabase Auth & Sync state
  const supabase = useMemo(() => createSupabaseRestClient(SUPABASE_URL, SUPABASE_ANON_KEY), []);
  const [authUser, setAuthUser] = useState(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authStatus, setAuthStatus] = useState(
    SUPABASE_URL && SUPABASE_ANON_KEY
      ? 'Supabase configured — sign in to sync'
      : 'Local Demo Mode (No Supabase env vars configured)'
  );

  const [settings, setSettings] = useSavedState('settings', INITIAL_SETTINGS);
  const [sequences, setSequences] = useSavedState('sequences', INITIAL_SEQUENCES);
  const [customers, setCustomers] = useSavedState('customers', INITIAL_CUSTOMERS);
  const [products, setProducts] = useSavedState('products', INITIAL_PRODUCTS);
  const [invoices, setInvoices] = useSavedState('invoices', INITIAL_INVOICES);
  const [quotes, setQuotes] = useSavedState('quotes', INITIAL_QUOTES);
  const [expenses, setExpenses] = useSavedState('expenses', INITIAL_EXPENSES);
  const [jobCards, setJobCards] = useSavedState('jobCards', INITIAL_JOBCARDS);
  const [auditLog, setAuditLog] = useSavedState('auditLog', [
    { id: 'aud-1', at: todaySASTISO(), actor: 'owner', action: 'SEED_DEMO', entity: 'workspace', summary: 'Initialized integer-minor ledger with issue snapshots.' },
  ]);

  const [selectedInvoiceId, setSelectedInvoiceId] = useState(INITIAL_INVOICES[0].id);
  const [isEditingInvoice, setIsEditingInvoice] = useState(false);
  const [printAdjDoc, setPrintAdjDoc] = useState(null);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState(null);
  const [paymentAmountCents, setPaymentAmountCents] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('EFT');
  const [adjModalInvoice, setAdjModalInvoice] = useState(null);
  const [adjKind, setAdjKind] = useState('credit_note');
  const [adjAmountCents, setAdjAmountCents] = useState(0);
  const [adjReason, setAdjReason] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Entity CRUD forms
  const [customerForm, setCustomerForm] = useState({ id: '', name: '', contact: '', email: '', phone: '', countryCode: 'ZA', address: '', vatNo: '' });
  const [productForm, setProductForm] = useState({ id: '', sku: '', name: '', type: 'Service', unitPriceCents: 0, costPriceCents: 0, taxTreatment: 'standard', stock: 10, lowStock: 5 });
  const [expenseForm, setExpenseForm] = useState({ id: '', date: todaySASTISO(), currency: 'ZAR', category: 'Supplies', supplier: '', description: '', amountCents: 0, vatCents: 0, hasValidTaxInvoice: true, method: 'EFT', recurring: false });
  const [quoteForm, setQuoteForm] = useState({ id: '', customerId: 'c1', currency: 'ZAR', issueDate: todaySASTISO(), validUntil: addDaysISO(todaySASTISO(), 14), description: 'Consulting Service', qty: 1, unitPriceCents: 150000, notes: '' });
  const [jobCardForm, setJobCardForm] = useState({ id: '', customerId: 'c1', vehicle: '', reg: '', mileage: '', serviceDesc: 'Standard Service', unitPriceCents: 185000, status: 'in_progress' });

  // Industry tools, logos and purchasing
  const [logos, setLogos] = useSavedState('logos', {});
  const [projects, setProjects] = useSavedState('projects', [
    { id: 'prj-1', customerId: 'c5', name: 'Sandton Annex Build', milestone: 'Foundation', budgetCents: 4500000, actualCostCents: 1850000, milestoneCents: 750000 },
  ]);
  const [sites, setSites] = useSavedState('sites', [
    { id: 'site-1', customerId: 'c4', name: 'Rosebank Offices', frequency: 'Weekly', staff: 'Sipho M.', checklistDone: false, signedOff: false, monthlyRateCents: 850000 },
  ]);
  const [retainers, setRetainers] = useSavedState('retainers', [
    { id: 'ret-1', customerId: 'c3', name: 'Growth Retainer', monthlyFeeCents: 1200000, hours: 14, costCents: 420000 },
  ]);
  const [purchaseOrders, setPurchaseOrders] = useSavedState('purchaseOrders', []);
  const [supplierName, setSupplierName] = useSavedState('supplierName', 'Joburg Wholesale');
  const [projectForm, setProjectForm] = useState({ name: '', customerId: 'c1', milestone: '', budgetCents: 0, actualCostCents: 0, milestoneCents: 0 });
  const [siteForm, setSiteForm] = useState({ name: '', customerId: 'c1', frequency: 'Weekly', staff: '', monthlyRateCents: 0 });
  const [retainerForm, setRetainerForm] = useState({ name: '', customerId: 'c1', monthlyFeeCents: 0, costCents: 0 });
  const [cart, setCart] = useState([]);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [countedCashCents, setCountedCashCents] = useState(0);
  const [returnQty, setReturnQty] = useState({});
  const [confirmReset, setConfirmReset] = useState(false);

  // Local grounded assistant state
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState([
    {
      role: 'assistant',
      text: 'Local Ledger Helper (no external AI API): ask for all-time vs this-month totals, currency breakdown, overdue list, VAT summary, low stock, or a WhatsApp reminder draft.',
    },
  ]);

  // Website states
  const [activeFeatureTab, setActiveFeatureTab] = useState('invoicing');
  const [activeIndustry, setActiveIndustry] = useState('automotive');
  const [annualBilling, setAnnualBilling] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);

  const trialDaysLeft = useMemo(() => {
    const endMs = Date.parse(`${String(trialEndsAt).slice(0, 10)}T23:59:59+02:00`);
    const nowMs = Date.now();
    return Math.max(0, Math.ceil((endMs - nowMs) / (1000 * 60 * 60 * 24)));
  }, [trialEndsAt]);

  useEffect(() => {
    if (planMode === 'trial' && trialDaysLeft === 0) {
      setPlanMode('free');
    }
  }, [planMode, trialDaysLeft, setPlanMode]);

  useEffect(() => {
    const linkId = 'gbi-google-fonts';
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap';
      document.head.appendChild(link);
    }
    const styleId = 'gbi-custom-styles';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.innerHTML = `
        body { font-family: 'Inter', sans-serif; color: #172235; background: #F3F6F9; }
        h1, h2, h3, h4, .font-heading { font-family: 'Manrope', sans-serif; }
        .tabular { font-variant-numeric: tabular-nums; }
        @media print {
          body { background: #FFFFFF !important; }
          .no-print { display: none !important; }
          .print-area { display: block !important; width: 100% !important; margin: 0 !important; padding: 0 !important; box-shadow: none !important; border: none !important; }
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const warn = () => setToast({ msg: 'Could not save in this browser. Storage is full or blocked.', type: 'error' });
    window.addEventListener('gbi-save-failed', warn);
    return () => window.removeEventListener('gbi-save-failed', warn);
  }, []);

  const logAudit = (action, entity, summary) => {
    setAuditLog((prev) => [
      { id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, at: todaySASTISO(), actor: authUser?.email || role, action, entity, summary },
      ...prev.slice(0, 99),
    ]);
  };

  const allocateNumber = (docType, prefix) => {
    const current = sequences[docType] || 1;
    const formatted = `${prefix}${String(current).padStart(4, '0')}`;
    setSequences((prev) => ({ ...prev, [docType]: current + 1 }));
    return formatted;
  };

  const fetchLiveFxRates = async () => {
    setFxLoading(true);
    try {
      const codes = Object.keys(CURRENCY_CATALOG).filter((c) => c !== 'ZAR').join(',');
      const res = await fetch(`https://api.frankfurter.app/latest?from=ZAR&to=${codes}`);
      if (!res.ok) throw new Error('FX service unavailable');
      const data = await res.json();
      const nextRates = { ...DEFAULT_FX_TO_ZAR };
      Object.entries(data.rates || {}).forEach(([code, zarPerUnitOrUnitPerZar]) => {
        if (zarPerUnitOrUnitPerZar > 0) nextRates[code] = 1 / zarPerUnitOrUnitPerZar;
      });
      setFxState({
        ratesToZar: nextRates,
        source: 'Frankfurter (live refresh)',
        updatedAt: new Date().toISOString(),
      });
      logAudit('FX_REFRESH', 'fx_rates', 'Refreshed FX rates from Frankfurter');
      showToast('Exchange rates updated');
    } catch {
      showToast('Exchange-rate service unavailable — kept saved rates', 'error');
    } finally {
      setFxLoading(false);
    }
  };

  const canMutate = role === 'owner' || role === 'staff';
  const isOwner = role === 'owner';
  const getCustomer = (id) => customers.find((c) => c.id === id) || { name: 'Unknown Customer', contact: '', email: '', phone: '', address: '', vatNo: '' };

  const effectiveVatMode = (inv, snap) => {
    const vatReg = snap ? Boolean(snap.isVatRegistered) : Boolean(settings.isVatRegistered);
    if (!vatReg) return 'none';
    return inv.vatMode || 'exclusive';
  };

  const reportingCode = settings.reportingCurrency || settings.currency || 'ZAR';

  const metrics = useMemo(() => {
    const prefixMonth = todaySASTISO().slice(0, 7);
    const byCurrency = {};
    let totalInvoicedCents = 0;
    let totalPaidCents = 0;
    let outstandingCents = 0;
    let overdueCents = 0;
    let outputVatCents = 0;
    let monthInvoicedCents = 0;
    let monthPaidCents = 0;
    const overdueInvoices = [];

    const ensureBucket = (code) => {
      if (!byCurrency[code]) {
        byCurrency[code] = { invoiced: 0, paid: 0, outstanding: 0, overdue: 0, expenses: 0 };
      }
      return byCurrency[code];
    };

    invoices.forEach((inv) => {
      if (inv.archived || inv.status === 'draft' || inv.status === 'void') return;
      const cur = inv.currency || inv.snapshot?.business?.currency || settings.currency || 'ZAR';
      const bucket = ensureBucket(cur);
      const snapVatReg = inv.snapshot?.business?.isVatRegistered ?? settings.isVatRegistered;
      const vatMode = snapVatReg ? inv.vatMode || 'exclusive' : 'none';
      const t = calcDocTotalsCents(inv.items, inv.vatRate, vatMode, inv.amountPaidCents, inv.adjustments);

      bucket.invoiced += t.totalCents;
      bucket.paid += inv.amountPaidCents || 0;

      const convTotal = convertByFxInReports ? convertMinorBetweenCurrencies(t.totalCents, cur, reportingCode, fxState.ratesToZar) : t.totalCents;
      const convPaid = convertByFxInReports ? convertMinorBetweenCurrencies(inv.amountPaidCents || 0, cur, reportingCode, fxState.ratesToZar) : (inv.amountPaidCents || 0);
      const convVat = convertByFxInReports ? convertMinorBetweenCurrencies(t.adjustedVatCents, cur, reportingCode, fxState.ratesToZar) : t.adjustedVatCents;

      totalInvoicedCents += convTotal;
      totalPaidCents += convPaid;
      outputVatCents += convVat;

      if (inv.issueDate?.startsWith(prefixMonth)) monthInvoicedCents += convTotal;
      (inv.payments || []).forEach((p) => {
        if (p.date?.startsWith(prefixMonth)) {
          monthPaidCents += convertByFxInReports
            ? convertMinorBetweenCurrencies(p.amountCents || 0, cur, reportingCode, fxState.ratesToZar)
            : (p.amountCents || 0);
        }
      });

      const derived = deriveInvoiceStatus(inv, t);
      if (derived !== 'Paid') {
        bucket.outstanding += t.balanceDueCents;
        outstandingCents += convertByFxInReports
          ? convertMinorBetweenCurrencies(t.balanceDueCents, cur, reportingCode, fxState.ratesToZar)
          : t.balanceDueCents;
        if (derived === 'Overdue') {
          bucket.overdue += t.balanceDueCents;
          const convOverdue = convertByFxInReports
            ? convertMinorBetweenCurrencies(t.balanceDueCents, cur, reportingCode, fxState.ratesToZar)
            : t.balanceDueCents;
          overdueCents += convOverdue;
          overdueInvoices.push({ ...inv, currency: cur, derivedStatus: derived, balanceDueCents: t.balanceDueCents, daysLate: daysOverdue(inv.dueDate) });
        }
      }
    });

    const activeExpenses = expenses.filter((e) => !e.archived);
    let totalExpensesCents = 0;
    let monthExpensesCents = 0;
    let claimableInputVatCents = 0;

    activeExpenses.forEach((e) => {
      const cur = e.currency || settings.currency || 'ZAR';
      const bucket = ensureBucket(cur);
      bucket.expenses += e.amountCents || 0;
      const convExp = convertByFxInReports
        ? convertMinorBetweenCurrencies(e.amountCents || 0, cur, reportingCode, fxState.ratesToZar)
        : (e.amountCents || 0);
      totalExpensesCents += convExp;
      if (e.date?.startsWith(prefixMonth)) monthExpensesCents += convExp;
      if (settings.isVatRegistered && e.hasValidTaxInvoice) {
        claimableInputVatCents += convertByFxInReports
          ? convertMinorBetweenCurrencies(e.vatCents || 0, cur, reportingCode, fxState.ratesToZar)
          : (e.vatCents || 0);
      }
    });

    return {
      byCurrency,
      totalInvoicedCents,
      totalPaidCents,
      outstandingCents,
      overdueCents,
      overdueInvoices: overdueInvoices.sort((a, b) => b.daysLate - a.daysLate),
      totalExpensesCents,
      estimatedProfitCents: totalPaidCents - totalExpensesCents,
      monthInvoicedCents,
      monthPaidCents,
      monthExpensesCents,
      monthEstimatedProfitCents: monthPaidCents - monthExpensesCents,
      outputVatCents,
      claimableInputVatCents,
      netVatCents: outputVatCents - claimableInputVatCents,
    };
  }, [invoices, expenses, settings.isVatRegistered, settings.currency, reportingCode, convertByFxInReports, fxState.ratesToZar]);

  const handleSupabaseSignIn = async (e) => {
    e.preventDefault();
    if (!supabase) return showToast('Configure VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY first.', 'error');
    try {
      const session = await supabase.authSignIn(authEmail, authPassword);
      setAuthUser(session.user);
      setAuthStatus(`Signed in as ${session.user?.email || authEmail}`);
      const remoteInvoices = await supabase.select('invoices');
      if (Array.isArray(remoteInvoices) && remoteInvoices.length) setInvoices(remoteInvoices);
      showToast('Connected to Supabase');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSupabaseSyncNow = async () => {
    if (!supabase || !authUser) return showToast('Sign in to Supabase first.', 'error');
    try {
      await supabase.upsert('settings', { id: 'default', data: settings });
      for (const inv of invoices) await supabase.upsert('invoices', inv);
      logAudit('SUPABASE_SYNC', 'workspace', 'Synced invoices & settings to Supabase');
      showToast('Synced to Supabase');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const buildWhatsAppReminder = (inv) => {
    const cust = inv.snapshot?.customer || getCustomer(inv.customerId);
    const biz = inv.snapshot?.business || settings;
    const cur = inv.currency || biz.currency || 'ZAR';
    const vatMode = effectiveVatMode(inv, inv.snapshot?.business);
    const t = calcDocTotalsCents(inv.items, inv.vatRate, vatMode, inv.amountPaidCents, inv.adjustments);
    return `Hi ${cust.contact || cust.name}, friendly reminder from ${biz.businessName} for ${inv.number}. Balance due: ${formatCents(t.balanceDueCents, cur)} (Due ${formatSADate(inv.dueDate, settings.locale)}). EFT: ${biz.bankName}, Acc ${biz.accountNumber}, Branch ${biz.branchCode}, Ref ${inv.number}.`;
  };

  const runAiAssistant = (promptText) => {
    const q = (promptText || aiInput).trim();
    if (!q) return;
    const lower = q.toLowerCase();
    let reply = '';

    if (lower.includes('whatsapp') || lower.includes('remind') || lower.includes('chase')) {
      const top = metrics.overdueInvoices[0];
      reply = top
        ? `Draft WhatsApp reminder for ${(top.snapshot?.customer || getCustomer(top.customerId)).name} (${top.number}, ${top.daysLate}d overdue):\n"${buildWhatsAppReminder(top)}"`
        : 'No overdue invoices right now.';
    } else if (lower.includes('vat') || lower.includes('tax')) {
      reply = settings.isVatRegistered
        ? `Output ${settings.taxLabel} (adjusted): ${formatCents(metrics.outputVatCents, reportingCode)} • Claimable Input ${settings.taxLabel}: ${formatCents(metrics.claimableInputVatCents, reportingCode)} • Estimated Net: ${formatCents(metrics.netVatCents, reportingCode)}.`
        : 'Tax registration is currently OFF in Business Settings.';
    } else if (lower.includes('currency') || lower.includes('fx')) {
      const breakdown = Object.entries(metrics.byCurrency)
        .map(([c, b]) => `${c}: invoiced ${formatCents(b.invoiced, c)}, outstanding ${formatCents(b.outstanding, c)}`)
        .join(' | ');
      reply = breakdown || 'No currency records yet.';
    } else if (lower.includes('stock') || lower.includes('low')) {
      const low = products.filter((p) => !p.archived && p.type === 'Product' && p.stock <= p.lowStock);
      reply = low.length
        ? `Low-stock items: ${low.map((p) => `${p.name} (${p.stock} left)`).join(', ')}.`
        : 'All tracked products are above their low-stock threshold.';
    } else if (lower.includes('month')) {
      reply = `Current month (${todaySASTISO().slice(0, 7)}): Invoiced ${formatCents(metrics.monthInvoicedCents, reportingCode)}, Paid ${formatCents(metrics.monthPaidCents, reportingCode)}, Expenses ${formatCents(metrics.monthExpensesCents, reportingCode)}, Estimated Profit ${formatCents(metrics.monthEstimatedProfitCents, reportingCode)}.`;
    } else {
      reply = `Ledger (${reportingCode}${convertByFxInReports ? ' FX-converted' : ' raw'}): Invoiced ${formatCents(metrics.totalInvoicedCents, reportingCode)} • Paid ${formatCents(metrics.totalPaidCents, reportingCode)} • Overdue ${formatCents(metrics.overdueCents, reportingCode)} • Expenses ${formatCents(metrics.totalExpensesCents, reportingCode)} • Estimated Profit ${formatCents(metrics.estimatedProfitCents, reportingCode)}.`;
    }

    setAiMessages((prev) => [...prev, { role: 'user', text: q }, { role: 'assistant', text: reply }]);
    setAiInput('');
  };

  // Invoice CRUD & Lifecycle
  const createDraft = (items, opts = {}) => {
    if (!canMutate) return showToast('Accountant role is read-only.', 'error');
    const num = allocateNumber('invoice', 'INV-2026-');
    const issueDate = todaySASTISO();
    const dueDate = addDaysISO(issueDate, 14);
    const defaultCustomer = customers.find((c) => !c.archived) || customers[0];
    const docCurrency = opts.currency || settings.currency || 'ZAR';
    const newInv = {
      id: `inv-${Date.now()}`,
      number: num,
      customerId: opts.customerId || defaultCustomer?.id || '',
      currency: docCurrency,
      fxRateToZarAtIssue: fxState.ratesToZar[docCurrency] || 1,
      issueDate,
      dueDate,
      status: 'draft',
      issuedAt: null,
      snapshot: null,
      vatRate: settings.defaultVatRate,
      vatMode: settings.isVatRegistered ? (settings.pricesIncludeVat ? 'inclusive' : 'exclusive') : 'none',
      amountPaidCents: 0,
      sourceQuoteId: null,
      sourceJobCardId: null,
      archived: false,
      items: items || [{ id: `li-${Date.now()}`, productId: '', description: 'Professional Service', qty: 1, unitPriceCents: 150000, discount: 0, taxTreatment: 'standard' }],
      adjustments: [],
      payments: [],
      notes: settings.paymentNote,
    };
    setInvoices([newInv, ...invoices]);
    setSelectedInvoiceId(newInv.id);
    setIsEditingInvoice(true);
    setPrintAdjDoc(null);
    setPortalTab('invoices');
    logAudit('CREATE_DRAFT', 'invoice', `Created ${num} (${docCurrency}, due ${dueDate})`);
    showToast(`Created draft ${num} (${docCurrency})`);
    return newInv.id;
  };
  const handleNewInvoice = () => createDraft();

  const quantitiesByProduct = (lines) => lines.reduce((acc, it) => {
    if (it.productId) acc[it.productId] = (acc[it.productId] || 0) + (Number(it.qty) || 0);
    return acc;
  }, {});

  const findStockShortage = (lines) => {
    const need = quantitiesByProduct(lines);
    return products.find((p) => p.type === 'Product' && (need[p.id] || 0) > p.stock);
  };

  const changeStock = (lines, sign) => {
    const qty = quantitiesByProduct(lines);
    setProducts((prev) => prev.map((p) => (p.type === 'Product' && qty[p.id] ? { ...p, stock: p.stock + sign * qty[p.id] } : p)));
  };

  const handleIssueInvoice = (inv) => {
    if (!canMutate) return showToast('Accountant role is read-only.', 'error');
    if (inv.status !== 'draft') return showToast('Already issued and locked.', 'error');
    const cust = getCustomer(inv.customerId);
    const short = findStockShortage(inv.items);
    if (short) return showToast(`Only ${short.stock} of ${short.name} in stock.`, 'error');
    const docCurrency = inv.currency || settings.currency || 'ZAR';
    const mode = effectiveVatMode(inv, null);
    const total = calcDocTotalsCents(inv.items, inv.vatRate, mode).totalCents;
    if (docCurrency === 'ZAR' && mode !== 'none' && total > 500000 && !cust.address?.trim()) {
      return showToast('Tax invoices above R5,000 need the customer address.', 'error');
    }
    const snapshot = buildSnapshot(cust, settings, docCurrency);
    changeStock(inv.items, -1);
    setInvoices(invoices.map((i) => (i.id === inv.id ? {
      ...i,
      currency: docCurrency,
      fxRateToZarAtIssue: fxState.ratesToZar[docCurrency] || 1,
      status: 'issued',
      issuedAt: new Date().toISOString(),
      stockDeducted: true,
      snapshot,
    } : i)));
    logAudit('ISSUE_LOCK', 'invoice', `Issued & snapshotted ${inv.number} (${docCurrency})`);
    showToast(`${inv.number} issued, snapshotted & locked`);
  };

  const handleConvertQuote = (quote) => {
    if (!canMutate) return showToast('Accountant role is read-only.', 'error');
    if (quote.convertedInvoiceId) {
      setSelectedInvoiceId(quote.convertedInvoiceId);
      setIsEditingInvoice(true);
      setPortalTab('invoices');
      return showToast(`${quote.number} already converted — opened existing invoice.`);
    }
    const num = allocateNumber('invoice', 'INV-2026-');
    const issueDate = todaySASTISO();
    const newInvId = `inv-${Date.now()}`;
    const qCur = quote.currency || settings.currency || 'ZAR';
    const newInv = {
      id: newInvId, number: num, customerId: quote.customerId, currency: qCur, issueDate, dueDate: addDaysISO(issueDate, 14),
      status: 'draft', issuedAt: null, snapshot: null, vatRate: quote.vatRate, vatMode: settings.isVatRegistered ? quote.vatMode : 'none',
      amountPaidCents: 0, sourceQuoteId: quote.id, sourceJobCardId: null, archived: false,
      items: quote.items.map((it) => ({ ...it, id: `ql-${Date.now()}-${Math.random()}` })),
      adjustments: [], payments: [], notes: `Converted from ${quote.number}.`,
    };
    setInvoices([newInv, ...invoices]);
    setQuotes(quotes.map((q) => (q.id === quote.id ? { ...q, status: 'converted', convertedInvoiceId: newInvId } : q)));
    setSelectedInvoiceId(newInvId);
    setIsEditingInvoice(true);
    setPortalTab('invoices');
    logAudit('CONVERT_QUOTE', 'quote', `${quote.number} → ${num}`);
    showToast(`Converted ${quote.number} → Draft ${num}`);
  };

  const handleConvertJobCard = (jc) => {
    if (!canMutate) return showToast('Accountant role is read-only.', 'error');
    if (jc.convertedInvoiceId) {
      setSelectedInvoiceId(jc.convertedInvoiceId);
      setIsEditingInvoice(true);
      setPortalTab('invoices');
      return showToast(`${jc.jobNo} already converted — opened existing invoice.`);
    }
    const num = allocateNumber('invoice', 'INV-2026-');
    const issueDate = todaySASTISO();
    const newInvId = `inv-${Date.now()}`;
    const newInv = {
      id: newInvId, number: num, customerId: jc.customerId, currency: settings.currency || 'ZAR', issueDate, dueDate: addDaysISO(issueDate, 14),
      status: 'draft', issuedAt: null, snapshot: null, vatRate: settings.defaultVatRate, vatMode: settings.isVatRegistered ? 'exclusive' : 'none',
      amountPaidCents: 0, sourceQuoteId: null, sourceJobCardId: jc.id, archived: false,
      items: jc.items.map((it) => ({ ...it, description: `${it.description} (${jc.reg || jc.vehicle})`, id: `jci-${Date.now()}-${Math.random()}` })),
      adjustments: [], payments: [], notes: `Job Card ${jc.jobNo} — ${jc.vehicle}.`,
    };
    setInvoices([newInv, ...invoices]);
    setJobCards(jobCards.map((j) => (j.id === jc.id ? { ...j, status: 'converted', convertedInvoiceId: newInvId } : j)));
    setSelectedInvoiceId(newInvId);
    setIsEditingInvoice(true);
    setPortalTab('invoices');
    logAudit('CONVERT_JOB_CARD', 'job_card', `${jc.jobNo} → ${num}`);
    showToast(`Converted ${jc.jobNo} → Draft ${num}`);
  };

  const handleRecordPayment = () => {
    if (!canMutate) return showToast('Accountant role is read-only.', 'error');
    if (!paymentModalInvoice || paymentModalInvoice.status === 'draft') return showToast('Issue invoice first.', 'error');
    const cur = paymentModalInvoice.currency || settings.currency || 'ZAR';
    const amtCents = Math.round(Number(paymentAmountCents) || 0);
    if (amtCents <= 0) return showToast('Enter a positive amount.', 'error');
    const vatMode = effectiveVatMode(paymentModalInvoice, paymentModalInvoice.snapshot?.business);
    const totals = calcDocTotalsCents(paymentModalInvoice.items, paymentModalInvoice.vatRate, vatMode, paymentModalInvoice.amountPaidCents, paymentModalInvoice.adjustments);
    if (amtCents > totals.balanceDueCents) return showToast(`Overpayment blocked: max ${formatCents(totals.balanceDueCents, cur)}.`, 'error');
    const receiptNo = allocateNumber('receipt', 'REC-2026-');
    setInvoices(invoices.map((inv) => inv.id === paymentModalInvoice.id ? {
      ...inv,
      amountPaidCents: (inv.amountPaidCents || 0) + amtCents,
      payments: [...(inv.payments || []), { id: `pay-${Date.now()}`, date: todaySASTISO(), amountCents: amtCents, method: paymentMethod, receiptNo }],
    } : inv));
    logAudit('RECORD_PAYMENT', 'invoice', `${formatCents(amtCents, cur)} (${receiptNo})`);
    setPaymentModalInvoice(null);
    setPaymentAmountCents(0);
    showToast(`Payment recorded • ${receiptNo}`);
  };

  const handleAddAdjustment = () => {
    if (!canMutate || !adjModalInvoice) return showToast('Accountant role is read-only.', 'error');
    const cur = adjModalInvoice.currency || settings.currency || 'ZAR';
    const amtCents = Math.round(Number(adjAmountCents) || 0);
    if (amtCents <= 0) return showToast('Enter a positive amount.', 'error');

    const vatMode = effectiveVatMode(adjModalInvoice, adjModalInvoice.snapshot?.business);
    const currentTotals = calcDocTotalsCents(adjModalInvoice.items, adjModalInvoice.vatRate, vatMode, adjModalInvoice.amountPaidCents, adjModalInvoice.adjustments);

    if (adjKind === 'credit_note' && amtCents > currentTotals.balanceDueCents) {
      return showToast(`Credit note blocked: cannot exceed remaining balance (${formatCents(currentTotals.balanceDueCents, cur)}).`, 'error');
    }

    const num = allocateNumber(adjKind, adjKind === 'credit_note' ? 'CN-2026-' : 'DN-2026-');
    const baseGross = Math.max(1, currentTotals.netCents + currentTotals.vatCents);
    const noteVatCents = vatMode === 'none' ? 0 : roundHalfUpDiv(amtCents * currentTotals.vatCents, baseGross);
    const noteNetCents = amtCents - noteVatCents;

    const newAdj = {
      id: `adj-${Date.now()}`,
      number: num,
      kind: adjKind,
      amountCents: amtCents,
      netCents: noteNetCents,
      vatCents: noteVatCents,
      reason: adjReason || (adjKind === 'credit_note' ? 'Credit adjustment' : 'Debit adjustment'),
      date: todaySASTISO(),
    };

    if (adjKind === 'credit_note' && adjModalInvoice.stockDeducted) {
      const returned = returnableLines(adjModalInvoice)
        .map((line) => ({ productId: line.productId, qty: Math.min(line.max, Math.max(0, Number(returnQty[line.productId]) || 0)) }))
        .filter((r) => r.qty > 0);
      if (returned.length) {
        newAdj.returned = returned;
        changeStock(returned, 1);
      }
    }
    setReturnQty({});

    setInvoices(invoices.map((inv) => inv.id === adjModalInvoice.id ? {
      ...inv,
      adjustments: [...(inv.adjustments || []), newAdj],
    } : inv));
    logAudit('ADD_ADJUSTMENT', 'invoice', `${num} (${formatCents(amtCents, cur)}) on ${adjModalInvoice.number}`);
    setAdjModalInvoice(null);
    setAdjAmountCents(0);
    setAdjReason('');
    showToast(`${num} issued (tax adjusted)`);
  };

  const saveCustomer = (e) => {
    e.preventDefault();
    if (!canMutate) return showToast('Read-only role.', 'error');
    if (!customerForm.name.trim()) return showToast('Customer name required.', 'error');
    if (customerForm.id) {
      setCustomers(customers.map((c) => (c.id === customerForm.id ? { ...c, ...customerForm } : c)));
      logAudit('UPDATE_CUSTOMER', 'customer', customerForm.name);
      showToast('Customer updated');
    } else {
      const created = { ...customerForm, id: `c-${Date.now()}`, archived: false };
      setCustomers([created, ...customers]);
      logAudit('CREATE_CUSTOMER', 'customer', created.name);
      showToast('Customer added');
    }
    setCustomerForm({ id: '', name: '', contact: '', email: '', phone: '', countryCode: settings.countryCode || 'ZA', address: '', vatNo: '' });
  };

  const saveProduct = (e) => {
    e.preventDefault();
    if (!canMutate) return showToast('Read-only role.', 'error');
    if (!productForm.name.trim()) return showToast('Item name required.', 'error');
    const code = (productForm.barcode || '').trim();
    if (code && products.some((p) => p.id !== productForm.id && p.barcode === code)) return showToast('Another item already uses that barcode.', 'error');
    if (productForm.id) {
      setProducts(products.map((p) => (p.id === productForm.id ? { ...p, ...productForm } : p)));
      logAudit('UPDATE_PRODUCT', 'product', productForm.name);
      showToast('Product updated');
    } else {
      const created = { ...productForm, id: `p-${Date.now()}`, sku: productForm.sku || `SKU-${Date.now().toString().slice(-4)}`, archived: false };
      setProducts([created, ...products]);
      logAudit('CREATE_PRODUCT', 'product', created.name);
      showToast('Product added');
    }
    setProductForm({ id: '', sku: '', name: '', type: 'Service', unitPriceCents: 0, costPriceCents: 0, taxTreatment: 'standard', stock: 10, lowStock: 5 });
  };

  const saveExpense = (e) => {
    e.preventDefault();
    if (!canMutate) return showToast('Read-only role.', 'error');
    if (!expenseForm.supplier.trim()) return showToast('Supplier required.', 'error');
    const computedVat = expenseForm.hasValidTaxInvoice
      ? roundHalfUpDiv(expenseForm.amountCents * settings.defaultVatRate, 100 + settings.defaultVatRate)
      : 0;
    const payload = { ...expenseForm, currency: expenseForm.currency || settings.currency || 'ZAR', vatCents: computedVat };
    if (expenseForm.id) {
      setExpenses(expenses.map((ex) => (ex.id === expenseForm.id ? { ...ex, ...payload } : ex)));
      logAudit('UPDATE_EXPENSE', 'expense', payload.supplier);
      showToast('Expense updated');
    } else {
      const created = { ...payload, id: `e-${Date.now()}`, archived: false };
      setExpenses([created, ...expenses]);
      logAudit('CREATE_EXPENSE', 'expense', created.supplier);
      showToast('Expense added');
    }
    setExpenseForm({ id: '', date: todaySASTISO(), currency: settings.currency || 'ZAR', category: 'Supplies', supplier: '', description: '', amountCents: 0, vatCents: 0, hasValidTaxInvoice: true, method: 'EFT', recurring: false });
  };

  const saveQuote = (e) => {
    e.preventDefault();
    if (!canMutate) return showToast('Read-only role.', 'error');
    const qCur = quoteForm.currency || settings.currency || 'ZAR';
    if (quoteForm.id) {
      setQuotes(quotes.map((q) => (q.id === quoteForm.id ? {
        ...q,
        customerId: quoteForm.customerId,
        currency: qCur,
        issueDate: quoteForm.issueDate,
        validUntil: quoteForm.validUntil,
        notes: quoteForm.notes,
        items: [{ discount: 0, taxTreatment: 'standard', ...q.items[0], id: q.items[0]?.id || 'ql-new', productId: quoteForm.productId || '', description: quoteForm.description, qty: Number(quoteForm.qty) || 1, unitPriceCents: quoteForm.unitPriceCents }, ...q.items.slice(1)],
      } : q)));
      logAudit('UPDATE_QUOTE', 'quote', quoteForm.id);
      showToast('Quote updated');
    } else {
      const num = allocateNumber('quote', 'QUO-2026-');
      const created = {
        id: `q-${Date.now()}`, number: num, customerId: quoteForm.customerId, currency: qCur, issueDate: quoteForm.issueDate, validUntil: quoteForm.validUntil,
        status: 'sent', vatRate: settings.defaultVatRate, vatMode: settings.isVatRegistered ? 'exclusive' : 'none', convertedInvoiceId: null, archived: false,
        items: [{ id: `ql-${Date.now()}`, productId: quoteForm.productId || '', description: quoteForm.description, qty: Number(quoteForm.qty) || 1, unitPriceCents: quoteForm.unitPriceCents, discount: 0, taxTreatment: 'standard' }],
        notes: quoteForm.notes,
      };
      setQuotes([created, ...quotes]);
      logAudit('CREATE_QUOTE', 'quote', num);
      showToast(`Created ${num}`);
    }
    setQuoteForm({ id: '', customerId: customers[0]?.id || 'c1', currency: settings.currency || 'ZAR', issueDate: todaySASTISO(), validUntil: addDaysISO(todaySASTISO(), 14), description: 'Consulting Service', qty: 1, unitPriceCents: 150000, notes: '' });
  };

  const saveJobCard = (e) => {
    e.preventDefault();
    if (!canMutate) return showToast('Read-only role.', 'error');
    if (jobCardForm.id) {
      setJobCards(jobCards.map((jc) => (jc.id === jobCardForm.id ? {
        ...jc,
        customerId: jobCardForm.customerId,
        vehicle: jobCardForm.vehicle,
        reg: jobCardForm.reg,
        mileage: jobCardForm.mileage,
        status: jobCardForm.status,
        items: [{ qty: 1, discount: 0, taxTreatment: 'standard', ...jc.items[0], id: jc.items[0]?.id || 'jci-new', description: jobCardForm.serviceDesc, unitPriceCents: jobCardForm.unitPriceCents }, ...jc.items.slice(1)],
      } : jc)));
      logAudit('UPDATE_JOB_CARD', 'job_card', jobCardForm.id);
      showToast('Job card updated');
    } else {
      const jobNo = allocateNumber('job_card', 'JC-2026-');
      const created = {
        id: `jc-${Date.now()}`, jobNo, customerId: jobCardForm.customerId, vehicle: jobCardForm.vehicle || 'Fleet Vehicle',
        reg: jobCardForm.reg || 'GP 000', mileage: jobCardForm.mileage || '0 km', status: jobCardForm.status, convertedInvoiceId: null, archived: false,
        items: [{ id: `jci-${Date.now()}`, description: jobCardForm.serviceDesc, qty: 1, unitPriceCents: jobCardForm.unitPriceCents, discount: 0, taxTreatment: 'standard' }],
      };
      setJobCards([created, ...jobCards]);
      logAudit('CREATE_JOB_CARD', 'job_card', jobNo);
      showToast(`Created ${jobNo}`);
    }
    setJobCardForm({ id: '', customerId: customers[0]?.id || 'c1', vehicle: '', reg: '', mileage: '', serviceDesc: 'Standard Service', unitPriceCents: 185000, status: 'in_progress' });
  };

  const toggleArchive = (setter, list, id, label) => {
    if (!canMutate) return showToast('Read-only role.', 'error');
    const target = list.find((x) => x.id === id);
    setter(list.map((x) => (x.id === id ? { ...x, archived: !x.archived } : x)));
    logAudit(target?.archived ? 'RESTORE' : 'ARCHIVE', label, id);
    showToast(target?.archived ? `${label} restored` : `${label} archived`);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return showToast('Choose an image file.', 'error');
    if (file.size > 500 * 1024) return showToast('Logo must be under 500 KB.', 'error');
    const reader = new FileReader();
    reader.onload = () => {
      const id = `logo-${Date.now()}`;
      setLogos((prev) => ({ ...prev, [id]: String(reader.result) }));
      setSettings((s) => ({ ...s, logoId: id }));
      showToast('Logo added');
    };
    reader.readAsDataURL(file);
  };

  const buildShareText = (inv) => {
    const cust = inv.snapshot?.customer || getCustomer(inv.customerId);
    const biz = inv.snapshot?.business || settings;
    const cur = inv.currency || biz.currency || 'ZAR';
    const t = calcDocTotalsCents(inv.items, inv.vatRate, effectiveVatMode(inv, inv.snapshot?.business), inv.amountPaidCents, inv.adjustments);
    return `Hi ${cust.contact || cust.name}, here are the details of invoice ${inv.number} from ${biz.businessName}. Total ${formatCents(t.totalCents, cur)}, balance due ${formatCents(t.balanceDueCents, cur)} by ${formatSADate(inv.dueDate, settings.locale)}. EFT: ${biz.bankName}, Acc ${biz.accountNumber}, Branch ${biz.branchCode}, Ref ${inv.number}.`;
  };

  const returnableLines = (inv) => {
    const sold = quantitiesByProduct(inv.items);
    const back = quantitiesByProduct((inv.adjustments || []).flatMap((a) => a.returned || []));
    return Object.keys(sold)
      .map((productId) => {
        const product = products.find((p) => p.id === productId);
        return { productId, name: product?.name || 'Item', type: product?.type, max: sold[productId] - (back[productId] || 0) };
      })
      .filter((l) => l.type === 'Product' && l.max > 0);
  };

  const changeReturnQty = (inv, productId, qty) => {
    const next = { ...returnQty, [productId]: qty };
    setReturnQty(next);
    const mode = effectiveVatMode(inv, inv.snapshot?.business);
    const lines = returnableLines(inv).flatMap((l) => {
      const sold = inv.items.find((it) => it.productId === l.productId);
      const q = Math.min(l.max, Math.max(0, Number(next[l.productId]) || 0));
      return q ? [{ ...sold, qty: q }] : [];
    });
    setAdjAmountCents(calcDocTotalsCents(lines, inv.vatRate, mode).totalCents);
  };

  const saleVatMode = settings.isVatRegistered ? (settings.pricesIncludeVat ? 'inclusive' : 'exclusive') : 'none';
  const cartTotals = calcDocTotalsCents(cart, settings.defaultVatRate, saleVatMode);

  const addToCart = (product) => {
    const inCart = cart.find((r) => r.productId === product.id)?.qty || 0;
    if (product.type === 'Product' && inCart + 1 > product.stock) return showToast(`Only ${product.stock} of ${product.name} in stock.`, 'error');
    setCart(inCart
      ? cart.map((r) => (r.productId === product.id ? { ...r, qty: r.qty + 1 } : r))
      : [...cart, { id: `sale-${product.id}`, productId: product.id, description: product.name, qty: 1, unitPriceCents: product.unitPriceCents, discount: 0, taxTreatment: product.taxTreatment || 'standard' }]);
  };

  const scanBarcode = (e) => {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;
    const product = products.find((p) => !p.archived && (p.barcode === code || p.sku === code));
    if (!product) return showToast(`No item with barcode ${code}.`, 'error');
    addToCart(product);
    setBarcodeInput('');
  };

  const completeSale = (method) => {
    if (!canMutate) return showToast('Accountant role is read-only.', 'error');
    if (!cart.length) return;
    const short = findStockShortage(cart);
    if (short) return showToast(`Only ${short.stock} of ${short.name} in stock.`, 'error');
    const total = cartTotals.totalCents;
    const cur = settings.currency || 'ZAR';
    if (cur === 'ZAR' && saleVatMode !== 'none' && total > 500000) return showToast('Above R5,000 a full tax invoice is needed.', 'error');
    const num = allocateNumber('invoice', 'INV-2026-');
    const receiptNo = allocateNumber('receipt', 'REC-2026-');
    const today = todaySASTISO();
    const sale = {
      id: `inv-${Date.now()}`, number: num, customerId: '', currency: cur, issueDate: today, dueDate: today, status: 'issued', issuedAt: new Date().toISOString(),
      snapshot: buildSnapshot({ name: 'Walk-in customer' }, settings, cur), vatRate: settings.defaultVatRate, vatMode: saleVatMode,
      amountPaidCents: total, sourceQuoteId: null, sourceJobCardId: null, archived: false, stockDeducted: true,
      items: cart, adjustments: [], payments: [{ id: `pay-${Date.now()}`, date: today, amountCents: total, method, receiptNo }], notes: `Paid by ${method}. Receipt ${receiptNo}.`,
    };
    changeStock(cart, -1);
    setInvoices([sale, ...invoices]);
    setCart([]);
    logAudit('QUICK_SALE', 'invoice', `${num} ${formatCents(total, cur)} (${method})`);
    showToast(`Sale complete: ${formatCents(total, cur)} by ${method}`);
  };

  const cashToday = invoices
    .filter((i) => i.status !== 'void')
    .flatMap((i) => i.payments || [])
    .filter((p) => p.method === 'Cash' && p.date === todaySASTISO())
    .reduce((s, p) => s + (p.amountCents || 0), 0);

  const createPurchaseOrder = (product) => {
    if (!canMutate) return showToast('Accountant role is read-only.', 'error');
    const number = allocateNumber('po', 'PO-2026-');
    setPurchaseOrders([{ id: `po-${Date.now()}`, number, supplier: supplierName || 'Supplier', productId: product.id, item: product.name, qty: 10, received: false }, ...purchaseOrders]);
    showToast(`${number} created`);
  };

  const receivePurchaseOrder = (po) => {
    if (!canMutate || po.received) return;
    changeStock([po], 1);
    setPurchaseOrders(purchaseOrders.map((x) => (x.id === po.id ? { ...x, received: true } : x)));
    showToast(`${po.number} received, stock updated`);
  };

  const billOnce = (record, setList, list, key, description, cents) => {
    const existing = (record.billed || {})[key];
    if (existing && invoices.some((i) => i.id === existing)) {
      setSelectedInvoiceId(existing);
      setIsEditingInvoice(true);
      setPortalTab('invoices');
      return showToast('Already billed. Opened that invoice.');
    }
    if (cents <= 0) return showToast('Set an amount first.', 'error');
    const id = createDraft([{ id: `li-${Date.now()}`, productId: '', description, qty: 1, unitPriceCents: cents, discount: 0, taxTreatment: 'standard' }], { customerId: record.customerId, currency: settings.currency });
    if (id) setList(list.map((x) => (x.id === record.id ? { ...x, billed: { ...(x.billed || {}), [key]: id } } : x)));
  };

  const addRecord = (e, form, setForm, list, setList, blank) => {
    e.preventDefault();
    if (!canMutate) return showToast('Accountant role is read-only.', 'error');
    if (!form.name.trim()) return showToast('Name required.', 'error');
    setList([{ ...form, id: `rec-${Date.now()}` }, ...list]);
    setForm(blank);
    showToast('Added');
  };

  const patchRecord = (list, setList, id, patch) => {
    if (!canMutate) return showToast('Accountant role is read-only.', 'error');
    setList(list.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  };

  const addPartToJobCard = (jc, productId) => {
    const p = products.find((x) => x.id === productId);
    if (!p) return;
    patchRecord(jobCards, setJobCards, jc.id, { items: [...jc.items, { id: `jci-${Date.now()}`, productId: p.id, description: p.name, qty: 1, unitPriceCents: p.unitPriceCents, discount: 0, taxTreatment: p.taxTreatment || 'standard' }] });
  };

  const copyText = (text, label = 'Copied') => {
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    showToast(label);
  };

  // ============================================================================
  // FIRST-RUN INDUSTRY & REGION PICKER
  // ============================================================================
  if (!settings.onboardingComplete && appView === 'portal') {
    return (
      <div className="min-h-screen bg-[#F3F6F9] flex items-center justify-center p-4">
        <div className="max-w-3xl w-full bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <BrandLogo variant="light" showTagline />
          <div>
            <h1 className="text-2xl font-extrabold text-[#10264B]">What kind of business do you run?</h1>
            <p className="text-sm text-slate-600 mt-1">Your menu shows the matching tools. You can change country, currency, and tax labels in Settings.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {INDUSTRIES.map((ind) => (
              <button key={ind.id} onClick={() => setSettings({ ...settings, industryType: ind.id })} className={`text-left p-4 rounded-xl border cursor-pointer ${settings.industryType === ind.id ? 'border-[#079AA8] bg-cyan-50' : 'border-slate-200'}`}>
                <div className="font-bold text-sm text-[#10264B]">{ind.label}</div>
                <div className="text-xs text-slate-600 mt-1">{ind.desc}</div>
              </button>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Default Currency</span>
              <select value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.target.value, reportingCurrency: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2">
                {Object.keys(CURRENCY_CATALOG).map((c) => <option key={c} value={c}>{CURRENCY_CATALOG[c].name}</option>)}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Tax Label</span>
              <input value={settings.taxLabel} onChange={(e) => setSettings({ ...settings, taxLabel: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" placeholder="VAT / GST / Sales Tax" />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={settings.isVatRegistered} onChange={(e) => setSettings({ ...settings, isVatRegistered: e.target.checked })} />
            My business is tax/VAT-registered
          </label>
          <button onClick={() => setSettings({ ...settings, onboardingComplete: true })} className="bg-[#10264B] text-white px-6 py-2.5 rounded-xl text-sm font-bold cursor-pointer">Enter Workspace</button>
        </div>
      </div>
    );
  }

  // ============================================================================
  // MARKETING WEBSITE
  // ============================================================================
  if (appView === 'website') {
    const featureTabs = [
      { id: 'invoicing', label: 'Invoicing & Quotes', title: 'Multi-Currency Invoices, Snapshots & Quotes', desc: 'Retain each document currency permanently, lock issued invoices with snapshots, and issue VAT/tax-adjusted Credit/Debit Notes.' },
      { id: 'payments', label: 'Payments & Overdue Centre', title: 'Know Who Owes You — Including Part-Paid Late Invoices', desc: 'Overpayment protection, gapless receipts, and a dedicated Overdue Centre flagging part-paid past-due balances.' },
      { id: 'expenses', label: 'Expenses & Tax Reports', title: 'Currency-Separated Reporting & FX Snapshots', desc: 'Never combine currencies silently; optionally view converted totals with clearly labeled exchange rates.' },
      { id: 'industry', label: 'Job Cards & Supabase', title: 'Workshop Workflows + Role-Based Database', desc: 'Convert finished job cards once into draft invoices and enforce Owner/Staff/Accountant permissions.' },
    ];
    const industries = [
      { id: 'automotive', name: 'Mechanics & Auto Workshops', icon: Car, pain: 'Paper job cards and reg numbers get lost.', solution: 'Convert finished job cards once into draft invoices with vehicle metadata.' },
      { id: 'construction', name: 'Construction & Contractors', icon: HardHat, pain: 'Disputed progress adjustments.', solution: 'Keep issued invoices locked and issue printable Credit/Debit Notes.' },
      { id: 'freelancers', name: 'Freelancers & Consultants', icon: Briefcase, pain: 'Multi-currency client billing.', solution: 'Issue invoices in ZAR, USD, EUR, GBP, or any ISO 4217 currency.' },
      { id: 'retail', name: 'Retail Businesses', icon: ShoppingBag, pain: 'Low stock surprises.', solution: 'Track cost vs selling prices and archive discontinued items.' },
      { id: 'cleaning', name: 'Cleaning Companies', icon: SprayCan, pain: 'Missing supplier tax proof.', solution: 'Flag valid tax invoices before claiming input tax.' },
      { id: 'agencies', name: 'Digital Agencies', icon: Laptop, pain: 'Partial retainers going overdue.', solution: 'Flag part-paid past-due invoices as Overdue automatically.' },
    ];
    const faqs = [
      { q: 'Do historical invoices change when I switch default currency?', a: 'No. Every invoice retains its own currency and snapshot from the time it was issued.' },
      { q: 'How does the 7-day free trial work?', a: 'New workspaces start with a 7-day trial countdown, followed by a free plan with clearly disclosed non-intrusive notices outside documents.' },
      { q: 'Are payment gateways enabled before setup?', a: 'No. Paystack, PayFast, Stripe, and PayPal stay gated until configured and tested in your environment.' },
    ];
    const currentFeature = featureTabs.find((t) => t.id === activeFeatureTab) || featureTabs[0];
    const currentInd = industries.find((i) => i.id === activeIndustry) || industries[0];
    const CurrentIndIcon = currentInd.icon;

    return (
      <div className="min-h-screen bg-[#F3F6F9] text-[#172235]">
        <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <BrandLogo variant="light" showTagline />
            <div className="flex items-center gap-3">
              <button onClick={() => setAppView('portal')} className="bg-[#079AA8] text-white text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer">Open Portal</button>
            </div>
          </div>
        </header>
        <section className="bg-[#10264B] text-white py-16">
          <div className="max-w-7xl mx-auto px-4 grid md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1 rounded-full text-xs font-semibold text-[#D9A52D]">getbetterinvoices.com • International Multi-Currency Ledger</div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">Invoice Better. Manage Smarter.</h1>
              <p className="text-slate-300 text-base sm:text-lg">Immutable issued invoices, 20+ ISO 4217 currencies, VAT/tax-aware credit/debit notes, and Supabase RLS readiness.</p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button onClick={() => setAppView('portal')} className="bg-[#079AA8] text-white font-semibold px-5 py-3 rounded-xl inline-flex items-center gap-2 cursor-pointer">Launch Workspace <ArrowRight className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="md:col-span-5 bg-white text-[#172235] rounded-2xl p-6 space-y-3 shadow-xl">
              <div className="text-xs font-bold uppercase text-slate-500">Live Ledger Snapshot ({reportingCode})</div>
              <div className="flex justify-between text-sm"><span>Overdue Balance</span><span className="font-extrabold text-rose-700 tabular">{formatCents(metrics.overdueCents, reportingCode)}</span></div>
              <div className="flex justify-between text-sm"><span>Estimated Profit</span><span className="font-extrabold text-[#D9A52D] tabular">{formatCents(metrics.estimatedProfitCents, reportingCode)}</span></div>
              <div className="flex justify-between text-sm"><span>Net {settings.taxLabel}</span><span className="font-extrabold text-[#10264B] tabular">{formatCents(metrics.netVatCents, reportingCode)}</span></div>
            </div>
          </div>
        </section>
        <section className="max-w-7xl mx-auto px-4 py-14 space-y-10">
          <div className="flex flex-wrap gap-2">
            {featureTabs.map((t) => (
              <button key={t.id} onClick={() => setActiveFeatureTab(t.id)} className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${activeFeatureTab === t.id ? 'bg-[#10264B] text-white' : 'bg-white border border-slate-200'}`}>{t.label}</button>
            ))}
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="text-2xl font-extrabold text-[#10264B]">{currentFeature.title}</h2>
            <p className="text-slate-600 mt-2">{currentFeature.desc}</p>
          </div>
          <div className="grid md:grid-cols-12 gap-6">
            <div className="md:col-span-5 space-y-2">
              {industries.map((ind) => {
                const Icon = ind.icon;
                return (
                  <button key={ind.id} onClick={() => setActiveIndustry(ind.id)} className={`w-full text-left px-4 py-3 rounded-xl flex items-center gap-3 text-sm font-semibold cursor-pointer ${activeIndustry === ind.id ? 'bg-[#10264B] text-white' : 'bg-white border border-slate-200'}`}>
                    <Icon className="w-4 h-4" /> {ind.name}
                  </button>
                );
              })}
            </div>
            <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <div className="flex items-center gap-2 font-extrabold text-xl text-[#10264B]"><CurrentIndIcon className="w-5 h-5 text-[#079AA8]" /> {currentInd.name}</div>
              <p className="text-sm text-rose-800 bg-rose-50 p-3 rounded-lg">{currentInd.pain}</p>
              <p className="text-sm text-emerald-900 bg-emerald-50 p-3 rounded-lg">{currentInd.solution}</p>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-between">
              <div><div className="font-extrabold text-lg text-[#10264B]">Pro Plan Pricing (ZAR)</div><div className="text-xs text-slate-500">7-day trial • Ad-free invoicing, snapshots, credit/debit notes</div></div>
              <button onClick={() => setAnnualBilling(!annualBilling)} className="px-4 py-2 rounded-lg bg-[#10264B] text-white text-sm font-bold tabular cursor-pointer">
                {annualBilling ? 'R 1,290 / yr' : 'R 129 / mo'}
              </button>
            </div>
            <div className="space-y-2">
              {faqs.map((f, i) => (
                <div key={i} className="bg-white rounded-xl border border-slate-200 p-4">
                  <button onClick={() => setOpenFaq(openFaq === i ? -1 : i)} className="w-full flex justify-between font-bold text-sm text-[#10264B] cursor-pointer">
                    <span>{f.q}</span><ChevronDown className="w-4 h-4" />
                  </button>
                  {openFaq === i && <p className="text-sm text-slate-600 mt-2">{f.a}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================================
  // PORTAL NAVIGATION
  // ============================================================================
  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'overdue', label: 'Overdue Centre', icon: AlertTriangle },
    { id: 'invoices', label: 'Invoices', icon: FileText },
    { id: 'quotations', label: 'Quotations', icon: FileCheck },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'products', label: 'Products & Stock', icon: Package },
    { id: 'expenses', label: 'Expenses', icon: Receipt },
    ...(INDUSTRY_TOOLS[settings.industryType] ? [INDUSTRY_TOOLS[settings.industryType]] : []),
    { id: 'reports', label: `Reports & ${settings.taxLabel}`, icon: BarChart3 },
    { id: 'assistant', label: 'Ledger Helper', icon: Sparkles },
    { id: 'settings', label: 'Settings, Auth & Audit', icon: Settings },
  ];

  const selectedInvoice = invoices.find((i) => i.id === selectedInvoiceId) || invoices[0];
  const isSelectedLocked = selectedInvoice?.status !== 'draft';
  const selectedCurrency = selectedInvoice?.currency || selectedInvoice?.snapshot?.business?.currency || settings.currency || 'ZAR';

  const updateDraftInvoice = (patch) => {
    if (!canMutate) return showToast('Accountant role is read-only.', 'error');
    if (selectedInvoice.status !== 'draft') return showToast('Issued invoices are locked.', 'error');
    setInvoices(invoices.map((inv) => (inv.id === selectedInvoice.id ? { ...inv, ...patch } : inv)));
  };

  return (
    <div className="min-h-screen flex bg-[#F3F6F9] text-[#172235]">
      <aside className={`no-print hidden lg:flex flex-col bg-[#10264B] text-white transition-all shrink-0 ${sidebarOpen ? 'w-64' : 'w-20'}`}>
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          {sidebarOpen ? <BrandLogo variant="dark" size="sm" /> : <div className="mx-auto font-extrabold text-[#079AA8] text-xl">G</div>}
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer">
            {sidebarOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
        <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => { setPortalTab(item.id); setIsEditingInvoice(false); setPrintAdjDoc(null); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  portalTab === item.id ? 'bg-[#079AA8] text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {sidebarOpen && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-white/10">
          <button onClick={() => setAppView('website')} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:bg-white/10 cursor-pointer">
            <LogOut className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>Marketing Website</span>}
          </button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileMenuOpen(false)}></div>
          <div className="relative w-72 bg-[#10264B] text-white flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <BrandLogo variant="dark" size="sm" />
              <button onClick={() => setMobileMenuOpen(false)} className="p-2 text-slate-300"><X className="w-5 h-5" /></button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.id} onClick={() => { setPortalTab(item.id); setMobileMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200">
                    <Icon className="w-5 h-5" /> {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-slate-100 text-[#10264B]"><Menu className="w-5 h-5" /></button>
            <div className="hidden sm:flex items-center gap-2 bg-[#F3F6F9] border border-slate-200 rounded-lg px-3 py-1.5 w-56">
              <Search className="w-4 h-4 text-slate-400" />
              <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search invoices..." className="bg-transparent text-xs outline-none w-full" />
            </div>
            <select value={role} onChange={(e) => setRole(e.target.value)} className="text-xs font-semibold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-[#10264B]">
              <option value="owner">Owner</option>
              <option value="staff">Staff</option>
              <option value="accountant">Accountant (Read-Only)</option>
            </select>
            <span className="hidden xl:inline text-[11px] text-slate-500 tabular">SAST: {todaySASTISO()}</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-1 text-xs bg-[#F3F6F9] border border-slate-200 rounded-lg p-1">
              {['trial', 'pro', 'free'].map((m) => (
                <button key={m} onClick={() => setPlanMode(m)} className={`px-2.5 py-1 rounded-md font-semibold uppercase cursor-pointer ${planMode === m ? 'bg-[#10264B] text-white' : 'text-slate-600'}`}>{m}</button>
              ))}
            </div>
            <button onClick={handleNewInvoice} disabled={!canMutate} className="inline-flex items-center gap-1.5 bg-[#079AA8] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-lg cursor-pointer">
              <Plus className="w-4 h-4" /> New Invoice
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {/* OVERVIEW DASHBOARD */}
          {portalTab === 'overview' && (
            <div className="space-y-6">
              <SponsoredBanner planMode={planMode} trialDaysLeft={trialDaysLeft} onUpgrade={() => setPortalTab('settings')} />

              <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Globe className="w-4 h-4 text-[#079AA8]" />
                  <span className="font-bold text-[#10264B]">Reporting Currency:</span>
                  <select
                    value={reportingCode}
                    onChange={(e) => setSettings({ ...settings, reportingCurrency: e.target.value })}
                    className="border border-slate-300 rounded-lg px-2 py-1 font-semibold"
                  >
                    {Object.keys(CURRENCY_CATALOG).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <label className="inline-flex items-center gap-1.5 ml-2 cursor-pointer">
                    <input type="checkbox" checked={convertByFxInReports} onChange={(e) => setConvertByFxInReports(e.target.checked)} />
                    Convert other currencies using FX snapshot ({fxState.source})
                  </label>
                </div>
                <button onClick={fetchLiveFxRates} disabled={fxLoading} className="inline-flex items-center gap-1 text-[#079AA8] font-semibold cursor-pointer">
                  <RefreshCw className={`w-3.5 h-3.5 ${fxLoading ? 'animate-spin' : ''}`} /> Refresh FX
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { label: `Total Invoiced (${reportingCode})`, value: metrics.totalInvoicedCents, sub: `This month: ${formatCents(metrics.monthInvoicedCents, reportingCode)}`, accent: 'border-l-[#10264B]', color: 'text-[#10264B]' },
                  { label: `Payments Received (${reportingCode})`, value: metrics.totalPaidCents, sub: `This month: ${formatCents(metrics.monthPaidCents, reportingCode)}`, accent: 'border-l-emerald-500', color: 'text-emerald-700' },
                  { label: `Overdue Balance (${reportingCode})`, value: metrics.overdueCents, sub: `${metrics.overdueInvoices.length} invoice(s) past due (incl. part-paid)`, accent: 'border-l-rose-500', color: 'text-rose-700' },
                  { label: `Outstanding Balance (${reportingCode})`, value: metrics.outstandingCents, sub: 'Unpaid + partial balances', accent: 'border-l-[#079AA8]', color: 'text-[#079AA8]' },
                  { label: `Total Expenses (${reportingCode})`, value: metrics.totalExpensesCents, sub: `This month: ${formatCents(metrics.monthExpensesCents, reportingCode)}`, accent: 'border-l-slate-400', color: 'text-slate-800' },
                  { label: `Estimated Profit (${reportingCode})`, value: metrics.estimatedProfitCents, sub: `This month: ${formatCents(metrics.monthEstimatedProfitCents, reportingCode)}`, accent: 'border-l-[#D9A52D]', color: 'text-[#D9A52D]' },
                ].map((kpi, i) => (
                  <div key={i} className={`bg-white rounded-xl border border-slate-200 border-l-4 ${kpi.accent} p-5`}>
                    <div className="text-xs font-semibold text-slate-500 uppercase">{kpi.label}</div>
                    <div className={`text-2xl font-extrabold tabular mt-1.5 ${kpi.color}`}>{formatCents(kpi.value, reportingCode)}</div>
                    <div className="text-[11px] text-slate-500 mt-1.5 tabular">{kpi.sub}</div>
                  </div>
                ))}
              </div>

              {Object.keys(metrics.byCurrency).length > 0 && (
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                  <div className="text-xs font-bold uppercase text-slate-500">Totals Grouped by Original Currency (Unconverted)</div>
                  <div className="flex flex-wrap gap-3 text-xs tabular">
                    {Object.entries(metrics.byCurrency).map(([code, b]) => (
                      <div key={code} className="rounded-lg bg-[#F3F6F9] border border-slate-200 px-3 py-2">
                        <span className="font-extrabold text-[#10264B] mr-2">{code}:</span>
                        Invoiced {formatCents(b.invoiced, code)} • Paid {formatCents(b.paid, code)} • Due {formatCents(b.outstanding, code)} • Expenses {formatCents(b.expenses, code)}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {settings.industryType === 'freelancers' && (
                <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 text-sm">
                  <h2 className="font-extrabold text-[#10264B]">Tax Set-Aside Guide</h2>
                  <label className="flex items-center gap-2 text-xs">Set aside
                    <input type="number" min="0" max="60" value={settings.taxReservePct} onChange={(e) => setSettings({ ...settings, taxReservePct: Number(e.target.value) })} className="w-16 border border-slate-300 rounded px-2 py-1" />% of estimated profit
                  </label>
                  <div className="text-2xl font-extrabold tabular">{formatCents(Math.max(0, Math.round((metrics.estimatedProfitCents * settings.taxReservePct) / 100)), reportingCode)}</div>
                  <p className="text-xs text-slate-500">Planning estimate only, not tax filing advice.</p>
                </div>
              )}

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-[#10264B]">Past-Due & Part-Paid Watchlist</h2>
                  <button onClick={() => setPortalTab('overdue')} className="text-xs font-semibold text-[#079AA8] cursor-pointer">Open Overdue Centre →</button>
                </div>
                {metrics.overdueInvoices.length === 0 ? (
                  <p className="text-sm text-slate-500">No overdue invoices.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {metrics.overdueInvoices.map((inv) => (
                      <div key={inv.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div>
                          <span className="font-bold text-[#10264B]">{inv.number}</span> • {getCustomer(inv.customerId).name}
                          <span className="ml-2 text-xs text-rose-700 font-semibold">{inv.daysLate}d late</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="tabular font-bold text-rose-700">{formatCents(inv.balanceDueCents, inv.currency || 'ZAR')}</span>
                          <button onClick={() => { setSelectedInvoiceId(inv.id); setIsEditingInvoice(true); setPortalTab('invoices'); }} className="text-xs font-semibold text-[#079AA8] cursor-pointer">View</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* OVERDUE CENTRE */}
          {portalTab === 'overdue' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-extrabold text-[#10264B]">Overdue Centre</h1>
                <span className="text-sm font-bold text-rose-700 tabular">Total Overdue ({reportingCode}): {formatCents(metrics.overdueCents, reportingCode)}</span>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F3F6F9] text-xs font-semibold text-left">
                    <tr>
                      <th className="px-4 py-3">Invoice</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Due Date</th>
                      <th className="px-4 py-3">Days Late</th>
                      <th className="px-4 py-3 text-right">Paid</th>
                      <th className="px-4 py-3 text-right">Balance Due</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {metrics.overdueInvoices.map((inv) => {
                      const cur = inv.currency || 'ZAR';
                      return (
                        <tr key={inv.id}>
                          <td className="px-4 py-3 font-bold text-[#10264B]">{inv.number}</td>
                          <td className="px-4 py-3">{getCustomer(inv.customerId).name}</td>
                          <td className="px-4 py-3 text-xs">{formatSADate(inv.dueDate, settings.locale)}</td>
                          <td className="px-4 py-3 text-xs font-bold text-rose-700">{inv.daysLate}d</td>
                          <td className="px-4 py-3 text-right tabular text-emerald-700">{formatCents(inv.amountPaidCents || 0, cur)}</td>
                          <td className="px-4 py-3 text-right tabular font-extrabold text-rose-700">{formatCents(inv.balanceDueCents, cur)}</td>
                          <td className="px-4 py-3 text-right space-x-2">
                            <button onClick={() => copyText(buildWhatsAppReminder(inv), 'WhatsApp reminder copied')} className="text-xs font-semibold text-emerald-700 cursor-pointer">Copy Reminder</button>
                            <button onClick={() => { setPaymentModalInvoice(inv); setPaymentAmountCents(inv.balanceDueCents); }} className="text-xs font-semibold text-[#079AA8] cursor-pointer">Record Pay</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* INVOICES */}
          {portalTab === 'invoices' && (
            <div className="space-y-5">
              {printAdjDoc ? (
                <div className="space-y-4">
                  <div className="no-print flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
                    <button onClick={() => setPrintAdjDoc(null)} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 cursor-pointer"><ChevronLeft className="w-4 h-4" /> Back to Invoice</button>
                    <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 bg-[#10264B] text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"><Printer className="w-4 h-4" /> Print Adjustment Note</button>
                  </div>
                  <div className="print-area bg-white rounded-xl border border-slate-200 p-8 space-y-6 max-w-3xl mx-auto">
                    {(() => {
                      const docCur = printAdjDoc.invoice.currency || printAdjDoc.invoice.snapshot?.business?.currency || 'ZAR';
                      const biz = printAdjDoc.invoice.snapshot?.business || settings;
                      return (
                        <>
                          <div className="flex justify-between border-b-2 border-[#10264B] pb-4">
                            <div>
                              <DocumentBrand biz={biz} logos={logos} />
                              <div className="text-xs text-slate-600 mt-2">
                                {biz.businessName}
                                {biz.isVatRegistered ? ` • ${biz.taxLabel || 'VAT'} ${biz.vatNumber}` : ''}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-xl font-extrabold text-[#10264B]">{printAdjDoc.adj.kind === 'credit_note' ? 'CREDIT NOTE' : 'DEBIT NOTE'}</div>
                              <div className="text-sm font-bold text-[#079AA8]">{printAdjDoc.adj.number}</div>
                              <div className="text-xs text-slate-500">Ref Invoice: {printAdjDoc.invoice.number} • Date: {formatSADate(printAdjDoc.adj.date, settings.locale)}</div>
                            </div>
                          </div>
                          <div className="text-xs text-slate-700">
                            <div className="font-bold text-[#10264B]">Customer</div>
                            <div>{(printAdjDoc.invoice.snapshot?.customer || getCustomer(printAdjDoc.invoice.customerId)).name}</div>
                          </div>
                          <div className="rounded-lg bg-[#F3F6F9] p-4 text-sm">
                            <div className="font-semibold text-[#10264B]">Reason: {printAdjDoc.adj.reason}</div>
                          </div>
                          <div className="ml-auto w-72 space-y-1.5 text-xs tabular">
                            <div className="flex justify-between"><span>Net Adjustment</span><span>{formatCents(printAdjDoc.adj.netCents || 0, docCur)}</span></div>
                            <div className="flex justify-between"><span>{biz.taxLabel || 'VAT'} Adjustment</span><span>{formatCents(printAdjDoc.adj.vatCents || 0, docCur)}</span></div>
                            <div className="flex justify-between font-extrabold text-sm border-t-2 border-[#10264B] pt-1.5"><span>Gross Note Total</span><span>{formatCents(printAdjDoc.adj.amountCents, docCur)}</span></div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              ) : !isEditingInvoice ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-2xl font-extrabold text-[#10264B]">Invoices</h1>
                    <div className="flex gap-2">
                      <button onClick={() => setShowArchived(!showArchived)} className="px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-200 cursor-pointer">{showArchived ? 'Hide Archived' : 'Show Archived'}</button>
                      <button onClick={() => downloadCSV('invoices.csv', invoices.map((i) => ({ number: i.number, currency: i.currency || 'ZAR', status: i.status, paidMinor: i.amountPaidCents })))} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-200 cursor-pointer"><Download className="w-3.5 h-3.5" /> CSV</button>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-[#F3F6F9] text-xs font-semibold text-slate-600 text-left">
                        <tr>
                          <th className="px-4 py-3">Number</th>
                          <th className="px-4 py-3">Customer</th>
                          <th className="px-4 py-3">Currency</th>
                          <th className="px-4 py-3">Due</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Total</th>
                          <th className="px-4 py-3 text-right">Balance</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {invoices.filter((inv) => (showArchived ? true : !inv.archived)).filter((inv) => !searchQuery || inv.number.toLowerCase().includes(searchQuery.toLowerCase()) || (inv.snapshot?.customer || getCustomer(inv.customerId)).name.toLowerCase().includes(searchQuery.toLowerCase())).map((inv) => {
                          const cur = inv.currency || inv.snapshot?.business?.currency || 'ZAR';
                          const t = calcDocTotalsCents(inv.items, inv.vatRate, effectiveVatMode(inv, inv.snapshot?.business), inv.amountPaidCents, inv.adjustments);
                          return (
                            <tr key={inv.id} className="hover:bg-slate-50">
                              <td className="px-4 py-3 font-bold text-[#10264B]">{inv.number}</td>
                              <td className="px-4 py-3">{(inv.snapshot?.customer || getCustomer(inv.customerId)).name}</td>
                              <td className="px-4 py-3 text-xs font-semibold">{cur}</td>
                              <td className="px-4 py-3 text-xs text-slate-500">{formatSADate(inv.dueDate, settings.locale)}</td>
                              <td className="px-4 py-3"><StatusBadge status={deriveInvoiceStatus(inv, t)} /></td>
                              <td className="px-4 py-3 text-right tabular font-semibold">{formatCents(t.totalCents, cur)}</td>
                              <td className="px-4 py-3 text-right tabular font-bold text-rose-700">{t.balanceDueCents > 0 ? formatCents(t.balanceDueCents, cur) : '—'}</td>
                              <td className="px-4 py-3 text-right space-x-2">
                                <button onClick={() => { setSelectedInvoiceId(inv.id); setIsEditingInvoice(true); }} className="text-xs font-semibold text-[#079AA8] hover:underline cursor-pointer">Open</button>
                                <button onClick={() => toggleArchive(setInvoices, invoices, inv.id, 'Invoice')} className="text-xs text-slate-500 hover:underline cursor-pointer">{inv.archived ? 'Restore' : 'Archive'}</button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-white p-4 rounded-xl border border-slate-200">
                    <button onClick={() => setIsEditingInvoice(false)} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 cursor-pointer"><ChevronLeft className="w-4 h-4" /> Back</button>
                    <div className="flex flex-wrap gap-2">
                      {selectedInvoice.status === 'draft' && canMutate && <button onClick={() => handleIssueInvoice(selectedInvoice)} className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#10264B] text-white cursor-pointer">Issue, Snapshot & Lock</button>}
                      {isSelectedLocked && canMutate && (
                        <button
                          onClick={() => {
                            const t = calcDocTotalsCents(selectedInvoice.items, selectedInvoice.vatRate, effectiveVatMode(selectedInvoice, selectedInvoice.snapshot?.business), selectedInvoice.amountPaidCents, selectedInvoice.adjustments);
                            setAdjModalInvoice(selectedInvoice);
                            setAdjKind('credit_note');
                            setAdjAmountCents(0);
                            setAdjReason('');
                            setReturnQty({});
                            if (t.balanceDueCents === 0) showToast('Balance is 0 — Credit Note will be blocked unless Debit Note is used.', 'error');
                          }}
                          className="px-3 py-2 rounded-lg text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 cursor-pointer"
                        >
                          + Credit / Debit Note
                        </button>
                      )}
                      {isSelectedLocked && canMutate && (
                        <button
                          onClick={() => {
                            const t = calcDocTotalsCents(selectedInvoice.items, selectedInvoice.vatRate, effectiveVatMode(selectedInvoice, selectedInvoice.snapshot?.business), selectedInvoice.amountPaidCents, selectedInvoice.adjustments);
                            setPaymentModalInvoice(selectedInvoice);
                            setPaymentAmountCents(t.balanceDueCents);
                          }}
                          className="px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white cursor-pointer"
                        >
                          Record Payment
                        </button>
                      )}
                      <button onClick={() => copyText(buildWhatsAppReminder(selectedInvoice), 'WhatsApp reminder copied')} className="px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-pointer">WhatsApp</button>
                      {isSelectedLocked && (
                        <>
                          <a href={`mailto:${(selectedInvoice.snapshot?.customer || getCustomer(selectedInvoice.customerId)).email || ''}?subject=${encodeURIComponent(`Invoice ${selectedInvoice.number}`)}&body=${encodeURIComponent(buildShareText(selectedInvoice))}`} className="px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> Email</a>
                          <a href={`https://wa.me/?text=${encodeURIComponent(buildShareText(selectedInvoice))}`} target="_blank" rel="noreferrer" className="px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100">Send on WhatsApp</a>
                        </>
                      )}
                      <select aria-label="Invoice design" value={settings.invoiceTemplate} onChange={(e) => setSettings({ ...settings, invoiceTemplate: e.target.value })} className="text-xs border border-slate-300 rounded-lg px-2">
                        <option value="classic">Classic</option>
                        <option value="modern">Modern</option>
                        <option value="compact">Compact</option>
                      </select>
                      <button onClick={() => window.print()} className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#079AA8] text-white cursor-pointer">Print / PDF</button>
                    </div>
                  </div>
                  {isSelectedLocked && (
                    <div className="no-print rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900 flex items-center gap-2">
                      <Lock className="w-4 h-4" /> Locked invoice ({selectedCurrency}) with issue-time snapshot. Settings edits will not alter this document.
                    </div>
                  )}
                  <div className="grid xl:grid-cols-12 gap-6 items-start">
                    {!isSelectedLocked && canMutate && (
                      <div className="no-print xl:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-[#10264B]">Edit Draft</h3>
                          <button
                            onClick={() => updateDraftInvoice({ items: [...selectedInvoice.items, { id: `li-${Date.now()}`, productId: '', description: 'Line Item', qty: 1, unitPriceCents: 50000, discount: 0, taxTreatment: 'standard' }] })}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#079AA8] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add Line
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <select value={selectedInvoice.customerId} onChange={(e) => updateDraftInvoice({ customerId: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-xs">
                            {customers.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                          <select value={selectedCurrency} onChange={(e) => updateDraftInvoice({ currency: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold">
                            {Object.keys(CURRENCY_CATALOG).map((c) => <option key={c} value={c}>{c}</option>)}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[11px] text-slate-500">Issue Date</label>
                            <input type="date" value={selectedInvoice.issueDate} onChange={(e) => updateDraftInvoice({ issueDate: e.target.value })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                          </div>
                          <div>
                            <label className="text-[11px] text-slate-500">Due Date</label>
                            <input type="date" value={selectedInvoice.dueDate} onChange={(e) => updateDraftInvoice({ dueDate: e.target.value })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <select value={selectedInvoice.vatMode} onChange={(e) => updateDraftInvoice({ vatMode: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
                            <option value="exclusive">{settings.taxLabel} Exclusive</option>
                            <option value="inclusive">{settings.taxLabel} Inclusive</option>
                            <option value="none">No Tax</option>
                          </select>
                          <input type="number" value={selectedInvoice.vatRate} onChange={(e) => updateDraftInvoice({ vatRate: Number(e.target.value) })} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs tabular" placeholder="Tax %" />
                        </div>
                        {selectedInvoice.items.map((it, idx) => (
                          <div key={it.id} className="rounded-lg bg-[#F3F6F9] p-2.5 space-y-2 border border-slate-200">
                            <select
                              aria-label="Catalogue item"
                              value={it.productId || ''}
                              onChange={(e) => {
                                const p = products.find((x) => x.id === e.target.value);
                                const next = [...selectedInvoice.items];
                                next[idx] = p ? { ...it, productId: p.id, description: p.name, unitPriceCents: p.unitPriceCents, taxTreatment: p.taxTreatment || 'standard' } : { ...it, productId: '' };
                                updateDraftInvoice({ items: next });
                              }}
                              className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs"
                            >
                              <option value="">Custom line (type your own)</option>
                              {products.filter((p) => !p.archived).map((p) => <option key={p.id} value={p.id}>{p.name} ({formatCents(p.unitPriceCents, selectedCurrency)})</option>)}
                            </select>
                            <div className="flex gap-1.5">
                              <input value={it.description} onChange={(e) => { const next = [...selectedInvoice.items]; next[idx] = { ...it, description: e.target.value }; updateDraftInvoice({ items: next }); }} className="flex-1 bg-white border border-slate-300 rounded px-2 py-1 text-xs" />
                              {selectedInvoice.items.length > 1 && (
                                <button onClick={() => updateDraftInvoice({ items: selectedInvoice.items.filter((_, i) => i !== idx) })} className="p-1 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                              )}
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              <div>
                                <label className="text-[10px] text-slate-500">Qty</label>
                                <input type="number" min="1" value={it.qty} onChange={(e) => { const next = [...selectedInvoice.items]; next[idx] = { ...it, qty: Number(e.target.value) }; updateDraftInvoice({ items: next }); }} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs tabular" />
                              </div>
                              <div>
                                <label className="text-[10px] text-slate-500">Unit ({selectedCurrency})</label>
                                <CurrencyInput currency={selectedCurrency} valueCents={it.unitPriceCents} onChangeCents={(c) => { const next = [...selectedInvoice.items]; next[idx] = { ...it, unitPriceCents: c }; updateDraftInvoice({ items: next }); }} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs tabular" />
                              </div>
                              <div>
                                <label className="text-[10px] text-slate-500">Disc %</label>
                                <input type="number" min="0" max="100" value={it.discount || 0} onChange={(e) => { const next = [...selectedInvoice.items]; next[idx] = { ...it, discount: Number(e.target.value) }; updateDraftInvoice({ items: next }); }} className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs tabular" />
                              </div>
                            </div>
                          </div>
                        ))}
                        <textarea value={selectedInvoice.notes || ''} onChange={(e) => updateDraftInvoice({ notes: e.target.value })} rows={2} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-xs" placeholder="Invoice notes..." />
                      </div>
                    )}

                    {(() => {
                      const biz = selectedInvoice.snapshot?.business || settings;
                      const cust = selectedInvoice.snapshot?.customer || getCustomer(selectedInvoice.customerId);
                      const effMode = effectiveVatMode(selectedInvoice, biz);
                      const t = calcDocTotalsCents(selectedInvoice.items, selectedInvoice.vatRate, effMode, selectedInvoice.amountPaidCents, selectedInvoice.adjustments);
                      return (
                        <div className={`print-area ${!isSelectedLocked && canMutate ? 'xl:col-span-7' : 'xl:col-span-12'} bg-white rounded-xl border border-slate-200 ${settings.invoiceTemplate === 'compact' ? 'p-4 space-y-3' : 'p-8 space-y-6'}`}>
                          <div className="flex justify-between pb-4" style={{ borderBottom: `${settings.invoiceTemplate === 'modern' ? 6 : 2}px solid ${biz.brandColor || '#10264B'}` }}>
                            <div>
                              <DocumentBrand biz={biz} logos={logos} />
                              <div className="text-xs text-slate-600 mt-2 space-y-0.5">
                                {biz.regNumber && <div>Reg No: {biz.regNumber}</div>}
                                <div>{biz.address}</div>
                                <div>{biz.email} • {biz.phone}</div>
                                {biz.isVatRegistered && <div>{biz.taxLabel || 'VAT'} Reg: {biz.vatNumber}</div>}
                              </div>
                            </div>
                            <div className="text-right space-y-1">
                              <div className="text-xl font-extrabold text-[#10264B]">{biz.isVatRegistered && effMode !== 'none' ? `TAX INVOICE (${selectedCurrency})` : `INVOICE (${selectedCurrency})`}</div>
                              <div className="text-sm font-bold text-[#079AA8]">{selectedInvoice.number}</div>
                              <StatusBadge status={deriveInvoiceStatus(selectedInvoice, t)} />
                              <div className="text-xs text-slate-500 pt-1">Issued: {formatSADate(selectedInvoice.issueDate, settings.locale)}</div>
                              <div className="text-xs text-slate-500">Due: {formatSADate(selectedInvoice.dueDate, settings.locale)}</div>
                            </div>
                          </div>

                          <div className="grid sm:grid-cols-2 gap-4 text-xs bg-[#F3F6F9] p-4 rounded-xl">
                            <div>
                              <div className="font-bold text-[#10264B] uppercase mb-1">Bill To</div>
                              <div className="font-semibold">{cust.name}</div>
                              <div>{cust.contact}</div>
                              <div>{cust.address}</div>
                              {cust.vatNo && <div>Tax ID: {cust.vatNo}</div>}
                            </div>
                            <div>
                              <div className="font-bold text-[#10264B] uppercase mb-1">Banking Details</div>
                              <div>{biz.bankName}</div>
                              <div>Account: {biz.accountHolder}</div>
                              <div>Acc No: {biz.accountNumber} • Branch: {biz.branchCode}</div>
                              <div className="text-slate-500 mt-1">{biz.paymentNote}</div>
                            </div>
                          </div>

                          <table className="w-full text-xs">
                            <thead className="text-white" style={{ backgroundColor: biz.brandColor || '#10264B' }}>
                              <tr>
                                <th className="px-3 py-2 text-left">Description</th>
                                <th className="px-3 py-2 text-right">Qty</th>
                                <th className="px-3 py-2 text-right">Unit</th>
                                <th className="px-3 py-2 text-right">Disc</th>
                                <th className="px-3 py-2 text-right">Line Total</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 tabular">
                              {selectedInvoice.items.map((it) => {
                                const gross = Math.round((Number(it.qty) || 0) * (Number(it.unitPriceCents) || 0));
                                const disc = roundHalfUpDiv(gross * Math.round((Number(it.discount) || 0) * 100), 10000);
                                return (
                                  <tr key={it.id}>
                                    <td className="px-3 py-2">{it.description}</td>
                                    <td className="px-3 py-2 text-right">{it.qty}</td>
                                    <td className="px-3 py-2 text-right">{formatCents(it.unitPriceCents, selectedCurrency)}</td>
                                    <td className="px-3 py-2 text-right">{it.discount || 0}%</td>
                                    <td className="px-3 py-2 text-right font-semibold">{formatCents(gross - disc, selectedCurrency)}</td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>

                          {(selectedInvoice.adjustments || []).length > 0 && (
                            <div className="space-y-1.5 text-xs">
                              <div className="font-bold text-[#10264B]">Credit / Debit Notes</div>
                              {selectedInvoice.adjustments.map((adj) => (
                                <div key={adj.id} className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 tabular">
                                  <div>
                                    <span className="font-bold">{adj.number}</span> ({adj.kind === 'credit_note' ? 'Credit' : 'Debit'}) — {adj.reason}
                                    <span className="text-slate-500 ml-2">Tax adj: {formatCents(adj.vatCents || 0, selectedCurrency)}</span>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span className="font-bold">{adj.kind === 'credit_note' ? '-' : '+'}{formatCents(adj.amountCents, selectedCurrency)}</span>
                                    <button onClick={() => setPrintAdjDoc({ invoice: selectedInvoice, adj })} className="no-print text-[#079AA8] font-semibold underline cursor-pointer">Print Note</button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex flex-col sm:flex-row justify-between gap-4 pt-2">
                            <div className="text-xs text-slate-600 max-w-sm">
                              <div className="font-bold text-[#10264B]">Notes</div>
                              <p>{selectedInvoice.notes || '—'}</p>
                            </div>
                            <div className="w-full sm:w-72 space-y-1 text-xs tabular">
                              <div className="flex justify-between"><span>Subtotal (Net)</span><span>{formatCents(t.netCents, selectedCurrency)}</span></div>
                              {effMode !== 'none' && <div className="flex justify-between"><span>{biz.taxLabel || 'VAT'} ({selectedInvoice.vatRate}%)</span><span>{formatCents(t.vatCents, selectedCurrency)}</span></div>}
                              {t.adjGrossDeltaCents !== 0 && (
                                <div className="flex justify-between text-amber-800"><span>Adjustments</span><span>{formatCents(t.adjGrossDeltaCents, selectedCurrency)}</span></div>
                              )}
                              <div className="flex justify-between font-bold border-t pt-1"><span>Total</span><span>{formatCents(t.totalCents, selectedCurrency)}</span></div>
                              <div className="flex justify-between text-emerald-700"><span>Paid</span><span>{formatCents(selectedInvoice.amountPaidCents || 0, selectedCurrency)}</span></div>
                              <div className="flex justify-between font-extrabold text-sm text-[#079AA8] border-t-2 border-[#10264B] pt-1"><span>Balance Due</span><span>{formatCents(t.balanceDueCents, selectedCurrency)}</span></div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* QUOTATIONS */}
          {portalTab === 'quotations' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={saveQuote} className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-3 h-fit">
                <h2 className="font-bold text-[#10264B]">{quoteForm.id ? 'Edit Quotation' : 'New Quotation'}</h2>
                <div className="grid grid-cols-2 gap-2">
                  <select value={quoteForm.customerId} onChange={(e) => setQuoteForm({ ...quoteForm, customerId: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs">
                    {customers.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <select value={quoteForm.currency || settings.currency} onChange={(e) => setQuoteForm({ ...quoteForm, currency: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-semibold">
                    {Object.keys(CURRENCY_CATALOG).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <select aria-label="Catalogue item" value={quoteForm.productId || ''} onChange={(e) => { const p = products.find((x) => x.id === e.target.value); setQuoteForm(p ? { ...quoteForm, productId: p.id, description: p.name, unitPriceCents: p.unitPriceCents } : { ...quoteForm, productId: '' }); }} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs">
                  <option value="">Custom line</option>
                  {products.filter((p) => !p.archived).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input value={quoteForm.description} onChange={(e) => setQuoteForm({ ...quoteForm, description: e.target.value })} placeholder="Line description" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min="1" value={quoteForm.qty} onChange={(e) => setQuoteForm({ ...quoteForm, qty: Number(e.target.value) })} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs tabular" />
                  <CurrencyInput currency={quoteForm.currency || settings.currency} valueCents={quoteForm.unitPriceCents} onChangeCents={(c) => setQuoteForm({ ...quoteForm, unitPriceCents: c })} className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs tabular" />
                </div>
                <button type="submit" disabled={!canMutate} className="w-full bg-[#10264B] disabled:opacity-50 text-white text-xs font-semibold py-2 rounded-lg cursor-pointer">{quoteForm.id ? 'Save Quote' : 'Create Quote'}</button>
              </form>
              <div className="lg:col-span-8 space-y-3">
                {quotes.filter((q) => (showArchived ? true : !q.archived)).map((q) => {
                  const qCur = q.currency || settings.currency || 'ZAR';
                  return (
                    <div key={q.id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap justify-between items-center gap-2">
                      <div>
                        <div className="font-bold text-[#10264B]">{q.number} • {getCustomer(q.customerId).name} <span className="text-xs text-[#079AA8]">({qCur})</span></div>
                        <div className="text-xs text-slate-500">{q.items[0]?.description} • {formatCents(q.items[0]?.unitPriceCents || 0, qCur)}</div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => setQuoteForm({ id: q.id, productId: q.items[0]?.productId || '', customerId: q.customerId, currency: qCur, issueDate: q.issueDate, validUntil: q.validUntil, description: q.items[0]?.description || '', qty: q.items[0]?.qty || 1, unitPriceCents: q.items[0]?.unitPriceCents || 0, notes: q.notes || '' })} className="text-xs font-semibold text-slate-600 cursor-pointer">Edit</button>
                        <button onClick={() => toggleArchive(setQuotes, quotes, q.id, 'Quote')} className="text-xs font-semibold text-slate-500 cursor-pointer">{q.archived ? 'Restore' : 'Archive'}</button>
                        <button onClick={() => handleConvertQuote(q)} className="bg-[#079AA8] text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">{q.convertedInvoiceId ? 'View Invoice' : 'Convert Once'}</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CUSTOMERS */}
          {portalTab === 'customers' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={saveCustomer} className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 h-fit">
                <h2 className="font-bold text-[#10264B]">{customerForm.id ? 'Edit Customer' : 'Add Customer'}</h2>
                <input value={customerForm.name} onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })} placeholder="Business / Client Name" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={customerForm.contact} onChange={(e) => setCustomerForm({ ...customerForm, contact: e.target.value })} placeholder="Contact person" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={customerForm.email} onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })} placeholder="Email" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input value={customerForm.phone || ''} onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })} placeholder="Phone" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <input value={customerForm.countryCode || 'ZA'} onChange={(e) => setCustomerForm({ ...customerForm, countryCode: e.target.value.toUpperCase() })} placeholder="Country (e.g. ZA, US)" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                </div>
                <input value={customerForm.address || ''} onChange={(e) => setCustomerForm({ ...customerForm, address: e.target.value })} placeholder="Address" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={customerForm.vatNo} onChange={(e) => setCustomerForm({ ...customerForm, vatNo: e.target.value })} placeholder="Tax / VAT No (optional)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <button type="submit" disabled={!canMutate} className="w-full bg-[#10264B] disabled:opacity-50 text-white text-xs font-semibold py-2 rounded-lg cursor-pointer">{customerForm.id ? 'Save Customer' : 'Add Customer'}</button>
              </form>
              <div className="lg:col-span-8 grid sm:grid-cols-2 gap-4">
                {customers.filter((c) => (showArchived ? true : !c.archived)).map((c) => {
                  const custInvoices = invoices.filter((i) => i.customerId === c.id && !i.archived && i.status !== 'draft' && i.status !== 'void');
                  const owedByCur = custInvoices.reduce((acc, i) => {
                    const cur = i.currency || 'ZAR';
                    const bal = calcDocTotalsCents(i.items, i.vatRate, effectiveVatMode(i, i.snapshot?.business), i.amountPaidCents, i.adjustments).balanceDueCents;
                    acc[cur] = (acc[cur] || 0) + bal;
                    return acc;
                  }, {});
                  return (
                    <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                      <div className="font-bold text-[#10264B]">{c.name} <span className="text-[11px] font-normal text-slate-400">({c.countryCode || 'ZA'})</span></div>
                      <div className="text-xs text-slate-500">{c.contact} • {c.email}</div>
                      <div className="text-xs text-rose-700 font-bold tabular">
                        Due: {Object.keys(owedByCur).length ? Object.entries(owedByCur).map(([code, amt]) => formatCents(amt, code)).join(', ') : formatCents(0, settings.currency)}
                      </div>
                      <div className="flex gap-3 pt-1">
                        <button onClick={() => setCustomerForm(c)} className="text-xs font-semibold text-[#079AA8] cursor-pointer">Edit</button>
                        <button onClick={() => toggleArchive(setCustomers, customers, c.id, 'Customer')} className="text-xs text-slate-500 cursor-pointer">{c.archived ? 'Restore' : 'Archive'}</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* PRODUCTS */}
          {portalTab === 'products' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={saveProduct} className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 h-fit">
                <h2 className="font-bold text-[#10264B]">{productForm.id ? 'Edit Product / Service' : 'Add Product / Service'}</h2>
                <input value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} placeholder="Name" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <select value={productForm.type} onChange={(e) => setProductForm({ ...productForm, type: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs">
                  <option value="Service">Service</option>
                  <option value="Product">Product</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500">Price ({settings.currency})</label>
                    <CurrencyInput currency={settings.currency} valueCents={productForm.unitPriceCents} onChangeCents={(c) => setProductForm({ ...productForm, unitPriceCents: c })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs tabular" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">Stock</label>
                    <input type="number" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs tabular" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input value={productForm.sku || ''} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })} placeholder="SKU" className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                  <input value={productForm.barcode || ''} onChange={(e) => setProductForm({ ...productForm, barcode: e.target.value })} placeholder="Barcode" className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                  <div>
                    <label className="text-[10px] text-slate-500">Cost price</label>
                    <CurrencyInput currency={settings.currency} valueCents={productForm.costPriceCents} onChangeCents={(c) => setProductForm({ ...productForm, costPriceCents: c })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs tabular" />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">Low-stock level</label>
                    <input type="number" value={productForm.lowStock} onChange={(e) => setProductForm({ ...productForm, lowStock: Number(e.target.value) })} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs tabular" />
                  </div>
                </div>
                <button type="submit" disabled={!canMutate} className="w-full bg-[#10264B] disabled:opacity-50 text-white text-xs font-semibold py-2 rounded-lg cursor-pointer">{productForm.id ? 'Save Item' : 'Add Item'}</button>
              </form>
              <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F3F6F9] text-xs font-semibold text-left"><tr><th className="px-4 py-3">Item</th><th className="px-4 py-3 text-right">Price</th><th className="px-4 py-3 text-right">Stock</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {products.filter((p) => (showArchived ? true : !p.archived)).map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-semibold">{p.name}</td>
                        <td className="px-4 py-3 text-right tabular">{formatCents(p.unitPriceCents, settings.currency)}</td>
                        <td className="px-4 py-3 text-right tabular">{p.type === 'Service' ? 'Service' : p.stock}</td>
                        <td className="px-4 py-3 text-right space-x-2">
                          <button onClick={() => setProductForm(p)} className="text-xs font-semibold text-[#079AA8] cursor-pointer">Edit</button>
                          <button onClick={() => toggleArchive(setProducts, products, p.id, 'Product')} className="text-xs text-slate-500 cursor-pointer">{p.archived ? 'Restore' : 'Archive'}</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* EXPENSES */}
          {portalTab === 'expenses' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={saveExpense} className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 h-fit">
                <h2 className="font-bold text-[#10264B]">{expenseForm.id ? 'Edit Expense' : 'Record Expense'}</h2>
                <input value={expenseForm.supplier} onChange={(e) => setExpenseForm({ ...expenseForm, supplier: e.target.value })} placeholder="Supplier" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={expenseForm.description} onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })} placeholder="Description" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <CurrencyInput currency={expenseForm.currency || settings.currency} valueCents={expenseForm.amountCents} onChangeCents={(c) => setExpenseForm({ ...expenseForm, amountCents: c })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs tabular" />
                  </div>
                  <select value={expenseForm.currency || settings.currency} onChange={(e) => setExpenseForm({ ...expenseForm, currency: e.target.value })} className="border border-slate-300 rounded-lg px-2 py-2 text-xs font-semibold">
                    {Object.keys(CURRENCY_CATALOG).map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input type="checkbox" checked={expenseForm.hasValidTaxInvoice} onChange={(e) => setExpenseForm({ ...expenseForm, hasValidTaxInvoice: e.target.checked })} />
                  Valid Tax Invoice (Input {settings.taxLabel} eligible)
                </label>
                <button type="submit" disabled={!canMutate} className="w-full bg-[#10264B] disabled:opacity-50 text-white text-xs font-semibold py-2 rounded-lg cursor-pointer">{expenseForm.id ? 'Save Expense' : 'Add Expense'}</button>
              </form>
              <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#F3F6F9] text-xs font-semibold text-left"><tr><th className="px-4 py-3">Supplier</th><th className="px-4 py-3">Currency</th><th className="px-4 py-3">Tax Inv</th><th className="px-4 py-3 text-right">Amount</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenses.filter((e) => (showArchived ? true : !e.archived)).map((e) => {
                      const eCur = e.currency || settings.currency || 'ZAR';
                      return (
                        <tr key={e.id}>
                          <td className="px-4 py-3 font-semibold">{e.supplier}</td>
                          <td className="px-4 py-3 text-xs font-semibold">{eCur}</td>
                          <td className="px-4 py-3 text-xs">{e.hasValidTaxInvoice ? 'Valid' : 'No'}</td>
                          <td className="px-4 py-3 text-right tabular">{formatCents(e.amountCents, eCur)}</td>
                          <td className="px-4 py-3 text-right space-x-2">
                            <button onClick={() => setExpenseForm(e)} className="text-xs font-semibold text-[#079AA8] cursor-pointer">Edit</button>
                            <button onClick={() => toggleArchive(setExpenses, expenses, e.id, 'Expense')} className="text-xs text-slate-500 cursor-pointer">{e.archived ? 'Restore' : 'Archive'}</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* RETAIL */}
          {portalTab === 'retail' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <h2 className="font-bold text-[#10264B]">Quick Sale ({settings.currency})</h2>
                <form onSubmit={scanBarcode} className="flex gap-2">
                  <input value={barcodeInput} onChange={(e) => setBarcodeInput(e.target.value)} placeholder="Scan or type barcode, then Enter" className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <button type="submit" className="bg-[#079AA8] text-white px-4 rounded-lg text-xs font-semibold cursor-pointer">Add</button>
                </form>
                <select aria-label="Add item to sale" value="" onChange={(e) => { const p = products.find((x) => x.id === e.target.value); if (p) addToCart(p); }} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs">
                  <option value="">Or pick an item</option>
                  {products.filter((p) => !p.archived).map((p) => <option key={p.id} value={p.id}>{p.name} ({formatCents(p.unitPriceCents, settings.currency)})</option>)}
                </select>
                {cart.map((r) => (
                  <div key={r.productId} className="flex justify-between text-sm border-b border-slate-100 py-1.5">
                    <span>{r.description} × {r.qty}</span>
                    <span className="flex gap-3">
                      <span className="tabular">{formatCents(r.qty * r.unitPriceCents, settings.currency)}</span>
                      <button onClick={() => setCart(cart.filter((x) => x.productId !== r.productId))} className="text-rose-700 text-xs cursor-pointer">Remove</button>
                    </span>
                  </div>
                ))}
                <div className="text-right text-sm tabular">
                  {settings.isVatRegistered && <div className="text-slate-500">{settings.taxLabel}: {formatCents(cartTotals.vatCents, settings.currency)}</div>}
                  <div className="text-xl font-extrabold text-[#10264B]">To pay: {formatCents(cartTotals.totalCents, settings.currency)}</div>
                </div>
                <div className="flex gap-2">
                  {['Cash', 'Card', 'EFT'].map((m) => (
                    <button key={m} disabled={!cart.length || !canMutate} onClick={() => completeSale(m)} className="flex-1 bg-[#10264B] disabled:opacity-50 text-white py-2 rounded-lg text-xs font-semibold cursor-pointer">Pay {m}</button>
                  ))}
                </div>
              </div>
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
                  <h2 className="font-bold text-[#10264B]">Today's Cash-Up</h2>
                  <div className="flex justify-between"><span>Cash recorded today</span><span className="font-bold tabular">{formatCents(cashToday, settings.currency)}</span></div>
                  <CurrencyInput currency={settings.currency} valueCents={countedCashCents} onChangeCents={setCountedCashCents} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs tabular" />
                  <div className="flex justify-between"><span>Difference</span><span className="font-bold tabular">{formatCents(countedCashCents - cashToday, settings.currency)}</span></div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
                  <h2 className="font-bold text-[#10264B] text-sm">Low Stock & Purchase Orders</h2>
                  <input value={supplierName} onChange={(e) => setSupplierName(e.target.value)} placeholder="Supplier name" className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                  {products.filter((p) => !p.archived && p.type === 'Product' && p.stock <= p.lowStock).map((p) => (
                    <div key={p.id} className="flex justify-between">
                      <span>{p.name} ({p.stock} left)</span>
                      <button onClick={() => createPurchaseOrder(p)} className="text-[#079AA8] font-semibold cursor-pointer">Order 10</button>
                    </div>
                  ))}
                  {purchaseOrders.map((po) => (
                    <div key={po.id} className="flex justify-between border-t pt-1.5">
                      <span>{po.number} • {po.item} × {po.qty} • {po.supplier}</span>
                      {po.received ? <span className="text-emerald-700">Received</span> : <button onClick={() => receivePurchaseOrder(po)} className="text-[#079AA8] font-semibold cursor-pointer">Receive stock</button>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* PROJECTS, SITES, RETAINERS, JOB CARDS (unchanged functionality) */}
          {portalTab === 'projects' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={(e) => addRecord(e, projectForm, setProjectForm, projects, setProjects, { name: '', customerId: 'c1', milestone: '', budgetCents: 0, actualCostCents: 0, milestoneCents: 0 })} className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-2 h-fit text-xs">
                <h2 className="font-bold text-[#10264B] text-sm">New Project</h2>
                <input value={projectForm.name} onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })} placeholder="Project name" className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                <select value={projectForm.customerId} onChange={(e) => setProjectForm({ ...projectForm, customerId: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2">{customers.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                <CurrencyInput currency={settings.currency} valueCents={projectForm.budgetCents} onChangeCents={(c) => setProjectForm({ ...projectForm, budgetCents: c })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                <button type="submit" className="w-full bg-[#10264B] text-white py-2 rounded-lg font-semibold cursor-pointer">Add Project</button>
              </form>
              <div className="lg:col-span-8 space-y-3">
                {projects.map((p) => (
                  <div key={p.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
                    <div className="font-bold text-sm text-[#10264B]">{p.name} • {getCustomer(p.customerId).name}</div>
                    <div className="tabular">Budget {formatCents(p.budgetCents, settings.currency)}</div>
                    <button onClick={() => billOnce(p, setProjects, projects, p.milestone || 'milestone', `${p.name}: ${p.milestone || 'milestone'}`, p.milestoneCents)} className="bg-[#079AA8] text-white px-3 py-1.5 rounded-lg font-semibold cursor-pointer">Bill Milestone</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {portalTab === 'sites' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={(e) => addRecord(e, siteForm, setSiteForm, sites, setSites, { name: '', customerId: 'c1', frequency: 'Weekly', staff: '', monthlyRateCents: 0 })} className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-2 h-fit text-xs">
                <h2 className="font-bold text-[#10264B] text-sm">New Site</h2>
                <input value={siteForm.name} onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })} placeholder="Site name" className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                <select value={siteForm.customerId} onChange={(e) => setSiteForm({ ...siteForm, customerId: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2">{customers.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                <CurrencyInput currency={settings.currency} valueCents={siteForm.monthlyRateCents} onChangeCents={(c) => setSiteForm({ ...siteForm, monthlyRateCents: c })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                <button type="submit" className="w-full bg-[#10264B] text-white py-2 rounded-lg font-semibold cursor-pointer">Add Site</button>
              </form>
              <div className="lg:col-span-8 space-y-3">
                {sites.map((s) => (
                  <div key={s.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
                    <div className="font-bold text-sm text-[#10264B]">{s.name} • {formatCents(s.monthlyRateCents, settings.currency)}/mo</div>
                    <button onClick={() => billOnce(s, setSites, sites, todaySASTISO().slice(0, 7), `Cleaning: ${s.name}`, s.monthlyRateCents)} className="bg-[#079AA8] text-white px-3 py-1.5 rounded-lg font-semibold cursor-pointer">Bill This Month</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {portalTab === 'retainers' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={(e) => addRecord(e, { ...retainerForm, hours: 0 }, setRetainerForm, retainers, setRetainers, { name: '', customerId: 'c1', monthlyFeeCents: 0, costCents: 0 })} className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-2 h-fit text-xs">
                <h2 className="font-bold text-[#10264B] text-sm">New Retainer</h2>
                <input value={retainerForm.name} onChange={(e) => setRetainerForm({ ...retainerForm, name: e.target.value })} placeholder="Retainer name" className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                <select value={retainerForm.customerId} onChange={(e) => setRetainerForm({ ...retainerForm, customerId: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2">{customers.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                <CurrencyInput currency={settings.currency} valueCents={retainerForm.monthlyFeeCents} onChangeCents={(c) => setRetainerForm({ ...retainerForm, monthlyFeeCents: c })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
                <button type="submit" className="w-full bg-[#10264B] text-white py-2 rounded-lg font-semibold cursor-pointer">Add Retainer</button>
              </form>
              <div className="lg:col-span-8 space-y-3">
                {retainers.map((r) => (
                  <div key={r.id} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
                    <div className="font-bold text-sm text-[#10264B]">{r.name} • {formatCents(r.monthlyFeeCents, settings.currency)}/mo</div>
                    <button onClick={() => billOnce(r, setRetainers, retainers, todaySASTISO().slice(0, 7), `${r.name}`, r.monthlyFeeCents)} className="bg-[#079AA8] text-white px-3 py-1.5 rounded-lg font-semibold cursor-pointer">Bill This Month</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {portalTab === 'industry' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <form onSubmit={saveJobCard} className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 space-y-2.5 h-fit">
                <h2 className="font-bold text-[#10264B]">{jobCardForm.id ? 'Edit Job Card' : 'New Job Card'}</h2>
                <select value={jobCardForm.customerId} onChange={(e) => setJobCardForm({ ...jobCardForm, customerId: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs">
                  {customers.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input value={jobCardForm.vehicle} onChange={(e) => setJobCardForm({ ...jobCardForm, vehicle: e.target.value })} placeholder="Vehicle" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={jobCardForm.reg} onChange={(e) => setJobCardForm({ ...jobCardForm, reg: e.target.value })} placeholder="Registration" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <input value={jobCardForm.serviceDesc} onChange={(e) => setJobCardForm({ ...jobCardForm, serviceDesc: e.target.value })} placeholder="Work description" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <CurrencyInput currency={settings.currency} valueCents={jobCardForm.unitPriceCents} onChangeCents={(c) => setJobCardForm({ ...jobCardForm, unitPriceCents: c })} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs tabular" />
                <button type="submit" disabled={!canMutate} className="w-full bg-[#10264B] disabled:opacity-50 text-white text-xs font-semibold py-2 rounded-lg cursor-pointer">{jobCardForm.id ? 'Save Job Card' : 'Create Job Card'}</button>
              </form>
              <div className="lg:col-span-8 space-y-3">
                {jobCards.filter((jc) => (showArchived ? true : !jc.archived)).map((jc) => (
                  <div key={jc.id} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap justify-between items-center gap-2">
                    <div>
                      <div className="font-bold text-[#10264B]">{jc.jobNo} • {jc.vehicle}</div>
                      <div className="text-xs text-slate-500">{jc.reg} • {getCustomer(jc.customerId).name}</div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setJobCardForm({ id: jc.id, customerId: jc.customerId, vehicle: jc.vehicle, reg: jc.reg, mileage: jc.mileage, serviceDesc: jc.items[0]?.description || 'Service', unitPriceCents: jc.items[0]?.unitPriceCents || 0, status: jc.status })} className="text-xs font-semibold text-slate-600 cursor-pointer">Edit</button>
                      <button onClick={() => handleConvertJobCard(jc)} className="bg-[#079AA8] text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">{jc.convertedInvoiceId ? 'Open Invoice' : 'Convert Once'}</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REPORTS & TAX */}
          {portalTab === 'reports' && (
            <div className="space-y-4">
              <div className="grid md:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-slate-200 p-5"><div className="text-xs text-slate-500">Output {settings.taxLabel} ({reportingCode})</div><div className="text-2xl font-extrabold tabular">{formatCents(metrics.outputVatCents, reportingCode)}</div></div>
                <div className="bg-white rounded-xl border border-slate-200 p-5"><div className="text-xs text-slate-500">Claimable Input {settings.taxLabel} ({reportingCode})</div><div className="text-2xl font-extrabold tabular text-[#079AA8]">{formatCents(metrics.claimableInputVatCents, reportingCode)}</div></div>
                <div className="bg-[#10264B] text-white rounded-xl p-5"><div className="text-xs text-slate-300">Estimated Net {settings.taxLabel} ({reportingCode})</div><div className="text-2xl font-extrabold tabular text-[#D9A52D]">{formatCents(metrics.netVatCents, reportingCode)}</div></div>
              </div>
            </div>
          )}

          {/* LOCAL LEDGER HELPER */}
          {portalTab === 'assistant' && (
            <div className="max-w-3xl bg-white rounded-xl border border-slate-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-extrabold text-[#10264B] flex items-center gap-2"><Sparkles className="w-5 h-5 text-[#079AA8]" /> Local Ledger Helper</h1>
                <span className="text-[11px] text-slate-500">Deterministic local rules (no LLM API)</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {['All-time summary', 'Currency breakdown', 'This month', 'VAT summary', 'Low stock', 'Draft WhatsApp reminder'].map((chip) => (
                  <button key={chip} onClick={() => runAiAssistant(chip)} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#F3F6F9] border border-slate-200 text-[#10264B] hover:border-[#079AA8] cursor-pointer">
                    {chip}
                  </button>
                ))}
              </div>
              <div className="space-y-2.5 max-h-80 overflow-y-auto bg-[#F3F6F9] p-4 rounded-xl border border-slate-200">
                {aiMessages.map((m, idx) => (
                  <div key={idx} className={`p-3 rounded-xl text-sm whitespace-pre-line ${m.role === 'user' ? 'bg-[#10264B] text-white ml-8' : 'bg-white text-[#172235] border border-slate-200 mr-8'}`}>
                    {m.text}
                    {m.role === 'assistant' && m.text.includes('Draft WhatsApp reminder') && (
                      <button onClick={() => copyText(m.text, 'Reminder copied')} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#079AA8] cursor-pointer"><Copy className="w-3.5 h-3.5" /> Copy</button>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input value={aiInput} onChange={(e) => setAiInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && runAiAssistant()} placeholder="Ask about cashflow, currencies, tax, stock, or reminders..." className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm" />
                <button onClick={() => runAiAssistant()} className="bg-[#079AA8] text-white px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-1 cursor-pointer"><Send className="w-4 h-4" /> Run</button>
              </div>
            </div>
          )}

          {/* SETTINGS, SUBSCRIPTION GATING, SUPABASE AUTH & AUDIT LOG */}
          {portalTab === 'settings' && (
            <div className="max-w-4xl space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-[#10264B]">Subscription & 7-Day Trial Status</h2>
                    <p className="text-xs text-slate-500">
                      Current tier: <span className="font-bold uppercase">{planMode}</span> • Trial ends {trialEndsAt} ({trialDaysLeft}d left) • Billing: {billingInterval}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setBillingInterval(billingInterval === 'monthly' ? 'annual' : 'monthly')} className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 cursor-pointer">
                      Switch to {billingInterval === 'monthly' ? 'Annual' : 'Monthly'}
                    </button>
                  </div>
                </div>
                <div className="grid sm:grid-cols-4 gap-2 text-xs">
                  {[
                    { name: 'Paystack', enabled: false, note: 'Pending compliance / env key' },
                    { name: 'PayFast', enabled: false, note: 'Not configured yet' },
                    { name: 'Stripe', enabled: false, note: 'Not configured yet' },
                    { name: 'PayPal', enabled: false, note: 'Not configured yet' },
                  ].map((p) => (
                    <div key={p.name} className="rounded-lg border border-slate-200 bg-[#F3F6F9] p-3">
                      <div className="font-bold text-[#10264B]">{p.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{p.enabled ? 'Active' : p.note}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <h1 className="text-xl font-extrabold text-[#10264B]">International Business Profile & Tax Settings</h1>
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <input disabled={!isOwner} value={settings.businessName} onChange={(e) => setSettings({ ...settings, businessName: e.target.value })} placeholder="Business Name" className="border border-slate-300 rounded-lg px-3 py-2" />
                  <input disabled={!isOwner} value={settings.countryCode} onChange={(e) => setSettings({ ...settings, countryCode: e.target.value.toUpperCase() })} placeholder="Country Code (e.g. ZA, US, GB)" className="border border-slate-300 rounded-lg px-3 py-2" />
                  <input disabled={!isOwner} value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} placeholder="Time Zone" className="border border-slate-300 rounded-lg px-3 py-2" />
                  <input disabled={!isOwner} value={settings.taxLabel} onChange={(e) => setSettings({ ...settings, taxLabel: e.target.value })} placeholder="Tax Label (VAT / GST / Sales Tax)" className="border border-slate-300 rounded-lg px-3 py-2" />
                  <input disabled={!isOwner} value={settings.regNumber} onChange={(e) => setSettings({ ...settings, regNumber: e.target.value })} placeholder="Registration Number (optional)" className="border border-slate-300 rounded-lg px-3 py-2" />
                  <input disabled={!isOwner} value={settings.vatNumber} onChange={(e) => setSettings({ ...settings, vatNumber: e.target.value })} placeholder="Tax / VAT Number (optional)" className="border border-slate-300 rounded-lg px-3 py-2" />
                  <input disabled={!isOwner} value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} placeholder="Email" className="border border-slate-300 rounded-lg px-3 py-2" />
                  <input disabled={!isOwner} value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} placeholder="Phone" className="border border-slate-300 rounded-lg px-3 py-2" />
                  <input disabled={!isOwner} value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} placeholder="Address" className="border border-slate-300 rounded-lg px-3 py-2" />
                  <select disabled={!isOwner} value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.target.value })} className="border border-slate-300 rounded-lg px-3 py-2">
                    {Object.keys(CURRENCY_CATALOG).map((c) => <option key={c} value={c}>{CURRENCY_CATALOG[c].name}</option>)}
                  </select>
                </div>
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" checked={settings.isVatRegistered} disabled={!isOwner} onChange={(e) => setSettings({ ...settings, isVatRegistered: e.target.checked })} />
                  Tax/VAT-Registered Business (new drafts & future snapshots only)
                </label>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs">
                <h2 className="text-base font-extrabold text-[#10264B]">Industry & Invoice Branding</h2>
                <div className="flex flex-wrap items-center gap-3">
                  {settings.logoId && logos[settings.logoId] && <img src={logos[settings.logoId]} alt="Your logo" style={{ maxHeight: 48 }} />}
                  <label className="inline-flex items-center gap-1.5 border border-slate-300 rounded-lg px-3 py-2 font-semibold cursor-pointer">
                    <Upload className="w-4 h-4" /> Upload logo (under 500 KB)
                    <input type="file" accept="image/*" disabled={!isOwner} onChange={handleLogoUpload} className="hidden" />
                  </label>
                  <label className="inline-flex items-center gap-2">Brand colour
                    <input type="color" disabled={!isOwner} value={settings.brandColor} onChange={(e) => setSettings({ ...settings, brandColor: e.target.value })} />
                  </label>
                </div>
                <button
                  disabled={!isOwner}
                  onClick={() => {
                    if (!confirmReset) return setConfirmReset(true);
                    Object.keys(localStorage).filter((k) => k.startsWith(STORAGE_PREFIX)).forEach((k) => localStorage.removeItem(k));
                    window.location.reload();
                  }}
                  className="inline-flex items-center gap-1 text-rose-700 font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> {confirmReset ? 'Click again to erase everything' : 'Reset saved data'}
                </button>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <h2 className="text-base font-extrabold text-[#10264B]">Supabase Login & Sync</h2>
                <div className="text-xs text-slate-600">{authStatus}</div>
                <form onSubmit={handleSupabaseSignIn} className="flex flex-wrap gap-2">
                  <input value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="Supabase email" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <input type="password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Password" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                  <button type="submit" className="bg-[#10264B] text-white px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer">Sign In</button>
                  <button type="button" onClick={handleSupabaseSyncNow} className="bg-[#079AA8] text-white px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer">Sync Ledger</button>
                </form>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
                <h2 className="text-base font-extrabold text-[#10264B]">Audit Log</h2>
                {auditLog.slice(0, 10).map((a) => (
                  <div key={a.id} className="text-xs text-slate-600 border-b border-slate-100 py-1.5">
                    {a.at} • <span className="font-semibold">{a.actor}</span> • {a.action} • {a.summary}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {paymentModalInvoice && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-[#10264B]">Record Payment — {paymentModalInvoice.number}</h3>
            <CurrencyInput currency={paymentModalInvoice.currency || settings.currency} valueCents={paymentAmountCents} onChangeCents={setPaymentAmountCents} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm tabular" />
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"><option value="EFT">EFT</option><option value="Card">Card</option><option value="Cash">Cash</option></select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setPaymentModalInvoice(null)} className="px-4 py-2 text-sm font-semibold cursor-pointer">Cancel</button>
              <button onClick={handleRecordPayment} className="px-4 py-2 text-sm font-semibold bg-emerald-600 text-white rounded-lg cursor-pointer">Confirm</button>
            </div>
          </div>
        </div>
      )}

      {adjModalInvoice && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-[#10264B]">Adjustment Note — {adjModalInvoice.number}</h3>
            <select value={adjKind} onChange={(e) => setAdjKind(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
              <option value="credit_note">Credit Note (blocked if &gt; balance due)</option>
              <option value="debit_note">Debit Note</option>
            </select>
            {adjKind === 'credit_note' && adjModalInvoice.stockDeducted && returnableLines(adjModalInvoice).map((l) => (
              <label key={l.productId} className="flex items-center justify-between gap-2 text-xs">
                <span>{l.name} returned (max {l.max})</span>
                <input type="number" min="0" max={l.max} value={returnQty[l.productId] || ''} onChange={(e) => changeReturnQty(adjModalInvoice, l.productId, Number(e.target.value))} className="w-20 border border-slate-300 rounded px-2 py-1" />
              </label>
            ))}
            <CurrencyInput currency={adjModalInvoice.currency || settings.currency} valueCents={adjAmountCents} onChangeCents={setAdjAmountCents} className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm tabular" />
            <input value={adjReason} onChange={(e) => setAdjReason(e.target.value)} placeholder="Reason" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setAdjModalInvoice(null)} className="px-4 py-2 text-sm font-semibold cursor-pointer">Cancel</button>
              <button onClick={handleAddAdjustment} className="px-4 py-2 text-sm font-semibold bg-[#10264B] text-white rounded-lg cursor-pointer">Issue Note</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 bg-[#10264B] text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-xl shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#079AA8]" /> {toast.msg}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <PortalErrorBoundary>
      <AppInner />
    </PortalErrorBoundary>
  );
}