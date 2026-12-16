import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import Dialog from '../../components/ui/dialog-wrapper';
import { 
  Search, 
  Filter, 
  Calendar, 
  CreditCard, 
  Activity, 
  TrendingUp, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  PlusCircle, 
  Eye, 
  DollarSign, 
  BookmarkCheck, 
  History,
  RefreshCw,
  Snowflake,
  Sun,
  Ban,
  ArrowLeftRight,
  Users,
  UserPlus,
  Trash2,
  Loader2,
  X
} from 'lucide-react';
import healthPackageService, { PatientPackage, PackageVisit, VitalsTrendPoint } from '../../services/healthPackageService';
import patientService, { Patient } from '../../services/patientService';
import RecordVisitForm from './RecordVisitForm';
import VisitHistoryTimeline from './VisitHistoryTimeline';
import VitalsTrendCharts from './VitalsTrendCharts';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

// Reusable patient search picker used by Transfer & Add-Member flows
interface PatientPickerProps {
  selected: Patient | null;
  onSelect: (p: Patient | null) => void;
  excludePatientId?: string;
}

const PatientPicker: React.FC<PatientPickerProps> = ({ selected, onSelect, excludePatientId }) => {
  const [query, setQuery] = useState<string>('');
  const [results, setResults] = useState<Patient[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const found = await patientService.searchPatients(query.trim());
        setResults(
          (found || [])
            .map((p: any) => ({ ...p, id: p.id || p._id }))
            .filter((p: any) => (p._id || p.id) && (p._id || p.id) !== excludePatientId)
            .slice(0, 8)
        );
      } catch (e) {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query, excludePatientId]);

  if (selected) {
    return (
      <div className="flex items-center justify-between gap-2 bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">
        <div className="text-xs">
          <p className="font-bold text-foreground">{selected.firstName} {selected.lastName}</p>
          <p className="text-muted-foreground">MRN: {selected.patientId} • {selected.contactNumber || 'No contact'}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => { onSelect(null); setQuery(''); }} className="h-7 px-2">
          <X className="w-3.5 h-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search patient by name, MRN or phone..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9 h-9 text-xs"
        />
        {isSearching && <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />}
      </div>
      {results.length > 0 && (
        <div className="max-h-44 overflow-y-auto rounded-lg border border-border/60 divide-y divide-border/40">
          {results.map((p: any) => (
            <button
              key={p._id || p.id}
              type="button"
              onClick={() => { onSelect(p); setResults([]); }}
              className="w-full text-left px-3 py-2 hover:bg-muted/60 transition-colors"
            >
              <p className="text-xs font-semibold text-foreground">{p.firstName} {p.lastName}</p>
              <p className="text-[11px] text-muted-foreground">MRN: {p.patientId} • {p.contactNumber || 'No contact'}</p>
            </button>
          ))}
        </div>
      )}
      {query.trim().length >= 2 && !isSearching && results.length === 0 && (
        <p className="text-[11px] text-muted-foreground px-1">No matching patients found.</p>
      )}
    </div>
  );
};

const PatientPackageOverview: React.FC = () => {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState<PatientPackage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  
  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');

  // Selected Subscription for detail drawer/modal
  const [selectedSub, setSelectedSub] = useState<PatientPackage | null>(null);
  const [subVisits, setSubVisits] = useState<PackageVisit[]>([]);
  const [subVitalsTrend, setSubVitalsTrend] = useState<VitalsTrendPoint[]>([]);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);
  const [activeDetailTab, setActiveDetailTab] = useState<'timeline' | 'trends'>('timeline');

  // Record Visit Modal state
  const [activeCheckinSub, setActiveCheckinSub] = useState<PatientPackage | null>(null);

  // Lifecycle action state
  const [renewSub, setRenewSub] = useState<PatientPackage | null>(null);
  const [cancelSub, setCancelSub] = useState<PatientPackage | null>(null);
  const [transferSub, setTransferSub] = useState<PatientPackage | null>(null);
  const [memberSub, setMemberSub] = useState<PatientPackage | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [renewForm, setRenewForm] = useState({ extra_visits: '', extra_validity_days: '', renewal_fee: '', amount_paid: '', note: '' });
  const [cancelForm, setCancelForm] = useState({ reason: '', refund_amount: '' });
  const [transferForm, setTransferForm] = useState<{ patient: Patient | null; note: string }>({ patient: null, note: '' });
  const [memberForm, setMemberForm] = useState<{ patient: Patient | null; relationship: string }>({ patient: null, relationship: '' });

  const canManage = user?.role !== 'nurse';

  // Fetch all subscriptions globally
  const fetchSubscriptions = async () => {
    setIsLoading(true);
    try {
      const data = await healthPackageService.getAllPatientPackages();
      setSubscriptions(data);
    } catch (error) {
      console.error('Failed to load subscriptions:', error);
      toast.error('Failed to load patient subscriptions.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  const subKey = (sub: PatientPackage | null): string => (sub?._id || sub?.id || '') as string;

  // Keep the selected subscription in sync after a management action returns fresh data
  const applyUpdatedSub = (updated: PatientPackage) => {
    setSubscriptions((prev) =>
      prev.map((s) => (subKey(s) === subKey(updated) ? { ...s, ...updated } : s))
    );
    setSelectedSub((prev) => (subKey(prev) === subKey(updated) ? { ...(prev as PatientPackage), ...updated } : prev));
  };

  // Fetch visits and vitals trend for selected subscription
  const handleViewDetails = async (sub: PatientPackage) => {
    setSelectedSub(sub);
    setIsLoadingDetails(true);
    setActiveDetailTab('timeline');
    try {
      const patientId = sub.patient_id && typeof sub.patient_id === 'object' ? (sub.patient_id as any)._id || (sub.patient_id as any).id : sub.patient_id;
      const subId = sub._id || sub.id || '';
      
      const [detailsData, trendData] = await Promise.all([
        healthPackageService.getPatientPackageDetails(patientId, subId),
        healthPackageService.getPatientVitalsTrendReport(patientId, subId)
      ]);

      setSubVisits(detailsData.visits);
      setSubVitalsTrend(trendData);
    } catch (error) {
      console.error('Failed to load subscription details:', error);
      toast.error('Failed to load subscription history details.');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  // Status badge styling helper
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border-0">Active</Badge>;
      case 'completed':
        return <Badge className="bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 border-0">Completed</Badge>;
      case 'expired':
        return <Badge className="bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 border-0">Expired</Badge>;
      case 'cancelled':
        return <Badge className="bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border-0">Cancelled</Badge>;
      case 'frozen':
        return <Badge className="bg-cyan-500/10 text-cyan-500 hover:bg-cyan-500/20 border-0">Frozen</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Payment badge styling helper
  const getPaymentBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return <Badge className="bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25 border border-emerald-500/10">Paid</Badge>;
      case 'partial':
        return <Badge className="bg-amber-500/15 text-amber-600 hover:bg-amber-500/25 border border-amber-500/10">Partial</Badge>;
      case 'pending':
        return <Badge className="bg-red-500/15 text-red-600 hover:bg-red-500/25 border border-red-500/10">Pending</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };

  // -------- Lifecycle action handlers --------
  const openRenew = (sub: PatientPackage) => {
    setRenewForm({ extra_visits: '', extra_validity_days: '', renewal_fee: '', amount_paid: '', note: '' });
    setRenewSub(sub);
  };

  const submitRenew = async () => {
    if (!renewSub) return;
    const extraVisits = parseInt(renewForm.extra_visits) || 0;
    const extraDays = parseInt(renewForm.extra_validity_days) || 0;
    if (extraVisits === 0 && extraDays === 0) {
      toast.error('Provide at least extra visits or extra validity days.');
      return;
    }
    setIsSubmitting(true);
    try {
      const updated = await healthPackageService.renewPackage(subKey(renewSub), {
        extra_visits: extraVisits,
        extra_validity_days: extraDays,
        renewal_fee: parseFloat(renewForm.renewal_fee) || 0,
        amount_paid: parseFloat(renewForm.amount_paid) || 0,
        note: renewForm.note
      });
      applyUpdatedSub(updated);
      toast.success('Package renewed successfully.');
      setRenewSub(null);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to renew package.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitFreeze = async (sub: PatientPackage) => {
    setIsSubmitting(true);
    try {
      const updated = await healthPackageService.freezePackage(subKey(sub));
      applyUpdatedSub(updated);
      toast.success('Package frozen. Validity will resume on unfreeze.');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to freeze package.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitUnfreeze = async (sub: PatientPackage) => {
    setIsSubmitting(true);
    try {
      const updated = await healthPackageService.unfreezePackage(subKey(sub));
      applyUpdatedSub(updated);
      toast.success('Package unfrozen. Expiry extended by the frozen duration.');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to unfreeze package.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openCancel = (sub: PatientPackage) => {
    setCancelForm({ reason: '', refund_amount: '' });
    setCancelSub(sub);
  };

  const submitCancel = async () => {
    if (!cancelSub) return;
    setIsSubmitting(true);
    try {
      const updated = await healthPackageService.cancelPackage(subKey(cancelSub), {
        reason: cancelForm.reason,
        refund_amount: parseFloat(cancelForm.refund_amount) || 0
      });
      applyUpdatedSub(updated);
      toast.success('Package cancelled.');
      setCancelSub(null);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to cancel package.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openTransfer = (sub: PatientPackage) => {
    setTransferForm({ patient: null, note: '' });
    setTransferSub(sub);
  };

  const submitTransfer = async () => {
    if (!transferSub) return;
    if (!transferForm.patient) {
      toast.error('Select a target patient to transfer remaining visits.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await healthPackageService.transferPackage(subKey(transferSub), {
        new_patient_id: (transferForm.patient as any)._id || transferForm.patient.id,
        note: transferForm.note
      });
      toast.success(res?.message || 'Package transferred successfully.');
      setTransferSub(null);
      setSelectedSub(null);
      fetchSubscriptions();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to transfer package.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openAddMember = (sub: PatientPackage) => {
    setMemberForm({ patient: null, relationship: '' });
    setMemberSub(sub);
  };

  const submitAddMember = async () => {
    if (!memberSub) return;
    if (!memberForm.patient) {
      toast.error('Select a patient to add as a family member.');
      return;
    }
    setIsSubmitting(true);
    try {
      const updated = await healthPackageService.addMember(subKey(memberSub), {
        patient_id: (memberForm.patient as any)._id || memberForm.patient.id,
        relationship: memberForm.relationship
      });
      applyUpdatedSub(updated);
      toast.success('Member added to family package.');
      setMemberSub(null);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to add member.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const removeMember = async (sub: PatientPackage, memberId: string) => {
    try {
      const updated = await healthPackageService.removeMember(subKey(sub), memberId);
      applyUpdatedSub(updated);
      toast.success('Member removed.');
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to remove member.');
    }
  };

  // Filtering Logic
  const filteredSubs = subscriptions.filter(sub => {
    const patient = sub.patient_id as any;
    const pkg = sub.package_id as any;
    
    const pName = patient ? `${patient.firstName} ${patient.lastName}`.toLowerCase() : '';
    const pId = patient?.patientId?.toLowerCase() || '';
    const pkgName = pkg?.name?.toLowerCase() || '';
    const query = searchTerm.toLowerCase();
    
    const matchesSearch = pName.includes(query) || pId.includes(query) || pkgName.includes(query);
    const matchesStatus = statusFilter === 'all' || sub.status === statusFilter;
    const matchesPayment = paymentFilter === 'all' || sub.payment_status === paymentFilter;

    return matchesSearch && matchesStatus && matchesPayment;
  });

  return (
    <div className="space-y-6">
      
      {/* Search and Filters Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-card p-4 rounded-xl border border-primary/5">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search subscriber name, ID or package..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-10 rounded-lg text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          {/* Status Filter */}
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-background border border-border/80 text-xs rounded-lg px-2.5 py-1.5 h-9 font-medium focus:ring-1 focus:ring-primary outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="frozen">Frozen</option>
            <option value="completed">Completed</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* Payment Filter */}
          <select 
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="bg-background border border-border/80 text-xs rounded-lg px-2.5 py-1.5 h-9 font-medium focus:ring-1 focus:ring-primary outline-none cursor-pointer"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="pending">Pending</option>
          </select>

          <Button variant="outline" size="sm" onClick={fetchSubscriptions} className="h-9">
            Refresh
          </Button>
        </div>
      </div>

      {/* Grid List of Subscriptions */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse h-24 bg-muted border-0 rounded-xl" />
          ))}
        </div>
      ) : filteredSubs.length === 0 ? (
        <Card className="border-dashed border-2 border-muted py-12 flex flex-col items-center justify-center text-center">
          <BookmarkCheck className="w-10 h-10 text-muted-foreground/35 mb-2" />
          <h4 className="text-sm font-semibold">No package subscriptions found</h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            Try adjusting your search criteria or register a new subscriber package.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredSubs.map((sub) => {
            const patient = sub.patient_id as any;
            const pkg = sub.package_id as any;
            const progressPercent = Math.round((sub.visits_used / sub.total_visits) * 100);

            return (
              <Card 
                key={sub._id}
                className="overflow-hidden border border-primary/5 hover:border-primary/10 bg-card/60 backdrop-blur-md shadow-xs hover:shadow-md transition-all duration-200"
              >
                <div className="p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                  
                  {/* Col 1: Patient details & Package name */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-foreground text-base">
                        {patient ? `${patient.firstName} ${patient.lastName}` : 'Deleted Patient'}
                      </span>
                      <span className="text-[10px] font-semibold bg-muted px-2 py-0.5 rounded text-muted-foreground">
                        ID: {patient?.patientId || 'N/A'}
                      </span>
                      {sub.family_shared && (
                        <span className="text-[10px] font-semibold bg-indigo-500/10 text-indigo-500 px-2 py-0.5 rounded flex items-center gap-1">
                          <Users className="w-3 h-3" /> Family
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-semibold flex-wrap">
                      <span className="text-primary">{pkg?.name || 'Unknown PackageTemplate'}</span>
                      <span>•</span>
                      <span>Purchased {formatDate(sub.purchased_date)}</span>
                      {sub.renewal_count ? (
                        <>
                          <span>•</span>
                          <span className="text-emerald-600">Renewed {sub.renewal_count}x</span>
                        </>
                      ) : null}
                    </div>
                  </div>

                  {/* Col 2: Visits Consumption & Progress */}
                  <div className="w-full lg:w-48 space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold text-muted-foreground">
                      <span>Visits Used</span>
                      <span className="text-foreground">{sub.visits_used} / {sub.total_visits} ({sub.visits_remaining} left)</span>
                    </div>
                    <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full bg-gradient-to-r ${sub.frozen ? 'from-cyan-400 to-cyan-500' : sub.status === 'expired' ? 'from-amber-400 to-amber-500' : 'from-indigo-500 to-purple-500'}`} 
                        style={{ width: `${progressPercent}%` }} 
                      />
                    </div>
                  </div>

                  {/* Col 3: Expiry Date & Timing */}
                  <div className="text-left lg:text-center space-y-1 text-xs">
                    <span className="text-muted-foreground font-semibold flex items-center gap-1 lg:justify-center">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      Expires
                    </span>
                    <p className={`font-bold ${new Date(sub.expiry_date) < new Date() && sub.status === 'active' ? 'text-amber-500' : 'text-foreground'}`}>
                      {formatDate(sub.expiry_date)}
                    </p>
                    {sub.frozen && (
                      <p className="text-[10px] font-semibold text-cyan-500 flex items-center gap-1 lg:justify-center">
                        <Snowflake className="w-3 h-3" /> Paused since {sub.frozen_at ? formatDate(sub.frozen_at) : 'now'}
                      </p>
                    )}
                  </div>

                  {/* Col 4: Payment summary */}
                  <div className="flex items-center gap-3 bg-muted/20 border border-border/30 p-2.5 rounded-xl min-w-[160px]">
                    <CreditCard className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div className="text-xs space-y-0.5">
                      <div className="flex items-center gap-1">
                        <span className="text-muted-foreground font-semibold">Paid:</span>
                        <span className="font-extrabold text-foreground">{sub.amount_paid.toLocaleString()}</span>
                      </div>
                      {sub.balance_due > 0 ? (
                        <div className="flex items-center gap-1 text-primary">
                          <span className="font-semibold text-muted-foreground">Due:</span>
                          <span className="font-extrabold">{sub.balance_due.toLocaleString()} ETB</span>
                        </div>
                      ) : (
                        <span className="text-emerald-600 font-extrabold">Settled</span>
                      )}
                    </div>
                    <div className="ml-auto">
                      {getPaymentBadge(sub.payment_status)}
                    </div>
                  </div>

                  {/* Col 5: Badges and Action buttons */}
                  <div className="flex items-center gap-2.5 w-full lg:w-auto pt-3 lg:pt-0 border-t lg:border-t-0 border-border/40">
                    <div>
                      {getStatusBadge(sub.status)}
                    </div>
                    
                    <div className="flex gap-2 ml-auto">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleViewDetails(sub)}
                        className="h-9 hover:border-indigo-500/30 hover:bg-indigo-500/5"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1 text-indigo-500" /> Manage
                      </Button>
                      
                      {canManage && sub.status === 'active' && sub.visits_remaining > 0 && (
                        <Button 
                          size="sm"
                          onClick={() => setActiveCheckinSub(sub)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white h-9"
                        >
                          <PlusCircle className="w-3.5 h-3.5 mr-1" /> Log Visit
                        </Button>
                      )}
                    </div>
                  </div>

                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Subscription details Drawer / Dialog */}
      <Dialog
        isOpen={selectedSub !== null}
        onClose={() => setSelectedSub(null)}
        title="Subscription Management & History"
        description={selectedSub ? `Patient: ${(selectedSub.patient_id as any)?.firstName} ${(selectedSub.patient_id as any)?.lastName} | Package: ${(selectedSub.package_id as any)?.name}` : ''}
        size="3xl"
      >
        {selectedSub && (
          <div className="space-y-5 text-left py-2 max-h-[80vh] overflow-y-auto">
            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-muted/40 p-4 rounded-xl border border-border/50">
              <div className="space-y-0.5">
                <span className="text-[10px] text-muted-foreground uppercase font-bold">Package Status</span>
                <div>{getStatusBadge(selectedSub.status)}</div>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] text-muted-foreground uppercase font-bold">Visits Utilized</span>
                <p className="text-sm font-extrabold text-foreground">{selectedSub.visits_used} / {selectedSub.total_visits} Consumed</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] text-muted-foreground uppercase font-bold">Billing Status</span>
                <div>{getPaymentBadge(selectedSub.payment_status)}</div>
              </div>
              <div className="space-y-0.5">
                <span className="text-[10px] text-muted-foreground uppercase font-bold">Remaining Balance</span>
                <p className={`text-sm font-extrabold ${selectedSub.balance_due > 0 ? 'text-primary' : 'text-emerald-600'}`}>
                  {selectedSub.balance_due.toLocaleString()} ETB
                </p>
              </div>
            </div>

            {/* Lifecycle Management Actions */}
            {canManage && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Package Management</h4>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline" size="sm"
                    onClick={() => openRenew(selectedSub)}
                    disabled={selectedSub.status === 'cancelled'}
                    className="h-9"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5 text-emerald-500" /> Renew / Extend
                  </Button>

                  {selectedSub.frozen || selectedSub.status === 'frozen' ? (
                    <Button
                      variant="outline" size="sm"
                      onClick={() => submitUnfreeze(selectedSub)}
                      disabled={isSubmitting}
                      className="h-9"
                    >
                      {isSubmitting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Sun className="w-3.5 h-3.5 mr-1.5 text-amber-500" />}
                      Unfreeze
                    </Button>
                  ) : (
                    <Button
                      variant="outline" size="sm"
                      onClick={() => submitFreeze(selectedSub)}
                      disabled={isSubmitting || selectedSub.status !== 'active'}
                      className="h-9"
                    >
                      {isSubmitting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Snowflake className="w-3.5 h-3.5 mr-1.5 text-cyan-500" />}
                      Freeze
                    </Button>
                  )}

                  <Button
                    variant="outline" size="sm"
                    onClick={() => openTransfer(selectedSub)}
                    disabled={selectedSub.status !== 'active' || selectedSub.visits_remaining <= 0}
                    className="h-9"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 mr-1.5 text-indigo-500" /> Transfer
                  </Button>

                  <Button
                    variant="outline" size="sm"
                    onClick={() => openCancel(selectedSub)}
                    disabled={selectedSub.status === 'cancelled'}
                    className="h-9 text-rose-600 hover:text-rose-700 hover:bg-rose-500/5"
                  >
                    <Ban className="w-3.5 h-3.5 mr-1.5" /> Cancel
                  </Button>
                </div>

                {selectedSub.status === 'cancelled' && (
                  <p className="text-[11px] text-rose-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Cancelled {selectedSub.cancelled_at ? formatDate(selectedSub.cancelled_at) : ''}
                    {selectedSub.cancellation_reason ? ` — ${selectedSub.cancellation_reason}` : ''}
                    {selectedSub.refund_amount ? ` (Refund: ${selectedSub.refund_amount.toLocaleString()} ETB)` : ''}
                  </p>
                )}
                {selectedSub.renewal_count ? (
                  <p className="text-[11px] text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Renewed {selectedSub.renewal_count} time(s)
                    {selectedSub.last_renewed_at ? ` — last on ${formatDate(selectedSub.last_renewed_at)}` : ''}
                    {selectedSub.frozen_days ? ` • Frozen ${selectedSub.frozen_days} day(s) compensated` : ''}
                  </p>
                ) : null}
              </div>
            )}

            {/* Family Members */}
            {selectedSub.family_shared && (
              <div className="space-y-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" /> Family / Shared Members
                  </h4>
                  {canManage && (
                    <Button size="sm" variant="outline" onClick={() => openAddMember(selectedSub)} className="h-8">
                      <UserPlus className="w-3.5 h-3.5 mr-1.5 text-indigo-500" /> Add Member
                    </Button>
                  )}
                </div>
                {(selectedSub.members && selectedSub.members.length > 0) ? (
                  <div className="space-y-2">
                    {selectedSub.members.map((m) => (
                      <div key={m._id} className="flex items-center justify-between gap-3 bg-background/70 border border-border/40 rounded-lg px-3 py-2">
                        <div className="text-xs">
                          <p className="font-semibold text-foreground">{m.name}</p>
                          <p className="text-muted-foreground">{m.relationship || 'Member'} • MRN: {m.mrn || 'N/A'} • {m.visits_used} visit(s) used</p>
                        </div>
                        {canManage && m._id && (
                          <Button
                            variant="ghost" size="sm"
                            onClick={() => removeMember(selectedSub, m._id as string)}
                            className="h-7 px-2 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No family members added yet.</p>
                )}
              </div>
            )}

            {/* Custom Tab Selection for Details */}
            <div className="flex gap-2 border-b border-border/60 pb-1.5">
              <Button 
                variant={activeDetailTab === 'timeline' ? 'default' : 'ghost'} 
                size="sm"
                onClick={() => setActiveDetailTab('timeline')}
                className="rounded-lg text-xs"
              >
                <History className="w-3.5 h-3.5 mr-1" /> Visit Timeline Logs
              </Button>
              <Button 
                variant={activeDetailTab === 'trends' ? 'default' : 'ghost'} 
                size="sm"
                onClick={() => setActiveDetailTab('trends')}
                className="rounded-lg text-xs"
              >
                <TrendingUp className="w-3.5 h-3.5 mr-1" /> Vitals Sign Trends
              </Button>
            </div>

            {/* Tab Contents */}
            {isLoadingDetails ? (
              <div className="space-y-3 py-6">
                <div className="h-10 bg-muted animate-pulse rounded" />
                <div className="h-20 bg-muted animate-pulse rounded" />
              </div>
            ) : activeDetailTab === 'timeline' ? (
              <VisitHistoryTimeline visits={subVisits} />
            ) : (
              <VitalsTrendCharts data={subVitalsTrend} isLoading={isLoadingDetails} />
            )}

            <div className="flex justify-end gap-3 pt-4 border-t border-border/40">
              {canManage && selectedSub.status === 'active' && selectedSub.visits_remaining > 0 && (
                <Button 
                  onClick={() => {
                    setActiveCheckinSub(selectedSub);
                    setSelectedSub(null); // Close details modal
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-9"
                >
                  <PlusCircle className="w-4 h-4 mr-1.5" /> Log Check-in Visit
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => setSelectedSub(null)} className="h-9">
                Close details
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Record Visit Modal */}
      <Dialog 
        isOpen={activeCheckinSub !== null}
        onClose={() => setActiveCheckinSub(null)}
        title="Check-in Patient Visit"
        description="Consume a health package visit slot and dispatch the patient to Nurse vitals, Doctor consultation, or Lab queue."
      >
        {activeCheckinSub && (
          <RecordVisitForm 
            patientPackage={activeCheckinSub} 
            onCancel={() => setActiveCheckinSub(null)} 
            onComplete={() => {
              setActiveCheckinSub(null);
              fetchSubscriptions(); // Refresh subscriber list
            }}
          />
        )}
      </Dialog>

      {/* Renew / Extend Modal */}
      <Dialog
        isOpen={renewSub !== null}
        onClose={() => setRenewSub(null)}
        title="Renew / Extend Package"
        description={renewSub ? `Extend visits or validity for ${(renewSub.package_id as any)?.name}` : ''}
        size="md"
      >
        {renewSub && (
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3 bg-muted/40 p-3 rounded-lg text-xs">
              <div>
                <span className="text-muted-foreground font-semibold">Visits Remaining</span>
                <p className="font-extrabold text-foreground">{renewSub.visits_remaining} / {renewSub.total_visits}</p>
              </div>
              <div>
                <span className="text-muted-foreground font-semibold">Current Expiry</span>
                <p className="font-extrabold text-foreground">{formatDate(renewSub.expiry_date)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Extra Visits</label>
                <Input
                  type="number" min="0"
                  value={renewForm.extra_visits}
                  onChange={(e) => setRenewForm({ ...renewForm, extra_visits: e.target.value })}
                  placeholder="e.g. 4"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Extra Validity (days)</label>
                <Input
                  type="number" min="0"
                  value={renewForm.extra_validity_days}
                  onChange={(e) => setRenewForm({ ...renewForm, extra_validity_days: e.target.value })}
                  placeholder="e.g. 30"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Renewal Fee (ETB)</label>
                <Input
                  type="number" min="0"
                  value={renewForm.renewal_fee}
                  onChange={(e) => setRenewForm({ ...renewForm, renewal_fee: e.target.value })}
                  placeholder="0"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">Amount Paid Now (ETB)</label>
                <Input
                  type="number" min="0"
                  value={renewForm.amount_paid}
                  onChange={(e) => setRenewForm({ ...renewForm, amount_paid: e.target.value })}
                  placeholder="0"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Note (optional)</label>
              <textarea
                value={renewForm.note}
                onChange={(e) => setRenewForm({ ...renewForm, note: e.target.value })}
                rows={2}
                placeholder="Renewal notes..."
                className="w-full rounded-lg border border-border/80 bg-background px-3 py-2 text-xs focus:ring-1 focus:ring-primary outline-none resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
              <Button variant="outline" size="sm" onClick={() => setRenewSub(null)} className="h-9">Cancel</Button>
              <Button size="sm" onClick={submitRenew} disabled={isSubmitting} className="h-9 bg-emerald-600 hover:bg-emerald-700 text-white">
                {isSubmitting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 mr-1.5" />}
                Confirm Renewal
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Cancel Modal */}
      <Dialog
        isOpen={cancelSub !== null}
        onClose={() => setCancelSub(null)}
        title="Cancel Package"
        description={cancelSub ? `Cancel the subscription for ${(cancelSub.package_id as any)?.name}` : ''}
        size="md"
      >
        {cancelSub && (
          <div className="space-y-4 py-2">
            <div className="flex items-start gap-2 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3 text-xs text-rose-600">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>This will mark the subscription as cancelled. Existing visit history is preserved but no further visits can be logged.</p>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Reason</label>
              <textarea
                value={cancelForm.reason}
                onChange={(e) => setCancelForm({ ...cancelForm, reason: e.target.value })}
                rows={2}
                placeholder="Reason for cancellation..."
                className="w-full rounded-lg border border-border/80 bg-background px-3 py-2 text-xs focus:ring-1 focus:ring-primary outline-none resize-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Refund Amount (ETB)</label>
              <Input
                type="number" min="0"
                value={cancelForm.refund_amount}
                onChange={(e) => setCancelForm({ ...cancelForm, refund_amount: e.target.value })}
                placeholder="0"
                className="h-9 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
              <Button variant="outline" size="sm" onClick={() => setCancelSub(null)} className="h-9">Keep Package</Button>
              <Button size="sm" onClick={submitCancel} disabled={isSubmitting} className="h-9 bg-rose-600 hover:bg-rose-700 text-white">
                {isSubmitting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Ban className="w-3.5 h-3.5 mr-1.5" />}
                Confirm Cancellation
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Transfer Modal */}
      <Dialog
        isOpen={transferSub !== null}
        onClose={() => setTransferSub(null)}
        title="Transfer Package"
        description={transferSub ? `Transfer ${transferSub.visits_remaining} remaining visit(s) to another patient` : ''}
        size="md"
      >
        {transferSub && (
          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground">
              A new subscription with the remaining visits will be created for the target patient, and the current subscription will be closed.
            </p>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Target Patient</label>
              <PatientPicker
                selected={transferForm.patient}
                onSelect={(p) => setTransferForm({ ...transferForm, patient: p })}
                excludePatientId={(() => {
                  const pid = transferSub.patient_id as any;
                  return typeof pid === 'object' ? pid?._id || pid?.id : pid;
                })()}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Note (optional)</label>
              <Input
                value={transferForm.note}
                onChange={(e) => setTransferForm({ ...transferForm, note: e.target.value })}
                placeholder="e.g. Transferring to spouse"
                className="h-9 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
              <Button variant="outline" size="sm" onClick={() => setTransferSub(null)} className="h-9">Cancel</Button>
              <Button size="sm" onClick={submitTransfer} disabled={isSubmitting || !transferForm.patient} className="h-9 bg-indigo-600 hover:bg-indigo-700 text-white">
                {isSubmitting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <ArrowLeftRight className="w-3.5 h-3.5 mr-1.5" />}
                Transfer Package
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Add Member Modal */}
      <Dialog
        isOpen={memberSub !== null}
        onClose={() => setMemberSub(null)}
        title="Add Family Member"
        description={memberSub ? `Covered by ${(memberSub.package_id as any)?.name}` : ''}
        size="md"
      >
        {memberSub && (
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Patient</label>
              <PatientPicker
                selected={memberForm.patient}
                onSelect={(p) => setMemberForm({ ...memberForm, patient: p })}
                excludePatientId={(() => {
                  const pid = memberSub.patient_id as any;
                  return typeof pid === 'object' ? pid?._id || pid?.id : pid;
                })()}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-foreground">Relationship</label>
              <Input
                value={memberForm.relationship}
                onChange={(e) => setMemberForm({ ...memberForm, relationship: e.target.value })}
                placeholder="e.g. Spouse, Child, Parent"
                className="h-9 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
              <Button variant="outline" size="sm" onClick={() => setMemberSub(null)} className="h-9">Cancel</Button>
              <Button size="sm" onClick={submitAddMember} disabled={isSubmitting || !memberForm.patient} className="h-9 bg-indigo-600 hover:bg-indigo-700 text-white">
                {isSubmitting ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5 mr-1.5" />}
                Add Member
              </Button>
            </div>
          </div>
        )}
      </Dialog>

    </div>
  );
};

export default PatientPackageOverview;
