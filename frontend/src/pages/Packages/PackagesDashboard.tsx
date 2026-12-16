import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Button } from '../../components/ui/button';
import { 
  Heart, 
  PlusCircle, 
  Users, 
  TrendingUp, 
  Award, 
  Calendar, 
  Activity, 
  Sparkles, 
  DollarSign, 
  ClipboardList,
  BarChart3,
  BellRing,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Phone
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import healthPackageService, { HealthPackage, PackageUtilization, PackageAnalytics, PackageFollowUp } from '../../services/healthPackageService';
import PackageCatalog from './PackageCatalog';
import AssignPackage from './AssignPackage';
import PatientPackageOverview from './PatientPackageOverview';
import toast from 'react-hot-toast';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';

const PackagesDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('active-packages');
  const [packagesCount, setPackagesCount] = useState<number>(0);
  const [activeSubscribersCount, setActiveSubscribersCount] = useState<number>(0);
  const [totalVisitsUsed, setTotalVisitsUsed] = useState<number>(0);
  const [utilizationRate, setUtilizationRate] = useState<number>(0);
  const [utilizationData, setUtilizationData] = useState<PackageUtilization[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState<boolean>(true);

  // Analytics dashboard state
  const [analytics, setAnalytics] = useState<PackageAnalytics | null>(null);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState<boolean>(false);

  // Follow-up reminders state
  const [followUps, setFollowUps] = useState<PackageFollowUp[]>([]);
  const [isLoadingFollowUps, setIsLoadingFollowUps] = useState<boolean>(false);
  const [followUpFilter, setFollowUpFilter] = useState<'all' | 'overdue' | 'today' | 'upcoming'>('all');

  // Fetch quick stats for top cards
  const fetchStats = async () => {
    setIsLoadingStats(true);
    try {
      const [catalog, report] = await Promise.all([
        healthPackageService.getPackages(),
        healthPackageService.getPackageUtilizationReport()
      ]);

      setPackagesCount(catalog.length);
      setUtilizationData(report);

      let totalAssigned = 0;
      let totalUsed = 0;
      let totalAllocated = 0;

      report.forEach(item => {
        totalAssigned += item.totalAssigned;
        totalUsed += item.totalVisitsConsumed;
        totalAllocated += item.totalVisitsAllocated;
      });

      setActiveSubscribersCount(totalAssigned);
      setTotalVisitsUsed(totalUsed);
      setUtilizationRate(totalAllocated > 0 ? Math.round((totalUsed / totalAllocated) * 100) : 0);
    } catch (error) {
      console.error('Error loading package stats:', error);
      toast.error('Failed to load package statistics.');
    } finally {
      setIsLoadingStats(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [activeTab]);

  // Analytics loader
  const fetchAnalytics = async () => {
    setIsLoadingAnalytics(true);
    try {
      const data = await healthPackageService.getPackageAnalytics();
      setAnalytics(data);
    } catch (error) {
      console.error('Error loading package analytics:', error);
      toast.error('Failed to load package analytics.');
    } finally {
      setIsLoadingAnalytics(false);
    }
  };

  // Follow-up reminders loader
  const fetchFollowUps = async () => {
    setIsLoadingFollowUps(true);
    try {
      const data = await healthPackageService.getPackageFollowUps();
      setFollowUps(data);
    } catch (error) {
      console.error('Error loading package follow-ups:', error);
      toast.error('Failed to load follow-up reminders.');
    } finally {
      setIsLoadingFollowUps(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'analytics' && !analytics && !isLoadingAnalytics) {
      fetchAnalytics();
    }
    if (activeTab === 'follow-ups' && !isLoadingFollowUps) {
      fetchFollowUps();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const filteredFollowUps = followUps.filter((f) => {
    if (followUpFilter === 'overdue') return f.isOverdue;
    if (followUpFilter === 'today') return f.isDueToday;
    if (followUpFilter === 'upcoming') return !f.isOverdue && !f.isDueToday;
    return true;
  });

  const overdueCount = followUps.filter((f) => f.isOverdue).length;
  const dueTodayCount = followUps.filter((f) => f.isDueToday).length;

  const maxMonthlyVisits = analytics ? Math.max(1, ...analytics.monthlyVisits.map((m) => m.visits)) : 1;
  const maxMonthlyRevenue = analytics ? Math.max(1, ...analytics.monthlyRevenue.map((m) => Math.max(m.invoiced, m.collected))) : 1;

  const canManageCatalog = user?.role === 'admin' || user?.role === 'super_admin' || user?.role === 'finance';

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-2 sm:p-4">
      {/* Premium Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-primary/10 via-background to-accent/5 p-6 rounded-2xl border border-primary/10 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -z-10" />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-primary/20 text-primary text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 animate-pulse">
              <Sparkles className="w-3.5 h-3.5" />
              New Module
            </span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-foreground via-primary to-accent-foreground bg-clip-text text-transparent">
            Health Package Bundles
          </h1>
          <p className="text-muted-foreground text-sm max-w-2xl">
            Predefined health packages (BP, Diabetic, Checkups) with subscription management, multi-stage visit tracking (Reception → Nurse → Doctor → Lab), and vital signs trend analytics.
          </p>
        </div>
        {user?.role !== 'nurse' && (
          <div className="flex items-center gap-3">
            <Button 
              onClick={() => setActiveTab('assign-package')}
              className="shadow-lg shadow-primary/20 hover:scale-105 transition-transform duration-200"
            >
              <PlusCircle className="mr-2 h-4 w-4" /> Subscribe Patient
            </Button>
          </div>
        )}
      </div>

      {/* Stats Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Subscriptions"
          value={isLoadingStats ? "..." : activeSubscribersCount}
          subtext="Across all patients"
          icon={<Users className="h-4 w-4" />}
          color="blue"
        />
        <StatCard
          title="Package Templates"
          value={isLoadingStats ? "..." : packagesCount}
          subtext="Predefined catalog configurations"
          icon={<Award className="h-4 w-4" />}
          color="purple"
        />
        <StatCard
          title="Visits Consumed"
          value={isLoadingStats ? "..." : totalVisitsUsed}
          subtext="Visits checked-in & tracked"
          icon={<Activity className="h-4 w-4" />}
          color="green"
        />
        <StatCard
          title="Visits Utilization Rate"
          value={isLoadingStats ? "..." : `${utilizationRate}%`}
          subtext="Visits consumed vs allocated"
          icon={<TrendingUp className="h-4 w-4" />}
          color="yellow"
          progress={isLoadingStats ? undefined : utilizationRate}
        />
      </div>

      {/* Tabs Menu */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="border-b border-border pb-1">
          <TabsList className="bg-muted/50 p-1 rounded-xl">
            <TabsTrigger value="active-packages" className="rounded-lg text-sm px-4 py-2 flex items-center gap-2">
              <ClipboardList className="w-4 h-4" /> Active Subscriptions
            </TabsTrigger>
            {user?.role !== 'nurse' && (
              <TabsTrigger value="assign-package" className="rounded-lg text-sm px-4 py-2 flex items-center gap-2">
                <PlusCircle className="w-4 h-4" /> Subscribe Patient
              </TabsTrigger>
            )}
            <TabsTrigger value="package-catalog" className="rounded-lg text-sm px-4 py-2 flex items-center gap-2">
              <Award className="w-4 h-4" /> Package Catalog
            </TabsTrigger>
            <TabsTrigger value="utilization-reports" className="rounded-lg text-sm px-4 py-2 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" /> Utilization Report
            </TabsTrigger>
            <TabsTrigger value="analytics" className="rounded-lg text-sm px-4 py-2 flex items-center gap-2">
              <BarChart3 className="w-4 h-4" /> Analytics
            </TabsTrigger>
            <TabsTrigger value="follow-ups" className="rounded-lg text-sm px-4 py-2 flex items-center gap-2">
              <BellRing className="w-4 h-4" /> Follow-ups
              {followUps.length > 0 && (
                <span className={`ml-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full ${overdueCount > 0 ? 'bg-rose-500 text-white' : 'bg-primary/20 text-primary'}`}>
                  {overdueCount > 0 ? overdueCount : followUps.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Active Packages */}
        <TabsContent value="active-packages" className="space-y-4 outline-none">
          <PatientPackageOverview />
        </TabsContent>

        {/* Tab 2: Subscribe Patient */}
        <TabsContent value="assign-package" className="outline-none">
          <AssignPackage onComplete={() => setActiveTab('active-packages')} />
        </TabsContent>

        {/* Tab 3: Catalog templates */}
        <TabsContent value="package-catalog" className="outline-none">
          <PackageCatalog canManage={canManageCatalog} />
        </TabsContent>

        {/* Tab 4: Reports */}
        <TabsContent value="utilization-reports" className="outline-none">
          <Card className="border-primary/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Package Utilization Report
              </CardTitle>
              <CardDescription>
                Overview of total subscriber counts, visit allocation, and consumption performance metrics.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingStats ? (
                <div className="space-y-3">
                  <div className="h-10 bg-muted animate-pulse rounded" />
                  <div className="h-24 bg-muted animate-pulse rounded" />
                </div>
              ) : utilizationData.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground text-sm">
                  No subscriptions recorded yet to compile reports.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground text-left">
                        <th className="py-3 px-4">Package Name</th>
                        <th className="py-3 px-4 text-center">Subscribers</th>
                        <th className="py-3 px-4 text-center">Active Subs</th>
                        <th className="py-3 px-4 text-center">Visits Allocated</th>
                        <th className="py-3 px-4 text-center">Visits Consumed</th>
                        <th className="py-3 px-4 text-center">Utilization Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {utilizationData.map((item) => (
                        <tr key={item._id} className="border-b border-border hover:bg-muted/35 transition-colors">
                          <td className="py-3 px-4 font-semibold text-foreground">{item.name}</td>
                          <td className="py-3 px-4 text-center">{item.totalAssigned}</td>
                          <td className="py-3 px-4 text-center">
                            <span className="bg-emerald-500/10 text-emerald-500 text-xs px-2.5 py-0.5 rounded-full font-medium">
                              {item.activeCount} active
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center text-muted-foreground">{item.totalVisitsAllocated}</td>
                          <td className="py-3 px-4 text-center font-medium text-foreground">{item.totalVisitsConsumed}</td>
                          <td className="py-3 px-4 text-center font-bold">
                            <div className="flex items-center justify-center gap-2">
                              <span className={item.utilizationRate > 75 ? 'text-emerald-500' : item.utilizationRate > 40 ? 'text-amber-500' : 'text-primary'}>
                                {Math.round(item.utilizationRate)}%
                              </span>
                              <div className="w-16 bg-muted h-2 rounded-full overflow-hidden hidden sm:block">
                                <div 
                                  className={`h-full ${item.utilizationRate > 75 ? 'bg-emerald-500' : item.utilizationRate > 40 ? 'bg-amber-500' : 'bg-primary'}`} 
                                  style={{ width: `${item.utilizationRate}%` }} 
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 5: Analytics Dashboard */}
        <TabsContent value="analytics" className="outline-none space-y-5">
          {isLoadingAnalytics ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="h-28 animate-pulse bg-muted border-0" />
              ))}
            </div>
          ) : !analytics ? (
            <Card className="border-dashed border-2 border-muted py-12 text-center text-sm text-muted-foreground">
              No analytics data available yet.
            </Card>
          ) : (
            <>
              {/* KPI Cards */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Total Collected"
                  value={`${analytics.revenue.totalCollected.toLocaleString()} ETB`}
                  subtext={`${analytics.revenue.totalSubscriptions} subscription(s)`}
                  icon={<DollarSign className="h-4 w-4" />}
                  color="green"
                />
                <StatCard
                  title="Outstanding Balance"
                  value={`${analytics.revenue.totalOutstanding.toLocaleString()} ETB`}
                  subtext="Uncollected across subscribers"
                  icon={<AlertTriangle className="h-4 w-4" />}
                  color="red"
                />
                <StatCard
                  title="Visits Utilization"
                  value={`${analytics.visits.utilizationRate}%`}
                  subtext={`${analytics.visits.consumed} / ${analytics.visits.allocated} visits`}
                  icon={<Activity className="h-4 w-4" />}
                  color="blue"
                  progress={analytics.visits.utilizationRate}
                />
                <StatCard
                  title="Expiring in 30 days"
                  value={analytics.expiringSoon}
                  subtext="Active packages nearing expiry"
                  icon={<Calendar className="h-4 w-4" />}
                  color="yellow"
                />
              </div>

              {/* Status Mix */}
              <Card className="border-primary/10">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-primary" /> Subscription Status Mix
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {([
                      { key: 'active', label: 'Active' },
                      { key: 'frozen', label: 'Frozen' },
                      { key: 'completed', label: 'Completed' },
                      { key: 'expired', label: 'Expired' },
                      { key: 'cancelled', label: 'Cancelled' },
                    ] as const).map((s) => (
                      <div key={s.key} className="rounded-xl border border-border/50 bg-muted/30 p-3">
                        <p className="text-[10px] uppercase font-bold text-muted-foreground">{s.label}</p>
                        <p className="text-2xl font-extrabold text-foreground">
                          {(analytics.statusCounts as any)[s.key] ?? 0}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Monthly Trends */}
              <div className="grid gap-4 lg:grid-cols-2">
                <Card className="border-primary/10">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Activity className="w-4 h-4 text-emerald-500" /> Monthly Visits Consumed
                    </CardTitle>
                    <CardDescription>Visit volume recorded over the last 6 months.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {analytics.monthlyVisits.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-8 text-center">No visits recorded yet.</p>
                    ) : (
                      <div className="flex items-end justify-around gap-2 h-44 pt-2">
                        {analytics.monthlyVisits.map((m) => (
                          <div key={m.label} className="flex-1 flex flex-col items-center justify-end gap-1">
                            <span className="text-[10px] font-bold text-foreground">{m.visits}</span>
                            <div
                              className="w-full max-w-[42px] rounded-t-md bg-gradient-to-t from-emerald-500/50 to-emerald-500"
                              style={{ height: `${Math.max(6, (m.visits / maxMonthlyVisits) * 110)}px` }}
                              title={`${m.visits} visits`}
                            />
                            <span className="text-[10px] text-muted-foreground font-semibold">{m.label}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card className="border-primary/10">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-primary" /> Monthly Package Revenue
                    </CardTitle>
                    <CardDescription>Invoiced vs collected (ETB) over the last 6 months.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {analytics.monthlyRevenue.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-8 text-center">No package revenue recorded yet.</p>
                    ) : (
                      <div className="flex items-end justify-around gap-3 h-44 pt-2">
                        {analytics.monthlyRevenue.map((m) => (
                          <div key={m.label} className="flex-1 flex flex-col items-center justify-end gap-1">
                            <div className="flex items-end gap-1 h-28">
                              <div
                                className="w-4 rounded-t-sm bg-primary/40"
                                style={{ height: `${Math.max(4, (m.invoiced / maxMonthlyRevenue) * 100)}px` }}
                                title={`Invoiced: ${m.invoiced.toLocaleString()} ETB`}
                              />
                              <div
                                className="w-4 rounded-t-sm bg-primary"
                                style={{ height: `${Math.max(4, (m.collected / maxMonthlyRevenue) * 100)}px` }}
                                title={`Collected: ${m.collected.toLocaleString()} ETB`}
                              />
                            </div>
                            <span className="text-[10px] text-muted-foreground font-semibold">{m.label}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center justify-center gap-4 pt-3 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-primary/40 inline-block" /> Invoiced</span>
                      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-primary inline-block" /> Collected</span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Top Packages */}
              <Card className="border-primary/10">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Award className="w-4 h-4 text-purple-500" /> Top Performing Packages
                  </CardTitle>
                  <CardDescription>Ranked by subscriber count.</CardDescription>
                </CardHeader>
                <CardContent>
                  {analytics.topPackages.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-6 text-center">No packages subscribed yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-border text-muted-foreground text-left">
                            <th className="py-2.5 px-4">Package</th>
                            <th className="py-2.5 px-4 text-center">Subscribers</th>
                            <th className="py-2.5 px-4 text-center">Visits Consumed</th>
                            <th className="py-2.5 px-4 text-right">Collected (ETB)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analytics.topPackages.map((p) => (
                            <tr key={p._id} className="border-b border-border hover:bg-muted/35 transition-colors">
                              <td className="py-2.5 px-4 font-semibold text-foreground">{p.name}</td>
                              <td className="py-2.5 px-4 text-center">{p.subscribers}</td>
                              <td className="py-2.5 px-4 text-center">{p.visitsConsumed}</td>
                              <td className="py-2.5 px-4 text-right font-bold">{p.collected.toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* Tab 6: Follow-up Reminders */}
        <TabsContent value="follow-ups" className="outline-none space-y-4">
          <Card className="border-primary/10">
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <BellRing className="w-5 h-5 text-primary" />
                  Follow-up Reminders
                </CardTitle>
                <CardDescription>
                  Subscribers with an upcoming or overdue next-visit date (within 30 days).
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={fetchFollowUps} disabled={isLoadingFollowUps} className="h-9 shrink-0">
                {isLoadingFollowUps ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-1.5" />}
                Refresh
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Filter chips */}
              <div className="flex flex-wrap items-center gap-2">
                {([
                  { key: 'all', label: `All (${followUps.length})` },
                  { key: 'overdue', label: `Overdue (${overdueCount})` },
                  { key: 'today', label: `Due Today (${dueTodayCount})` },
                  { key: 'upcoming', label: `Upcoming (${followUps.length - overdueCount - dueTodayCount})` },
                ] as const).map((f) => (
                  <Button
                    key={f.key}
                    variant={followUpFilter === f.key ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setFollowUpFilter(f.key)}
                    className="h-8 rounded-lg text-xs"
                  >
                    {f.label}
                  </Button>
                ))}
              </div>

              {isLoadingFollowUps ? (
                <div className="space-y-3">
                  <div className="h-10 bg-muted animate-pulse rounded" />
                  <div className="h-24 bg-muted animate-pulse rounded" />
                </div>
              ) : filteredFollowUps.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground text-sm">
                  {followUps.length === 0
                    ? 'No upcoming follow-ups. Subscribers with a scheduled next-visit date will appear here.'
                    : 'No reminders match the selected filter.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground text-left">
                        <th className="py-3 px-4">Patient</th>
                        <th className="py-3 px-4">Package</th>
                        <th className="py-3 px-4 text-center">Next Visit</th>
                        <th className="py-3 px-4 text-center">Status</th>
                        <th className="py-3 px-4">Contact</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredFollowUps.map((f) => (
                        <tr key={f.patient_package_id} className="border-b border-border hover:bg-muted/35 transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-foreground">{f.patientName}</p>
                            <p className="text-[11px] text-muted-foreground">MRN: {f.mrn || 'N/A'}</p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-foreground">{f.packageName}</p>
                            <p className="text-[11px] text-muted-foreground">{f.visits_remaining ?? 0} visit(s) remaining</p>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <p className="font-medium text-foreground">
                              {new Date(f.next_visit_due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                            </p>
                            {f.next_visit_notes && (
                              <p className="text-[11px] text-muted-foreground max-w-[180px] truncate">{f.next_visit_notes}</p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {f.isOverdue ? (
                              <span className="inline-flex items-center gap-1 bg-rose-500/10 text-rose-500 text-[11px] px-2.5 py-1 rounded-full font-semibold">
                                <AlertTriangle className="w-3 h-3" /> Overdue {Math.abs(f.daysUntil)}d
                              </span>
                            ) : f.isDueToday ? (
                              <span className="inline-flex items-center gap-1 bg-amber-500/10 text-amber-600 text-[11px] px-2.5 py-1 rounded-full font-semibold">
                                <BellRing className="w-3 h-3" /> Due Today
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-600 text-[11px] px-2.5 py-1 rounded-full font-semibold">
                                <CheckCircle2 className="w-3 h-3" /> In {f.daysUntil}d
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {f.contactNumber ? (
                              <a href={`tel:${f.contactNumber}`} className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                                <Phone className="w-3 h-3" /> {f.contactNumber}
                              </a>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PackagesDashboard;
