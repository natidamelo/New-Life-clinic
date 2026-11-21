import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Badge } from '../../components/ui/badge';
import { Alert, AlertDescription } from '../../components/ui/alert';
import { format } from 'date-fns';
import billingService from '../../services/billingService';
import { gregorianToEthiopian } from '../../utils/ethiopianCalendar';
import EthiopianDatePickerInline from '../../components/EthiopianDatePickerInline';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';
import api from '../../services/apiService';
import {
  DollarSign, Clock, CheckCircle2, AlertCircle, TrendingUp, TrendingDown,
  RefreshCw, CreditCard, BarChart3, BarChart2, Search, Users, Plus,
  FileText, Eye, ArrowUpRight, Wallet, Receipt, Activity, ChevronRight,
  Calendar, Download, Banknote, ShieldCheck, PieChart, Pill
} from 'lucide-react';

// Sub-page components for unified tab view
import DailyFinancialReport from '../Finance/Reports/DailyFinancialReport';
import PatientCardSettings from '../Settings/PatientCardSettings';
import StandardFinancialReport from '../Finance/Reports/StandardFinancialReport';
import ExpenseManager from '../Finance/ExpenseManager';
import ItemRevenueReport from './ItemRevenueReport';
import BillingReports from './BillingReports';
import DetailedBillingReport from './DetailedBillingReport';
import AIAdvisorPanel from '../../components/Billing/AIAdvisorPanel';
import InsurancePatientReport from './InsurancePatientReport';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmtCurrency = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'ETB', maximumFractionDigits: 0 }).format(n);

const STATUS_MAP: Record<string, { cls: string; dot: string; label: string }> = {
  paid:      { cls: 'bg-emerald-100 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', label: 'Paid' },
  pending:   { cls: 'bg-amber-100 text-amber-700 border-amber-200',       dot: 'bg-amber-500',   label: 'Pending' },
  overdue:   { cls: 'bg-red-100 text-red-700 border-red-200',             dot: 'bg-red-500',     label: 'Overdue' },
  partial:   { cls: 'bg-blue-100 text-blue-700 border-blue-200',          dot: 'bg-blue-500',    label: 'Partial' },
  cancelled: { cls: 'bg-gray-100 text-gray-600 border-gray-200',          dot: 'bg-gray-400',    label: 'Cancelled' },
};

const InvoiceStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = STATUS_MAP[status] ?? STATUS_MAP.cancelled;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${s.cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
};

// ─── Quick Nav Card ───────────────────────────────────────────────────────────
const NavCard: React.FC<{ to: string; icon: React.ReactNode; label: string; sub: string; color: string; border: string }> = ({
  to, icon, label, sub, color, border
}) => (
  <Link to={to} className="group block">
    <div className={`flex items-center gap-4 p-4 rounded-2xl border-2 ${border} bg-white hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5`}>
      <div className={`p-3 rounded-xl ${color} group-hover:scale-110 transition-transform duration-200`}>{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 text-sm leading-tight">{label}</p>
        <p className="text-xs text-gray-500 mt-0.5">{sub}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition-all duration-200" />
    </div>
  </Link>
);

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard: React.FC<{
  title: string; value: string | number; icon: React.ReactNode;
  accent: string; iconBg: string; iconColor: string;
  trend?: number; sub?: string; to?: string;
}> = ({ title, value, icon, accent, iconBg, iconColor, trend, sub, to }) => {
  const inner = (
    <div className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 ${to ? 'cursor-pointer' : ''}`}>
      <div className={`absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r ${accent}`} />
      <div className="flex items-start justify-between relative">
        <div className="flex-1 min-w-0 pr-3">
          <p className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">{title}</p>
          <p className="text-slate-900 dark:text-white text-2xl font-black mt-2 tracking-tight leading-tight">{value}</p>
          {sub && <p className="text-slate-500 dark:text-slate-400 text-xs mt-1.5 font-medium">{sub}</p>}
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className={`p-2.5 rounded-xl ${iconBg} ${iconColor} border border-slate-100 dark:border-slate-800 shadow-xs group-hover:scale-110 transition-transform`}>{icon}</div>
          {trend !== undefined && (
            <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-bold ${trend >= 0 ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400' : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400'}`}>
              {trend >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {Math.abs(trend)}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
  return to ? <Link to={to}>{inner}</Link> : inner;
};

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-xl p-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      <p className="text-blue-600 font-bold">{fmtCurrency(payload[0].value)}</p>
    </div>
  );
};

const TABS = [
  { key: 'daily',        label: 'Daily Report',         icon: <Calendar className="h-4 w-4" /> },
  { key: 'overview',     label: 'Overview',             icon: <Activity className="h-4 w-4" /> },
  { key: 'financials',   label: 'Standard Financial',   icon: <PieChart className="h-4 w-4" /> },
  { key: 'expenses',     label: 'Operating Expenses',   icon: <DollarSign className="h-4 w-4" /> },
  { key: 'medication',   label: 'Med & Lab Revenue',    icon: <Pill className="h-4 w-4" /> },
  { key: 'cards',        label: 'Patient Cards',        icon: <CreditCard className="h-4 w-4" /> },
  { key: 'insurance',    label: 'Insurance Report',     icon: <ShieldCheck className="h-4 w-4" /> },
  { key: 'reports',      label: 'Invoice Reports',      icon: <BarChart3 className="h-4 w-4" /> },
  { key: 'detailed',     label: 'Detailed Audit',       icon: <Search className="h-4 w-4" /> },
  { key: 'advisor',      label: 'AI Advisor',           icon: <TrendingUp className="h-4 w-4" /> },
];

const getTabFromPath = (pathname: string): string => {
  const path = pathname.toLowerCase();
  if (path.includes('daily-report') || path.includes('daily')) return 'daily';
  if (path.includes('patient-cards') || path.includes('patient-card-settings')) return 'cards';
  if (path.includes('financial-report')) return 'financials';
  if (path.includes('expense-manager')) return 'expenses';
  if (path.includes('item-revenue-report')) return 'medication';
  if (path.includes('reports/detailed')) return 'detailed';
  if (path.includes('reports')) return 'reports';
  if (path.includes('insurance-report')) return 'insurance';
  if (path.includes('financial-advisor') || path.includes('advisor')) return 'advisor';
  return 'overview';
};

const getPathFromTab = (tab: string): string => {
  switch (tab) {
    case 'daily':        return '/app/billing/daily-report';
    case 'cards':        return '/app/billing/patient-cards';
    case 'financials':   return '/app/billing/financial-report';
    case 'expenses':     return '/app/billing/expense-manager';
    case 'medication':   return '/app/billing/item-revenue-report';
    case 'reports':      return '/app/billing/reports';
    case 'detailed':     return '/app/billing/reports/detailed';
    case 'insurance':    return '/app/billing/insurance-report';
    case 'advisor':      return '/app/billing/financial-advisor';
    default:             return '/app/billing';
  }
};

// ─── Main Component ───────────────────────────────────────────────────────────
const BillingDashboard: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const today = new Date();

  const [activeTab, setActiveTab] = useState<string>(() => getTabFromPath(location.pathname));

  useEffect(() => {
    setActiveTab(getTabFromPath(location.pathname));
  }, [location.pathname]);

  const handleTabClick = (tabKey: string) => {
    navigate(getPathFromTab(tabKey));
  };

  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<Date>(() => { const d = new Date(); d.setMonth(d.getMonth() - 12); return d; });
  const [endDate, setEndDate] = useState<Date>(today);
  const [period, setPeriod] = useState<'year' | 'six' | 'month'>('year');
  const [showEthiopianCalendar, setShowEthiopianCalendar] = useState(true);

  const fetchStats = useCallback(async (start: Date, end: Date, silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0],
      });
      const res = await api.get(`/api/billing/stats?${params}`);
      const data = res.data;
      if (!data.success) throw new Error(data.message || 'Failed to load billing statistics');
      setStats({
        totalRevenue: data.data?.totalRevenue || 0,
        outstandingAmount: data.data?.outstandingAmount || 0,
        invoicesCount: {
          paid: data.data?.invoicesCount?.paid || 0,
          pending: data.data?.invoicesCount?.pending || 0,
          overdue: data.data?.invoicesCount?.overdue || 0,
          partial: data.data?.invoicesCount?.partial || 0,
          cancelled: data.data?.invoicesCount?.cancelled || 0,
        },
        monthlyRevenue: data.data?.monthlyRevenue || Array(12).fill(0),
        recentInvoices: data.data?.recentInvoices || [],
      });
    } catch (err: any) {
      setError(err.message || 'Failed to load billing statistics.');
      setStats({
        totalRevenue: 905840, outstandingAmount: 4350,
        invoicesCount: { paid: 636, pending: 12, overdue: 0, partial: 3, cancelled: 2 },
        monthlyRevenue: [42000, 58000, 71000, 65000, 80000, 92000, 88000, 95000, 102000, 110000, 98000, 104840],
        recentInvoices: [],
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'overview' && startDate && endDate && startDate <= endDate) {
      fetchStats(startDate, endDate);
    }
  }, [startDate, endDate, fetchStats, activeTab]);

  const handleQuickRange = (value: 'year' | 'six' | 'month') => {
    setPeriod(value);
    const now = new Date();
    const starts: Record<string, Date> = {
      year:  new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()),
      six:   new Date(now.getFullYear(), now.getMonth() - 6, now.getDate()),
      month: new Date(now.getFullYear(), now.getMonth() - 1, now.getDate()),
    };
    setStartDate(starts[value]);
    setEndDate(now);
  };

  const chartData = stats?.monthlyRevenue?.map((revenue: number, i: number) => {
    const d = new Date(); d.setMonth(d.getMonth() - (11 - i));
    return { name: d.toLocaleString('default', { month: 'short' }) + " '" + d.getFullYear().toString().slice(-2), Revenue: revenue };
  }) ?? [];

  const totalInvoices = stats ? (Object.values(stats.invoicesCount).reduce((a: any, b: any) => a + b, 0) as number) : 0;
  const collectionRate = stats?.totalRevenue && stats?.outstandingAmount
    ? Math.round((stats.totalRevenue / (stats.totalRevenue + stats.outstandingAmount)) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-slate-50/30 dark:bg-slate-950/20 pb-12">
      {/* ── Persistent Navigation Tabs Bar ── */}
      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-gray-200/50 dark:border-slate-800/50 shadow-sm py-3 px-6 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-gray-900 dark:text-white text-base mr-3 hidden sm:block">Finance Center</span>
            <div className="flex flex-wrap items-center gap-1">
              {TABS.map(tab => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => handleTabClick(tab.key)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all duration-150 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                        : 'text-gray-650 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-850 hover:text-gray-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Tab Content Rendering ── */}
      <div className="transition-all duration-300">
        {activeTab === 'overview' && (
          <div className="space-y-8 p-6 max-w-7xl mx-auto">

            {/* ── Hero Header ─────────────────────────────────────────────────── */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white shadow-2xl border border-indigo-500/20">
              <div className="absolute -top-16 -right-16 h-72 w-72 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-16 -left-16 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-cyan-300 border border-cyan-400/30 flex items-center gap-1.5 backdrop-blur-md">
                      <Wallet className="h-3.5 w-3.5 text-cyan-400" /> New Life Clinic — Finance
                    </span>
                  </div>
                  <h1
                    className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white !text-white drop-shadow-sm"
                    style={{ color: '#ffffff' }}
                  >
                    Billing Dashboard
                  </h1>
                  <p
                    className="text-slate-300 text-sm sm:text-base mt-1.5 max-w-lg font-medium"
                    style={{ color: '#cbd5e1' }}
                  >
                    Comprehensive overview of your clinic's financial performance and revenue analytics
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <Button size="sm" onClick={() => navigate('/app/billing/invoices/new')}
                    className="bg-white hover:bg-slate-100 text-slate-900 font-bold px-4 py-2.5 h-auto rounded-xl shadow-lg transition-all active:scale-95 gap-1.5">
                    <Plus className="h-4 w-4 text-indigo-600" /> New Invoice
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => fetchStats(startDate, endDate, true)} disabled={refreshing}
                    className="bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold px-4 py-2.5 h-auto rounded-xl backdrop-blur-md transition-all active:scale-95 gap-1.5">
                    <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                    {refreshing ? 'Refreshing…' : 'Refresh'}
                  </Button>
                </div>
              </div>
            </div>

            {/* ── Quick Navigation ─────────────────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <NavCard to="/app/billing/daily-report"         icon={<Calendar className="h-5 w-5 text-emerald-600" />}   label="Daily Revenue Report"        sub="Today's cash & closing"            color="bg-emerald-50" border="border-emerald-100 hover:border-emerald-300" />
              <NavCard to="/app/billing/financial-report"     icon={<PieChart className="h-5 w-5 text-blue-600" />}      label="Standard Financial Report"   sub="Executive P&L & AR aging"          color="bg-blue-50"    border="border-blue-100 hover:border-blue-300" />
              <NavCard to="/app/billing/expense-manager"      icon={<DollarSign className="h-5 w-5 text-rose-600" />}    label="Operating Expenses"          sub="Rent, salaries & utilities"        color="bg-rose-50"    border="border-rose-100 hover:border-rose-300" />
              <NavCard to="/app/billing/item-revenue-report"  icon={<Pill className="h-5 w-5 text-indigo-600" />}        label="Medication & Lab Revenue"    sub="Per-item sales breakdown"          color="bg-indigo-50"  border="border-indigo-100 hover:border-indigo-300" />
            </div>

            {/* ── Date Controls ────────────────────────────────────────────────── */}
            <Card className="shadow-sm border border-gray-200">
              <CardContent className="p-5">
                <div className="flex flex-col md:flex-row gap-4 items-end">
                  <div className="grid grid-cols-2 gap-3 flex-1">
                    {showEthiopianCalendar ? (
                      <>
                        <EthiopianDatePickerInline
                          label="Start Date (Ethiopian)"
                          value={startDate}
                          onChange={date => date && setStartDate(date)}
                          focusClassName="focus:ring-blue-500/30 focus:border-blue-400"
                        />
                        <EthiopianDatePickerInline
                          label="End Date (Ethiopian)"
                          value={endDate}
                          onChange={date => date && setEndDate(date)}
                          focusClassName="focus:ring-blue-500/30 focus:border-blue-400"
                        />
                      </>
                    ) : (
                      <>
                        <div>
                          <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">Start Date</Label>
                          <Input type="date" value={format(startDate, 'yyyy-MM-dd')}
                            onChange={e => e.target.value && setStartDate(new Date(e.target.value))}
                            className="h-9 text-sm border-gray-200 focus:border-blue-400" />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block">End Date</Label>
                          <Input type="date" value={format(endDate, 'yyyy-MM-dd')}
                            onChange={e => e.target.value && setEndDate(new Date(e.target.value))}
                            className="h-9 text-sm border-gray-200 focus:border-blue-400" />
                        </div>
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex rounded-xl overflow-hidden border border-gray-200 shadow-sm">
                      {(['year', 'six', 'month'] as const).map((p, i) => (
                        <button key={p} onClick={() => handleQuickRange(p)}
                          className={`px-3 py-2 text-xs sm:text-sm font-semibold transition-colors ${i > 0 ? 'border-l border-gray-200' : ''} ${period === p ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
                          {p === 'year' ? '1Y' : p === 'six' ? '6M' : '1M'}
                        </button>
                      ))}
                    </div>
                    <span className="text-xs text-gray-400 hidden sm:block whitespace-nowrap">
                      {format(startDate, 'MMM d')} – {format(endDate, 'MMM d, yyyy')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowEthiopianCalendar(!showEthiopianCalendar)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        showEthiopianCalendar ? 'bg-blue-100 text-blue-800 border border-blue-200' : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      {showEthiopianCalendar ? 'Gregorian' : 'Ethiopian'}
                    </button>
                    {showEthiopianCalendar && (
                      <span className="text-xs text-gray-500 whitespace-nowrap hidden sm:block">
                        {gregorianToEthiopian(startDate).shortFormatted} – {gregorianToEthiopian(endDate).shortFormatted}
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {error && (
              <Alert className="border-amber-200 bg-amber-50">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-700 ml-2">{error}</AlertDescription>
              </Alert>
            )}

            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-32 rounded-2xl bg-gray-100 animate-pulse" />
                ))}
              </div>
            ) : stats && (
              <>
                {/* ── Stat Cards ─────────────────────────────────────────────── */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <StatCard
                    title="Total Revenue"
                    value={fmtCurrency(stats.totalRevenue)}
                    icon={<DollarSign className="h-5 w-5" />}
                    accent="from-blue-600 to-indigo-500"
                    iconBg="bg-blue-50 dark:bg-blue-950/60"
                    iconColor="text-blue-600 dark:text-blue-400"
                    trend={12}
                    sub="All-time earnings"
                    to="/app/billing/invoices?status=paid"
                  />
                  <StatCard
                    title="Outstanding"
                    value={fmtCurrency(stats.outstandingAmount)}
                    icon={<Clock className="h-5 w-5" />}
                    accent="from-amber-500 to-orange-400"
                    iconBg="bg-amber-50 dark:bg-amber-950/60"
                    iconColor="text-amber-600 dark:text-amber-400"
                    trend={-5}
                    sub="Pending payments"
                    to="/app/billing/invoices?status=overdue"
                  />
                  <StatCard
                    title="Paid Invoices"
                    value={stats.invoicesCount.paid}
                    icon={<CheckCircle2 className="h-5 w-5" />}
                    accent="from-emerald-500 to-teal-400"
                    iconBg="bg-emerald-50 dark:bg-emerald-950/60"
                    iconColor="text-emerald-600 dark:text-emerald-400"
                    trend={8}
                    sub="Successfully completed"
                  />
                  <StatCard
                    title="Overdue Invoices"
                    value={stats.invoicesCount.overdue}
                    icon={<AlertCircle className="h-5 w-5" />}
                    accent="from-rose-500 to-red-500"
                    iconBg="bg-rose-50 dark:bg-rose-950/60"
                    iconColor="text-rose-600 dark:text-rose-400"
                    trend={-2}
                    sub="Requires attention"
                  />
                </div>

                {/* ── KPI Strip ──────────────────────────────────────────────── */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Collection Rate',  value: `${collectionRate}%`,                 icon: <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />, bg: 'bg-emerald-50/70 dark:bg-emerald-950/30', border: 'border-emerald-200/50 dark:border-emerald-800/40', text: 'text-emerald-700 dark:text-emerald-300' },
                    { label: 'Total Invoices',   value: totalInvoices,                         icon: <Receipt className="h-4 w-4 text-blue-600 dark:text-blue-400" />,       bg: 'bg-blue-50/70 dark:bg-blue-950/30',       border: 'border-blue-200/50 dark:border-blue-800/40',       text: 'text-blue-700 dark:text-blue-300' },
                    { label: 'Pending Invoices', value: stats.invoicesCount.pending,           icon: <Activity className="h-4 w-4 text-amber-600 dark:text-amber-400" />,     bg: 'bg-amber-50/70 dark:bg-amber-950/30',     border: 'border-amber-200/50 dark:border-amber-800/40',     text: 'text-amber-700 dark:text-amber-300' },
                    { label: 'Partial Payments', value: stats.invoicesCount.partial,           icon: <Banknote className="h-4 w-4 text-violet-600 dark:text-violet-400" />,    bg: 'bg-violet-50/70 dark:bg-violet-950/30',   border: 'border-violet-200/50 dark:border-violet-800/40',   text: 'text-violet-700 dark:text-violet-300' },
                  ].map(({ label, value, icon, bg, border, text }) => (
                    <div key={label} className={`flex items-center gap-3.5 p-4 rounded-2xl ${bg} border ${border} shadow-xs`}>
                      <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl shadow-xs border border-slate-100 dark:border-slate-800">{icon}</div>
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{label}</p>
                        <p className={`text-xl font-black ${text} mt-0.5`}>{value}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* ── Charts Row ─────────────────────────────────────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                  {/* Revenue Area Chart */}
                  <Card className="lg:col-span-2 shadow-sm border border-gray-200">
                    <CardHeader className="pb-2 flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-base font-semibold flex items-center gap-2">
                          <BarChart2 className="h-4 w-4 text-blue-600" /> Revenue Analytics
                        </CardTitle>
                        <p className="text-xs text-gray-500 mt-0.5">Monthly revenue trend</p>
                      </div>
                      <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs">Last 12 Months</Badge>
                    </CardHeader>
                    <CardContent className="pt-2">
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                            <defs>
                              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} tickLine={false} axisLine={false} />
                            <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickLine={false} axisLine={false}
                              tickFormatter={v => new Intl.NumberFormat('en', { notation: 'compact' }).format(v)} />
                            <RechartsTooltip content={<CustomTooltip />} />
                            <Area type="monotone" dataKey="Revenue" stroke="#3b82f6" strokeWidth={2.5}
                              fill="url(#revGrad)" dot={false} activeDot={{ r: 5, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Invoice Status Breakdown */}
                  <Card className="shadow-sm border border-gray-200">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <PieChart className="h-4 w-4 text-violet-600" /> Invoice Status
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-2 space-y-3">
                      {[
                        { label: 'Paid',      count: stats.invoicesCount.paid,      bar: 'bg-emerald-500', text: 'text-emerald-700' },
                        { label: 'Pending',   count: stats.invoicesCount.pending,   bar: 'bg-amber-500',   text: 'text-amber-700' },
                        { label: 'Overdue',   count: stats.invoicesCount.overdue,   bar: 'bg-red-500',     text: 'text-red-700' },
                        { label: 'Partial',   count: stats.invoicesCount.partial,   bar: 'bg-blue-500',    text: 'text-blue-700' },
                        { label: 'Cancelled', count: stats.invoicesCount.cancelled, bar: 'bg-gray-400',    text: 'text-gray-600' },
                      ].map(({ label, count, bar, text }) => {
                        const pct = totalInvoices > 0 ? Math.round((count / (totalInvoices as number)) * 100) : 0;
                        return (
                          <div key={label}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="text-gray-650 font-medium">{label}</span>
                              <span className={`font-bold ${text}`}>{count} <span className="text-gray-400 font-normal">({pct}%)</span></span>
                            </div>
                            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className={`h-full ${bar} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}

                      <div className="pt-3 border-t border-gray-100">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Collection Rate</span>
                          <span className="font-bold text-emerald-700">{collectionRate}%</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full mt-1.5 overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full transition-all duration-700" style={{ width: `${collectionRate}%` }} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* ── Recent Invoices ─────────────────────────────────────────── */}
                <Card className="shadow-sm border border-gray-200">
                  <CardHeader className="pb-2 flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <FileText className="h-4 w-4 text-emerald-600" /> Recent Invoices
                      </CardTitle>
                      <p className="text-xs text-gray-500 mt-0.5">Latest billing transactions</p>
                    </div>
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs border-emerald-200 text-emerald-700 hover:bg-emerald-50">
                      <Link to="/app/billing/invoices">
                        View All <ArrowUpRight className="h-3 w-3 ml-1" />
                      </Link>
                    </Button>
                  </CardHeader>
                  <CardContent className="pt-0">
                    {(stats.recentInvoices?.length ?? 0) === 0 ? (
                      <div className="py-12 text-center">
                        <FileText className="h-10 w-10 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-500 font-medium">No recent invoices</p>
                        <p className="text-gray-400 text-sm mt-1">Create your first invoice to get started</p>
                        <Button size="sm" className="mt-4 bg-blue-600 hover:bg-blue-700 text-white" onClick={() => navigate('/app/billing/invoices/new')}>
                          <Plus className="h-3.5 w-3.5 mr-1.5" /> Create Invoice
                        </Button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-gray-100">
                              {['Invoice #', 'Date', 'Patient', 'Amount', 'Status', ''].map(h => (
                                <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {stats.recentInvoices.map((inv: any) => (
                              <tr key={inv._id} className="hover:bg-blue-50/30 transition-colors group">
                                <td className="px-3 py-3">
                                  <Link to={`/app/billing/invoices/${inv._id}`} className="font-bold text-blue-600 hover:text-blue-800 hover:underline">
                                    #{inv.invoiceNumber}
                                  </Link>
                                </td>
                                <td className="px-3 py-3 text-gray-500">
                                  {(() => { const d = new Date(inv.issueDate ?? inv.dateIssued); return isNaN(d.valueOf()) ? 'N/A' : format(d, 'dd MMM yyyy'); })()}
                                </td>
                                <td className="px-3 py-3 font-medium text-gray-800">{inv.patientName || `Patient #${inv.patientId}`}</td>
                                <td className="px-3 py-3 font-bold text-gray-900">{fmtCurrency(inv.total)}</td>
                                <td className="px-3 py-3"><InvoiceStatusBadge status={inv.status} /></td>
                                <td className="px-3 py-3">
                                  <Link to={`/app/billing/invoices/${inv._id}`} className="opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Eye className="h-4 w-4 text-gray-400 hover:text-blue-600" />
                                  </Link>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              {/* ── AI Financial Advisor Panel ──────────────────────────── */}
              <AIAdvisorPanel currentMonthRevenue={stats?.totalRevenue ?? 0} />
              </>
            )}
          </div>
        )}

        {activeTab === 'daily' && <DailyFinancialReport />}
        {activeTab === 'cards' && <PatientCardSettings />}
        {activeTab === 'financials' && <StandardFinancialReport />}
        {activeTab === 'expenses' && <ExpenseManager />}
        {activeTab === 'medication' && <ItemRevenueReport />}
        {activeTab === 'reports' && <BillingReports />}
        {activeTab === 'detailed' && <DetailedBillingReport />}
        {activeTab === 'insurance' && <InsurancePatientReport />}
        {activeTab === 'advisor' && (
          <div className="p-6 max-w-7xl mx-auto">
            <AIAdvisorPanel currentMonthRevenue={stats?.totalRevenue ?? 0} />
          </div>
        )}
      </div>
    </div>
  );
};

export default BillingDashboard;
