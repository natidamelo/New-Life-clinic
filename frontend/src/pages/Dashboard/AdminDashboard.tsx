import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import { Skeleton } from '../../components/ui/skeleton';
import { Button } from '../../components/ui/button';
import adminService, { AdminDashboardStats } from '../../services/adminService';
import { universalDashboardService } from '../../services/universalDashboardService';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Users,
  Calendar,
  ShoppingCart,
  Camera,
  DollarSign,
  Settings,
  BarChart3,
  FlaskConical,
  UserCog,
  RefreshCw,
  ClipboardList,
  Zap,
  UserPlus,
  CalendarPlus,
  Package,
  Bed,
  Clock,
  Sparkles,
  ArrowRight,
  MapPin
} from 'lucide-react';

import { adminDashboardModules } from '../../config/dashboardModules.tsx';
import OptimizedDashboardWrapper from '../../components/dashboard/OptimizedDashboardWrapper';

// ─── Module icon map (lucide replacements for heroicons) ─────────────────────
const moduleIconMap: Record<string, React.ReactNode> = {
  facility:           <Building2 className="h-6 w-6" />,
  'patient-services': <Users className="h-6 w-6" />,
  appointments:       <Calendar className="h-6 w-6" />,
  pharmacy:           <ShoppingCart className="h-6 w-6" />,
  imaging:            <Camera className="h-6 w-6" />,
  finance:            <DollarSign className="h-6 w-6" />,
  reports:            <BarChart3 className="h-6 w-6" />,
  settings:           <Settings className="h-6 w-6" />,
  lab:                <FlaskConical className="h-6 w-6" />,
  'staff-management': <UserCog className="h-6 w-6" />,
};

// ─── Color map for module cards ───────────────────────────────────────────────
const moduleColorMap: Record<string, { bg: string; icon: string; border: string; glow: string; text: string }> = {
  facility:           { bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',  icon: 'text-emerald-500',  border: 'border-emerald-500/30 hover:border-emerald-500/60', glow: 'rgba(16,185,129,0.2)', text: 'text-emerald-600 dark:text-emerald-400' },
  'patient-services': { bg: 'bg-blue-500/10 dark:bg-blue-500/15',        icon: 'text-blue-500',     border: 'border-blue-500/30 hover:border-blue-500/60', glow: 'rgba(59,130,246,0.2)', text: 'text-blue-600 dark:text-blue-400' },
  appointments:       { bg: 'bg-violet-500/10 dark:bg-violet-500/15',    icon: 'text-violet-500',   border: 'border-violet-500/30 hover:border-violet-500/60', glow: 'rgba(139,92,246,0.2)', text: 'text-violet-600 dark:text-violet-400' },
  pharmacy:           { bg: 'bg-teal-500/10 dark:bg-teal-500/15',        icon: 'text-teal-500',     border: 'border-teal-500/30 hover:border-teal-500/60', glow: 'rgba(20,184,166,0.2)', text: 'text-teal-600 dark:text-teal-400' },
  imaging:            { bg: 'bg-purple-500/10 dark:bg-purple-500/15',    icon: 'text-purple-500',   border: 'border-purple-500/30 hover:border-purple-500/60', glow: 'rgba(168,85,247,0.2)', text: 'text-purple-600 dark:text-purple-400' },
  finance:            { bg: 'bg-amber-500/10 dark:bg-amber-500/15',      icon: 'text-amber-500',    border: 'border-amber-500/30 hover:border-amber-500/60', glow: 'rgba(245,158,11,0.2)', text: 'text-amber-600 dark:text-amber-400' },
  reports:            { bg: 'bg-indigo-500/10 dark:bg-indigo-500/15',    icon: 'text-indigo-500',   border: 'border-indigo-500/30 hover:border-indigo-500/60', glow: 'rgba(99,102,241,0.2)', text: 'text-indigo-600 dark:text-indigo-400' },
  settings:           { bg: 'bg-slate-500/10 dark:bg-slate-500/15',      icon: 'text-slate-400',    border: 'border-slate-500/30 hover:border-slate-500/60', glow: 'rgba(148,163,184,0.2)', text: 'text-slate-600 dark:text-slate-300' },
  lab:                { bg: 'bg-cyan-500/10 dark:bg-cyan-500/15',        icon: 'text-cyan-500',     border: 'border-cyan-500/30 hover:border-cyan-500/60', glow: 'rgba(6,182,212,0.2)', text: 'text-cyan-600 dark:text-cyan-400' },
  'staff-management': { bg: 'bg-rose-500/10 dark:bg-rose-500/15',        icon: 'text-rose-500',     border: 'border-rose-500/30 hover:border-rose-500/60', glow: 'rgba(244,63,94,0.2)', text: 'text-rose-600 dark:text-rose-400' },
};

// ─── Module Card ─────────────────────────────────────────────────────────────
interface ModuleCardProps {
  id: string;
  icon: React.ReactNode;
  title: string;
  to: string;
  description?: string;
}

const ModuleCard: React.FC<ModuleCardProps> = ({ id, icon, title, to, description }) => {
  const navigate = useNavigate();
  const colors = moduleColorMap[id] ?? {
    bg: 'bg-blue-500/10 dark:bg-blue-500/15',
    icon: 'text-blue-500',
    border: 'border-blue-500/30 hover:border-blue-500/60',
    glow: 'rgba(59,130,246,0.2)',
    text: 'text-blue-600 dark:text-blue-400'
  };

  return (
    <button
      type="button"
      onClick={() => navigate(to)}
      aria-label={`Navigate to ${title}`}
      className={`group relative w-full overflow-hidden rounded-2xl border p-5 text-left backdrop-blur-xl bg-card/70 transition-all duration-200 hover:bg-card/95 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${colors.border}`}
      style={{
        boxShadow: `0 3px 14px -4px ${colors.glow}`,
      }}
    >
      {/* Subtle background glow hover effect */}
      <div
        className="absolute -right-8 -bottom-8 w-28 h-28 rounded-full blur-2xl opacity-0 group-hover:opacity-40 transition-opacity duration-300 pointer-events-none"
        style={{ backgroundColor: colors.glow }}
      />

      <div className="flex items-start justify-between gap-3">
        <div className={`p-3.5 rounded-xl ${colors.bg} ${colors.icon} group-hover:scale-110 transition-transform duration-300`}>
          {moduleIconMap[id] ?? icon}
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-foreground text-base tracking-tight group-hover:text-primary transition-colors">
            {title}
          </h3>
          <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
        </div>
        {description && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
            {description}
          </p>
        )}
      </div>
    </button>
  );
};

// ─── High-Tech Quick Action Button ───────────────────────────────────────────
interface QuickActionProps {
  icon: React.ReactNode;
  label: string;
  to: string;
  glowColor: string;
  badge?: string;
}

const QuickAction: React.FC<QuickActionProps> = ({ icon, label, to, glowColor, badge }) => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => navigate(to)}
      className="group relative flex min-h-[92px] min-w-0 flex-col items-center justify-center rounded-2xl border border-border/60 bg-card/50 p-3 transition-all duration-200 hover:-translate-y-0.5 hover:bg-card/90 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      style={{
        boxShadow: `0 2px 10px -2px ${glowColor}25`,
      }}
    >
      {badge && (
        <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-rose-500 text-white shadow-sm">
          {badge}
        </span>
      )}
      <div className="rounded-xl bg-primary/10 p-2.5 transition-transform duration-200 group-hover:scale-105">
        {icon}
      </div>
      <span className="mt-2 text-center text-xs font-semibold leading-tight tracking-tight text-foreground/90 group-hover:text-primary">
        {label}
      </span>
    </button>
  );
};

// ─── Live Clock ───────────────────────────────────────────────────────────────
const LiveClock: React.FC = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 font-mono text-xs font-bold text-white shadow-inner">
      <Clock className="h-3.5 w-3.5 text-emerald-200" />
      <span>{time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
    </div>
  );
};

// ─── Main Admin Dashboard Component ──────────────────────────────────────────
const AdminDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [stats, setStats] = useState<AdminDashboardStats>({
    totalPatients: 0,
    totalAppointments: 0,
    totalStaff: 0,
    totalDepartments: 0,
  });

  const [universalStats, setUniversalStats] = useState({
    todayRevenue: 0,
    totalRevenue: 0,
    pendingLabTests: 0,
    completedLabTests: 0,
    pendingTasks: 0,
    criticalAlerts: 0,
  });

  const { user } = useAuth();
  const { clinic } = useClinic();
  const activeClinic = clinic?.slug || user?.clinicId || '';

  const fetchStats = useCallback(async () => {
    try {
      const [adminStats, uStats] = await Promise.allSettled([
        adminService.getDashboardStats(),
        universalDashboardService.getUniversalStats('admin')
      ]);

      if (adminStats.status === 'fulfilled' && adminStats.value) {
        setStats(adminStats.value);
      }
      if (uStats.status === 'fulfilled' && uStats.value) {
        setUniversalStats(prev => ({
          ...prev,
          todayRevenue: uStats.value.todayRevenue || prev.todayRevenue,
          totalRevenue: uStats.value.totalRevenue || prev.totalRevenue,
          pendingLabTests: uStats.value.pendingLabTests ?? prev.pendingLabTests,
          completedLabTests: uStats.value.completedLabTests ?? prev.completedLabTests,
          pendingTasks: uStats.value.pendingTasks ?? prev.pendingTasks,
          criticalAlerts: uStats.value.criticalAlerts ?? prev.criticalAlerts,
        }));
      }
    } catch {
      // Keep sensible fallbacks
    }
  }, []);

  useEffect(() => {
    setLoading(false);
    fetchStats();
    // Re-run when the active clinic changes so each clinic only ever shows its own data.
  }, [fetchStats, activeClinic]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchStats();
    setTimeout(() => {
      setRefreshing(false);
      toast.success('Dashboard refresh finished', {
        icon: '✓',
        style: {
          borderRadius: '12px',
          background: '#0b292c',
          color: '#a7f3d0',
          border: '1px solid #0f766e',
        }
      });
    }, 600);
  }, [fetchStats]);

  const accessibleModules = useMemo(() => {
    const role = user?.role === 'super_admin' ? 'admin' : (user?.role ?? 'admin');
    return adminDashboardModules.filter(m => m.requiredRoles.includes(role as any));
  }, [user]);

  const todayStr = useMemo(() => {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }, []);
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  }, []);
  const clinicName = clinic?.name?.trim() || 'Clinic workspace';

  if (loading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-44 w-full rounded-3xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <OptimizedDashboardWrapper
      role="admin"
      hideHeader
      hideStats
      customStats={{
        totalStaff: stats.totalStaff,
        totalRevenue: universalStats.todayRevenue,
        totalAppointments: stats.totalAppointments,
        totalPatients: stats.totalPatients,
      }}
      onRefresh={handleRefresh}
    >
      <div className="space-y-6 pb-10">

        {/* ═══════════════════════════════════════════════════════════════════════
            1. HIGH-TECH COMMAND CENTER HERO BANNER
        ═══════════════════════════════════════════════════════════════════════ */}
        <div className="relative overflow-hidden rounded-3xl border border-emerald-200/15 p-5 text-white shadow-xl transition-all duration-300 sm:p-6 xl:p-8"
          style={{
            background: 'linear-gradient(135deg, #0b1f33 0%, #123a4c 54%, #0f4c45 100%)',
            boxShadow: '0 22px 55px -28px rgba(15,76,69,0.75), inset 0 1px 0 rgba(255,255,255,0.12)'
          }}
        >
          {/* Neon background blur orbs */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal-300/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />

          {/* SVG Animated ECG Rhythm Line in background */}
          <div className="absolute inset-x-0 bottom-0 h-16 opacity-20 pointer-events-none overflow-hidden">
            <svg className="w-full h-full" viewBox="0 0 1200 60" preserveAspectRatio="none">
              <path
                d="M0,30 L200,30 L210,10 L220,50 L230,20 L240,35 L250,30 L500,30 L510,5 L520,55 L530,15 L540,40 L550,30 L800,30 L810,12 L820,52 L830,18 L840,36 L850,30 L1200,30"
                fill="none"
                stroke="#5eead4"
                strokeWidth="2"
                strokeDasharray="10 8"
              />
            </svg>
          </div>

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  Clinic Operations
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/85">
                  <Sparkles className="h-3 w-3 text-emerald-200" />
                  {clinicName}
                </span>
              </div>

              <h1 className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-2xl font-bold tracking-tight text-white sm:text-3xl xl:text-4xl">
                {greeting}, {user?.firstName || 'Admin'}
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-200/85">
                A clear overview of patient activity, appointments, laboratory work, and your clinic team.
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
              <div className="flex items-center gap-2.5">
                <LiveClock />
              </div>

              <Button
                size="sm"
                onClick={handleRefresh}
                disabled={refreshing}
                className="rounded-xl border border-white/20 bg-white/10 text-xs font-semibold text-white shadow-sm backdrop-blur-md transition-colors hover:bg-white/20"
              >
                <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Refreshing...' : 'Refresh data'}
              </Button>
            </div>
          </div>

          <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4 text-xs text-white/75">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-emerald-200" />
              <span>{todayStr}</span>
            </div>
            {clinic?.address && (
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-emerald-200" />
                <span>{clinic.address}</span>
              </div>
            )}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════════
            3. EXECUTIVE KPI OPERATIONS STRIP (KEY STATS)
        ═══════════════════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

          {/* 1. Total Patients */}
          <div className="rounded-2xl border border-blue-500/20 bg-card/70 backdrop-blur-xl p-5 hover:border-blue-500/40 transition-all shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Patients</span>
              <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500">
                <Users className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <p className="text-3xl font-black tracking-tight text-foreground">
                {stats.totalPatients.toLocaleString()}
              </p>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Active registered health records</p>
          </div>

          {/* 2. Today's Appointments */}
          <div className="rounded-2xl border border-violet-500/20 bg-card/70 backdrop-blur-xl p-5 hover:border-violet-500/40 transition-all shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Appointments</span>
              <div className="p-2.5 rounded-xl bg-violet-500/10 text-violet-500">
                <Calendar className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <p className="text-3xl font-black tracking-tight text-foreground">
                {stats.totalAppointments.toLocaleString()}
              </p>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Consultations & Follow-ups</p>
          </div>

          {/* 3. Diagnostic Lab Orders */}
          <div className="rounded-2xl border border-cyan-500/20 bg-card/70 backdrop-blur-xl p-5 hover:border-cyan-500/40 transition-all shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Lab Orders</span>
              <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-500">
                <FlaskConical className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <p className="text-3xl font-black tracking-tight text-foreground">
                {universalStats.completedLabTests + universalStats.pendingLabTests}
              </p>
              <span className="text-xs font-semibold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-md">
                {universalStats.pendingLabTests} In Analysis
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">{universalStats.completedLabTests} results verified & signed</p>
          </div>

          {/* 4. Active Staff & Doctors */}
          <div className="rounded-2xl border border-emerald-500/20 bg-card/70 backdrop-blur-xl p-5 hover:border-emerald-500/40 transition-all shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Medical Team</span>
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500">
                <UserCog className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <p className="text-3xl font-black tracking-tight text-foreground">
                {stats.totalStaff.toLocaleString()}
              </p>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Doctors, Nurses, Technicians</p>
          </div>

        </div>

        {/* ═══════════════════════════════════════════════════════════════════════
            4. QUICK COMMAND LAUNCHER (DIRECT SHORTCUTS)
        ═══════════════════════════════════════════════════════════════════════ */}
        <div className="rounded-3xl border border-border/70 bg-card/60 p-4 shadow-sm backdrop-blur-xl sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-foreground">
              <Zap className="h-4 w-4 text-violet-500" />
              Quick actions
            </h2>
            <span className="text-xs font-medium text-muted-foreground">Common tasks, one click away</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3 2xl:grid-cols-8">
            {[
              { icon: <UserPlus className="h-5 w-5 text-blue-500" />, label: 'Register Patient', to: '/app/patient-services', glow: '#3b82f6' },
              { icon: <CalendarPlus className="h-5 w-5 text-violet-500" />, label: 'Appointment', to: '/app/appointments', glow: '#8b5cf6' },
              { icon: <FlaskConical className="h-5 w-5 text-cyan-500" />, label: 'Order Lab', to: '/app/lab', glow: '#06b6d4' },
              { icon: <Package className="h-5 w-5 text-teal-500" />, label: 'Pharmacy Stock', to: '/app/pharmacy', glow: '#14b8a6' },
              { icon: <Bed className="h-5 w-5 text-indigo-500" />, label: 'Ward & Vitals', to: '/app/ward', glow: '#6366f1' },
              { icon: <DollarSign className="h-5 w-5 text-emerald-500" />, label: 'Billing Cashier', to: '/app/billing', glow: '#10b981' },
              { icon: <BarChart3 className="h-5 w-5 text-amber-500" />, label: 'BI Analytics', to: '/app/reports/workload', glow: '#f59e0b' },
              { icon: <Settings className="h-5 w-5 text-slate-400" />, label: 'Settings', to: '/app/settings', glow: '#94a3b8' },
            ].map((q) => (
              <QuickAction key={q.label} {...q} glowColor={q.glow} />
            ))}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════════
            5. DEPARTMENT STATIONS GRID (UPGRADED MANAGEMENT MODULES)
        ═══════════════════════════════════════════════════════════════════════ */}
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-foreground">
              <ClipboardList className="h-4 w-4 text-blue-500" />
              Departments <span className="text-sm font-medium text-muted-foreground">{accessibleModules.length}</span>
            </h2>
            <span className="text-xs text-muted-foreground">Choose a department to open its workspace</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {accessibleModules.map((mod) => (
              <ModuleCard
                key={mod.id}
                id={mod.id}
                icon={mod.icon}
                title={mod.title}
                description={mod.description}
                to={mod.path}
              />
            ))}
          </div>
        </div>

      </div>
    </OptimizedDashboardWrapper>
  );
};

export default AdminDashboard;
