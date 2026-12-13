import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus, Bed, LogOut, RefreshCw, Stethoscope, Pill, Users, FileText, Copy, Printer, CheckCircle,
  Send, ArrowRightLeft, LayoutGrid, Settings2, Trash2, TrendingUp, AlertTriangle, Plus, Activity, DollarSign, ClipboardList
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  ipdService, IPDAdmission, BedBoardEntry, IpdCensus, BedClass, BedAvailability, IpdAcuity, NursingNote
} from '../../services/ipdService';
import patientService from '../../services/patientService';
import prescriptionService from '../../services/prescriptionService';
import nurseTaskService from '../../services/nurseTaskService';
import api from '../../services/api';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '../../components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';
import { useToast } from '../../components/ui/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import StatCard from '../../components/StatCard';
import IPDPatientDrawer from './IPDPatientDrawer';

const BED_TYPES: Array<{ value: BedClass; label: string }> = [
  { value: 'general', label: 'General' },
  { value: 'semi_private', label: 'Semi-private' },
  { value: 'private', label: 'Private' },
  { value: 'icu', label: 'ICU' },
  { value: 'isolation', label: 'Isolation' },
  { value: 'pediatric', label: 'Pediatric' },
  { value: 'maternity', label: 'Maternity' },
];

const ACUITY_BADGE: Record<IpdAcuity, string> = {
  stable: 'bg-emerald-100 text-emerald-800',
  watch: 'bg-amber-100 text-amber-800',
  critical: 'bg-red-100 text-red-800',
};

const DISCHARGE_TYPES = [
  { value: 'routine', label: 'Routine discharge' },
  { value: 'transfer', label: 'Transferred to another facility' },
  { value: 'referral', label: 'Referred' },
  { value: 'ama', label: 'Left against medical advice' },
  { value: 'expired', label: 'Expired' },
];

const IPDManagement: React.FC = () => {
  const { user, getToken } = useAuth();
  const navigate = useNavigate();
  const isDoctorOrAdmin = user?.role === 'doctor' || user?.role === 'admin';
  const { toast } = useToast();

  const [admissions, setAdmissions] = useState<IPDAdmission[]>([]);
  const [beds, setBeds] = useState<BedBoardEntry[]>([]);
  const [census, setCensus] = useState<IpdCensus | null>(null);
  const [allPatients, setAllPatients] = useState<{ _id: string; firstName: string; lastName: string; patientId?: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('board');
  const [wardFilter, setWardFilter] = useState('all');

  // Admit
  const [admitOpen, setAdmitOpen] = useState(false);
  const [admitPatientId, setAdmitPatientId] = useState('');
  const [admitWard, setAdmitWard] = useState('General Ward');
  const [admitRoom, setAdmitRoom] = useState('');
  const [admitBed, setAdmitBed] = useState('');
  const [admitBedType, setAdmitBedType] = useState<BedClass>('general');
  const [admitRate, setAdmitRate] = useState('');
  const [admitNotes, setAdmitNotes] = useState('');
  const [admitDiagnosis, setAdmitDiagnosis] = useState('');

  // Manage beds
  const [manageOpen, setManageOpen] = useState(false);
  const [newWard, setNewWard] = useState('General Ward');
  const [newRoom, setNewRoom] = useState('');
  const [newBedNumbers, setNewBedNumbers] = useState('');
  const [newBedType, setNewBedType] = useState<BedClass>('general');
  const [newRate, setNewRate] = useState('');

  // Transfer
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferAdmission, setTransferAdmission] = useState<IPDAdmission | null>(null);
  const [transferWard, setTransferWard] = useState('');
  const [transferRoom, setTransferRoom] = useState('');
  const [transferBed, setTransferBed] = useState('');
  const [transferReason, setTransferReason] = useState('');

  // Discharge
  const [dischargeOpen, setDischargeOpen] = useState(false);
  const [dischargeAdmission, setDischargeAdmission] = useState<IPDAdmission | null>(null);
  const [dischargeType, setDischargeType] = useState('routine');
  const [dischargeNotes, setDischargeNotes] = useState('');

  // Discharge summary
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summaryAdmission, setSummaryAdmission] = useState<IPDAdmission | null>(null);
  const [sumDiagnosis, setSumDiagnosis] = useState('');
  const [sumCourse, setSumCourse] = useState('');
  const [sumCondition, setSumCondition] = useState('');
  const [sumMeds, setSumMeds] = useState('');
  const [sumFollowUp, setSumFollowUp] = useState('');
  const [sumDiet, setSumDiet] = useState('');
  const [sumActivity, setSumActivity] = useState('');

  // Bed charge
  const [bedChargeOpen, setBedChargeOpen] = useState(false);
  const [bedChargeAdmission, setBedChargeAdmission] = useState<IPDAdmission | null>(null);
  const [bedDays, setBedDays] = useState(1);
  const [bedUnitPrice, setBedUnitPrice] = useState('');
  const [bedDescription, setBedDescription] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [vitalsOrdered, setVitalsOrdered] = useState<Set<string>>(new Set());

  // Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerAdmissionId, setDrawerAdmissionId] = useState<string | null>(null);

  // Nurse report to doctor
  const [reportOpen, setReportOpen] = useState(false);
  const [reportAdmissionId, setReportAdmissionId] = useState<string | null>(null);
  const [reportPatientId, setReportPatientId] = useState<string | null>(null);
  const [reportPatientName, setReportPatientName] = useState('');
  const [reportWardInfo, setReportWardInfo] = useState('');
  const [reportSending, setReportSending] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<{ prescriptions: any[]; vitalsHistory: any[]; nurseTasks: any[] }>({
    prescriptions: [], vitalsHistory: [], nurseTasks: []
  });
  const [reportCopied, setReportCopied] = useState(false);
  const [reportNursingNotes, setReportNursingNotes] = useState('');
  const [reportDarNotes, setReportDarNotes] = useState<NursingNote[]>([]);

  // Doctor: view nurse reports
  const [nurseReportsOpen, setNurseReportsOpen] = useState(false);
  const [nurseReportsList, setNurseReportsList] = useState<any[]>([]);
  const [nurseReportsLoading, setNurseReportsLoading] = useState(false);
  const [nurseReportSelected, setNurseReportSelected] = useState<any | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [admRes, bedRes, censusRes] = await Promise.all([
        ipdService.getAdmissions('active'),
        ipdService.getBeds(),
        ipdService.getCensus(),
      ]);
      setAdmissions(admRes);
      setBeds(bedRes);
      setCensus(censusRes);
    } catch (e) {
      console.error(e);
      toast({ title: 'Error', description: 'Failed to load IPD data', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wards = useMemo(() => Array.from(new Set(beds.map((b) => b.wardName))).sort(), [beds]);
  const filteredBeds = useMemo(
    () => (wardFilter === 'all' ? beds : beds.filter((b) => b.wardName === wardFilter)),
    [beds, wardFilter]
  );
  const bedsByWard = useMemo(() => {
    const groups: Record<string, BedBoardEntry[]> = {};
    filteredBeds.forEach((b) => {
      if (!groups[b.wardName]) groups[b.wardName] = [];
      groups[b.wardName].push(b);
    });
    Object.values(groups).forEach((arr) => arr.sort((a, b) =>
      `${a.roomNumber}-${a.bedNumber}`.localeCompare(`${b.roomNumber}-${b.bedNumber}`, undefined, { numeric: true })));
    return groups;
  }, [filteredBeds]);

  const availableWardBeds = useMemo(
    () => beds.filter((b) => b.wardName === admitWard && !b.occupied && b.status === 'available'),
    [beds, admitWard]
  );

  const loadPatientsForAdmit = async () => {
    try {
      const res = await patientService.getPatients(1, 500);
      const list = (res as any)?.patients ?? (res as any)?.data ?? (Array.isArray(res) ? res : []);
      setAllPatients((Array.isArray(list) ? list : []).map((p: any) => ({
        _id: p._id || p.id,
        firstName: p.firstName || '',
        lastName: p.lastName || '',
        patientId: p.patientId,
      })));
    } catch (e) {
      toast({ title: 'Error', description: 'Failed to load patients', variant: 'destructive' });
    }
  };

  const openAdmit = (prefill?: Partial<BedBoardEntry>) => {
    setAdmitPatientId('');
    setAdmitWard(prefill?.wardName || 'General Ward');
    setAdmitRoom(prefill?.roomNumber || '');
    setAdmitBed(prefill?.bedNumber || '');
    setAdmitBedType((prefill?.bedType as BedClass) || 'general');
    setAdmitRate(prefill?.dailyRate != null ? String(prefill.dailyRate) : '');
    setAdmitNotes('');
    setAdmitDiagnosis('');
    loadPatientsForAdmit();
    setAdmitOpen(true);
  };

  const handleAdmit = async () => {
    if (!admitPatientId || !admitRoom.trim() || !admitBed.trim()) {
      toast({ title: 'Validation', description: 'Select a patient and enter room and bed number', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      await ipdService.admitPatient({
        patientId: admitPatientId,
        wardName: admitWard.trim() || 'General Ward',
        roomNumber: admitRoom.trim(),
        bedNumber: admitBed.trim(),
        bedType: admitBedType,
        dailyBedRate: admitRate ? Number(admitRate) : undefined,
        admissionNotes: admitNotes.trim() || undefined,
        provisionalDiagnosis: admitDiagnosis.trim() || undefined,
      });
      toast({ title: 'Success', description: 'Patient admitted to IPD' });
      setAdmitOpen(false);
      loadData();
    } catch (e: any) {
      toast({ title: 'Error', description: e.response?.data?.message || 'Failed to admit patient', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateBeds = async () => {
    const nums = newBedNumbers.split(',').map((s) => s.trim()).filter(Boolean);
    if (!newWard.trim() || !newRoom.trim() || nums.length === 0) {
      toast({ title: 'Validation', description: 'Enter ward, room and at least one bed number', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      await ipdService.createBeds(nums.map((bedNumber) => ({
        wardName: newWard.trim(),
        roomNumber: newRoom.trim(),
        bedNumber,
        bedType: newBedType,
        dailyRate: newRate ? Number(newRate) : 0,
      })));
      toast({ title: 'Success', description: `${nums.length} bed(s) added` });
      setNewRoom('');
      setNewBedNumbers('');
      loadData();
    } catch (e: any) {
      toast({ title: 'Error', description: e.response?.data?.message || 'Failed to add beds', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBedStatus = async (bed: BedBoardEntry, status: BedAvailability) => {
    try {
      await ipdService.updateBed(bed._id, { status });
      setBeds((prev) => prev.map((b) => (b._id === bed._id ? { ...b, status } : b)));
      toast({ title: 'Updated', description: `Bed marked ${status}` });
    } catch (e: any) {
      toast({ title: 'Error', description: e.response?.data?.message || 'Failed to update bed', variant: 'destructive' });
    }
  };

  const handleDeleteBed = async (bed: BedBoardEntry) => {
    try {
      await ipdService.deleteBed(bed._id);
      setBeds((prev) => prev.filter((b) => b._id !== bed._id));
      toast({ title: 'Deleted', description: 'Bed removed from the board' });
    } catch (e: any) {
      toast({ title: 'Error', description: e.response?.data?.message || 'Failed to delete bed', variant: 'destructive' });
    }
  };

  const openTransfer = (adm: IPDAdmission) => {
    setTransferAdmission(adm);
    setTransferWard(adm.wardName);
    setTransferRoom('');
    setTransferBed('');
    setTransferReason('');
    setTransferOpen(true);
  };

  const handleTransfer = async () => {
    if (!transferAdmission || !transferRoom.trim() || !transferBed.trim()) {
      toast({ title: 'Validation', description: 'Enter the destination room and bed', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      await ipdService.transferAdmission(transferAdmission._id, {
        wardName: transferWard.trim() || transferAdmission.wardName,
        roomNumber: transferRoom.trim(),
        bedNumber: transferBed.trim(),
        reason: transferReason.trim() || undefined,
      });
      toast({ title: 'Transferred', description: 'Patient moved to the new bed' });
      setTransferOpen(false);
      loadData();
    } catch (e: any) {
      toast({ title: 'Error', description: e.response?.data?.message || 'Failed to transfer', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const openDischarge = (adm: IPDAdmission) => {
    setDischargeAdmission(adm);
    setDischargeType('routine');
    setDischargeNotes('');
    setDischargeOpen(true);
  };

  const handleDischarge = async () => {
    if (!dischargeAdmission) return;
    setSubmitting(true);
    try {
      await ipdService.dischargeAdmission(dischargeAdmission._id, dischargeNotes.trim() || undefined, dischargeType);
      toast({ title: 'Success', description: 'Patient discharged. Bed freed.' });
      setDischargeOpen(false);
      loadData();
    } catch (e: any) {
      toast({ title: 'Error', description: e.response?.data?.message || 'Failed to discharge', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const openSummary = (adm: IPDAdmission) => {
    setSummaryAdmission(adm);
    const s = adm.dischargeSummary;
    setSumDiagnosis(s?.diagnosis || adm.finalDiagnosis || adm.provisionalDiagnosis || '');
    setSumCourse(s?.hospitalCourse || '');
    setSumCondition(s?.conditionOnDischarge || '');
    setSumMeds(s?.medications || '');
    setSumFollowUp(s?.followUp || '');
    setSumDiet(s?.diet || '');
    setSumActivity(s?.activity || '');
    setSummaryOpen(true);
  };

  const handleSaveSummary = async () => {
    if (!summaryAdmission) return;
    setSubmitting(true);
    try {
      await ipdService.saveDischargeSummary(summaryAdmission._id, {
        diagnosis: sumDiagnosis, hospitalCourse: sumCourse, conditionOnDischarge: sumCondition,
        medications: sumMeds, followUp: sumFollowUp, diet: sumDiet, activity: sumActivity,
      });
      toast({ title: 'Saved', description: 'Discharge summary saved' });
      setSummaryOpen(false);
      loadData();
    } catch (e: any) {
      toast({ title: 'Error', description: e.response?.data?.message || 'Failed to save summary', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrintSummary = () => {
    const adm = summaryAdmission;
    if (!adm) return;
    const row = (label: string, value: string) => value
      ? `<div class="section"><h3>${label}</h3><p>${String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')}</p></div>`
      : '';
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html><html><head><title>Discharge Summary - ${adm.patientName}</title>
      <style>*{color:#000;background:#fff;}body{font-family:system-ui;padding:24px;max-width:800px;margin:0 auto;}h1{font-size:20px;}h3{margin:0 0 4px;font-size:14px;text-transform:uppercase;color:#444;}.section{margin:14px 0;}p{margin:0;}table{width:100%;border-collapse:collapse;margin-top:6px;}td{border:1px solid #ccc;padding:6px;font-size:13px;}</style>
      </head><body>
      <h1>Discharge Summary</h1>
      <table>
        <tr><td><b>Patient</b></td><td>${adm.patientName}</td><td><b>Ward / Bed</b></td><td>${adm.wardName} ${adm.roomNumber}/${adm.bedNumber}</td></tr>
        <tr><td><b>Admitted</b></td><td>${new Date(adm.admitDate).toLocaleString()}</td><td><b>Discharge date</b></td><td>${adm.dischargeDate ? new Date(adm.dischargeDate).toLocaleString() : '—'}</td></tr>
        <tr><td><b>Attending doctor</b></td><td>${adm.admittingDoctorName || '—'}</td><td><b>Length of stay</b></td><td>${adm.losDays ?? 0} day(s)</td></tr>
      </table>
      ${row('Diagnosis', sumDiagnosis)}
      ${row('Hospital course', sumCourse)}
      ${row('Condition on discharge', sumCondition)}
      ${row('Medications on discharge', sumMeds)}
      ${row('Diet', sumDiet)}
      ${row('Activity', sumActivity)}
      ${row('Follow-up', sumFollowUp)}
      </body></html>`);
    win.document.close();
    win.print();
  };

  const openBedCharge = (adm: IPDAdmission) => {
    setBedChargeAdmission(adm);
    setBedDays(Math.max(1, adm.losDays || 1));
    setBedUnitPrice(adm.dailyBedRate ? String(adm.dailyBedRate) : '');
    setBedDescription('');
    setBedChargeOpen(true);
  };

  const handleAddBedCharge = async () => {
    if (!bedChargeAdmission) return;
    const price = parseFloat(bedUnitPrice);
    if (!(bedDays >= 1 && price > 0)) {
      toast({ title: 'Validation', description: 'Days must be ≥ 1 and unit price > 0', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      await ipdService.addBedCharge(bedChargeAdmission._id, bedDays, price, bedDescription.trim() || undefined);
      toast({ title: 'Success', description: 'Bed charge added to invoice' });
      setBedChargeOpen(false);
    } catch (e: any) {
      toast({ title: 'Error', description: e.response?.data?.message || 'Failed to add bed charge', variant: 'destructive' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrderVitals = async (admissionId: string) => {
    try {
      await ipdService.orderVitals(admissionId);
      setVitalsOrdered((prev) => new Set(prev).add(admissionId));
      toast({ title: 'Success', description: 'Vitals order sent to nurse' });
    } catch (e: any) {
      toast({ title: 'Error', description: e.response?.data?.message || 'Failed to order vitals', variant: 'destructive' });
    }
  };

  const openDrawer = (admissionId: string) => {
    setDrawerAdmissionId(admissionId);
    setDrawerOpen(true);
  };

  const onBedClick = (bed: BedBoardEntry) => {
    if (bed.occupied && bed.admissionId) {
      openDrawer(bed.admissionId);
    } else if (bed.status !== 'available') {
      toast({ title: 'Bed unavailable', description: `This bed is marked ${bed.status}.`, variant: 'default' });
    } else if (isDoctorOrAdmin) {
      openAdmit(bed);
    } else {
      toast({ title: 'Bed available', description: 'Ask a doctor or admin to admit a patient to this bed.' });
    }
  };

  const formatDate = (d: string) => {
    try {
      return new Date(d).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' });
    } catch {
      return d;
    }
  };

  const patientIdOf = (adm: IPDAdmission): string | null => {
    if (typeof adm.patientId === 'object' && adm.patientId) return adm.patientId._id;
    return typeof adm.patientId === 'string' ? adm.patientId : null;
  };

  /* ── Nurse report to doctor (preserved flow) ── */
  const openReport = async (adm: IPDAdmission) => {
    const pid = patientIdOf(adm);
    if (!pid) return;
    setReportAdmissionId(adm._id);
    setReportPatientId(pid);
    setReportPatientName(adm.patientName);
    setReportWardInfo(`${adm.wardName} · Room ${adm.roomNumber} · Bed ${adm.bedNumber}`);
    setReportNursingNotes('');
    setReportDarNotes([]);
    setReportOpen(true);
    setReportLoading(true);
    setReportData({ prescriptions: [], vitalsHistory: [], nurseTasks: [] });
    try {
      const token = getToken() || '';
      const [prescriptions, historyRes, nurseTasks, fullAdm] = await Promise.all([
        prescriptionService.getPrescriptionsByPatient(pid),
        api.get(`/api/vital-signs/patient/${pid}/history?limit=50`).then((r: any) => r.data?.data?.vitalSignsHistory || []).catch(() => []),
        nurseTaskService.getPatientNurseTasks(pid, token),
        ipdService.getAdmission(adm._id).catch(() => null),
      ]);
      setReportData({
        prescriptions: prescriptions || [],
        vitalsHistory: Array.isArray(historyRes) ? historyRes : [],
        nurseTasks: nurseTasks || [],
      });
      setReportDarNotes(fullAdm?.nursingNotes || adm.nursingNotes || []);
    } catch (e) {
      console.error(e);
      toast({ title: 'Error', description: 'Failed to load report data', variant: 'destructive' });
    } finally {
      setReportLoading(false);
    }
  };

  const buildReportToDoctorText = () => {
    const lines: string[] = [
      `IPD NURSING REPORT — ${reportPatientName}`,
      `Ward: ${reportWardInfo}`,
      `Report date: ${new Date().toLocaleString()}`,
      '', '——— MEDICATIONS ———',
    ];
    reportData.prescriptions.forEach((p: any) => {
      (p.medications || []).forEach((m: any) => {
        const task = reportData.nurseTasks.find((t: any) => t.taskType === 'MEDICATION' && (t.medicationDetails?.medicationName === (m.medication || m.name) || (t.description && String(t.description).includes(m.medication || m.name))));
        const status = task?.status === 'COMPLETED' ? 'Given' : 'Pending';
        const detail = [m.medication || m.name, m.dosage || '', (m.route && m.route !== 'Oral') ? m.route : ''].filter(Boolean).join(' ');
        const freqDur = [m.frequency, m.duration ? `for ${m.duration}` : ''].filter(Boolean).join(', ');
        lines.push(`• ${detail}${freqDur ? ` — ${freqDur}` : ''} — ${status}`);
      });
    });
    if (reportData.prescriptions.length === 0) lines.push('No prescribed medications on file.');
    lines.push('', '——— VITALS HISTORY ———');
    reportData.vitalsHistory.slice(0, 15).forEach((v: any) => {
      const date = v.measurementDate ? new Date(v.measurementDate).toLocaleString() : '';
      const parts: string[] = [];
      if (v.systolic != null && v.diastolic != null) parts.push(`BP ${v.systolic}/${v.diastolic}`);
      if (v.temperature != null) parts.push(`Temp ${v.temperature}°C`);
      if (v.pulse != null) parts.push(`Pulse ${v.pulse}`);
      if (v.spo2 != null) parts.push(`SpO2 ${v.spo2}%`);
      if (v.respiratoryRate != null) parts.push(`RR ${v.respiratoryRate}`);
      if (v.measuredByName) parts.push(`by ${v.measuredByName}`);
      lines.push(`${date}: ${parts.join(' · ')}`);
    });
    if (reportData.vitalsHistory.length === 0) lines.push('No vitals recorded yet.');
    if (reportDarNotes.length > 0) {
      lines.push('', '——— NURSING NOTES (DAR) ———');
      [...reportDarNotes]
        .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())
        .forEach((n) => {
          const when = n.recordedAt ? new Date(n.recordedAt).toLocaleString() : '';
          lines.push(`${n.shift} shift${when ? ` · ${when}` : ''}${n.recordedByName ? ` · ${n.recordedByName}` : ''}`);
          if (n.data) lines.push(`  D: ${n.data}`);
          if (n.action) lines.push(`  A: ${n.action}`);
          if (n.response) lines.push(`  R: ${n.response}`);
        });
    }
    if (reportNursingNotes.trim()) {
      lines.push('', '——— NURSING NOTES / REPORT TO DOCTOR ———', reportNursingNotes.trim(), '');
    }
    lines.push('——— END OF REPORT ———');
    return lines.join('\n');
  };

  const handleCopyReport = () => {
    navigator.clipboard.writeText(buildReportToDoctorText()).then(() => {
      setReportCopied(true);
      toast({ title: 'Copied', description: 'Report copied to clipboard.' });
      setTimeout(() => setReportCopied(false), 2000);
    });
  };

  const handleSendReportToDoctor = async () => {
    if (!reportAdmissionId) return;
    setReportSending(true);
    try {
      await ipdService.sendReportToDoctor(reportAdmissionId, buildReportToDoctorText());
      toast({ title: 'Report sent', description: 'Nursing report sent to the attending doctor.' });
    } catch (e: any) {
      toast({ title: 'Failed to send', description: e?.response?.data?.message || 'Could not send report.', variant: 'destructive' });
    } finally {
      setReportSending(false);
    }
  };

  const handlePrintReport = () => {
    const printContent = document.getElementById('nurse-report-content');
    if (!printContent) return;
    const notesEscaped = String(reportNursingNotes).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
    const notesHtml = reportNursingNotes.trim()
      ? `<div class="section"><h3>Nursing notes / Report to doctor</h3><p>${notesEscaped}</p></div>` : '';
    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html><html><head><title>IPD Report - ${reportPatientName}</title>
      <style>*{color:#000;border-color:#000;background:transparent;}body{font-family:system-ui;padding:20px;max-width:900px;margin:0 auto;}table{width:100%;border-collapse:collapse;}th,td{border:1px solid #ddd;padding:6px;text-align:left;font-size:13px;}th{background:#f5f5f5;}</style>
      </head><body>${printContent.innerHTML}${notesHtml}</body></html>`);
    win.document.close();
    win.print();
    win.close();
  };

  const openNurseReports = async (adm: IPDAdmission) => {
    setNurseReportsOpen(true);
    setNurseReportsList([]);
    setNurseReportSelected(null);
    setNurseReportsLoading(true);
    try {
      const res = await api.get<{ success: boolean; data: any[] }>('/api/notifications?type=ipd_nurse_report&limit=50');
      const list = res.data?.data || [];
      const forThisAdmission = list.filter((n: any) => n.data?.admissionId?.toString() === adm._id);
      setNurseReportsList(forThisAdmission);
      if (forThisAdmission.length === 1) setNurseReportSelected(forThisAdmission[0]);
    } catch (e) {
      console.error(e);
      toast({ title: 'Error', description: 'Failed to load nurse reports', variant: 'destructive' });
    } finally {
      setNurseReportsLoading(false);
    }
  };

  const censusCards = census ? [
    { title: 'Beds occupied', value: `${census.occupiedBeds}/${census.totalBeds}`, subtext: `${census.availableBeds} free`, icon: <Bed className="h-5 w-5" />, color: 'blue' as const },
    { title: 'Occupancy', value: `${census.occupancyRate}%`, subtext: 'Current ward occupancy', icon: <Activity className="h-5 w-5" />, color: 'purple' as const },
    { title: 'Admitted today', value: census.admissionsToday, subtext: `${census.dischargesToday} discharged today`, icon: <TrendingUp className="h-5 w-5" />, color: 'green' as const },
    { title: 'Avg. length of stay', value: `${census.averageLengthOfStay}d`, subtext: `${census.criticalCount} critical · ${census.watchCount} watch`, icon: <AlertTriangle className="h-5 w-5" />, color: census.criticalCount > 0 ? 'red' as const : 'yellow' as const },
  ] : [];

  return (
    <div className="min-h-screen bg-[var(--color-surface)] text-[var(--color-text-primary)] p-5 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">IPD Management</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {isDoctorOrAdmin
                ? 'Bed board, admissions, transfers, rounds, discharge and bed billing.'
                : 'Ward overview. Record vitals, administer medications and report to the doctor.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            {isDoctorOrAdmin && (
              <>
                <Button variant="outline" size="sm" onClick={() => setManageOpen(true)}>
                  <Settings2 className="h-4 w-4 mr-1" /> Manage beds
                </Button>
                <Button size="sm" onClick={() => openAdmit()}>
                  <UserPlus className="h-4 w-4 mr-1" /> Admit Patient
                </Button>
              </>
            )}
          </div>
        </div>

        {census && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {censusCards.map((c, i) => <StatCard key={i} {...c} />)}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full max-w-lg grid-cols-3">
            <TabsTrigger value="board"><LayoutGrid className="h-4 w-4 mr-2" /> Bed Board</TabsTrigger>
            <TabsTrigger value="patients"><Users className="h-4 w-4 mr-2" /> Patients ({admissions.length})</TabsTrigger>
            <TabsTrigger value="workflow">Workflow</TabsTrigger>
          </TabsList>

          {/* BED BOARD */}
          <TabsContent value="board" className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-56">
                <Select value={wardFilter} onValueChange={setWardFilter}>
                  <SelectTrigger><SelectValue placeholder="All wards" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All wards</SelectItem>
                    {wards.map((w) => <SelectItem key={w} value={w}>{w}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <Legend className="bg-emerald-500" label="Available" />
                <Legend className="bg-blue-500" label="Occupied" />
                <Legend className="bg-amber-500" label="Cleaning" />
                <Legend className="bg-slate-400" label="Maintenance" />
                <Legend className="bg-red-500" label="Critical" />
              </div>
            </div>

            {loading ? (
              <p className="text-slate-500">Loading bed board…</p>
            ) : beds.length === 0 ? (
              <Card className="p-8 text-center text-slate-500">
                <Bed className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                <p>No beds configured yet.</p>
                {isDoctorOrAdmin && (
                  <Button className="mt-3" size="sm" onClick={() => setManageOpen(true)}>
                    <Plus className="h-4 w-4 mr-1" /> Add beds
                  </Button>
                )}
              </Card>
            ) : (
              Object.entries(bedsByWard).map(([ward, wardBeds]) => (
                <div key={ward} className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-700">{ward} · {wardBeds.length} bed(s)</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {wardBeds.map((bed) => <BedTile key={bed._id} bed={bed} onClick={() => onBedClick(bed)} />)}
                  </div>
                </div>
              ))
            )}
          </TabsContent>

          {/* PATIENTS */}
          <TabsContent value="patients" className="mt-4">
            {loading ? (
              <p className="text-slate-500">Loading…</p>
            ) : admissions.length === 0 ? (
              <Card className="p-8 text-center text-slate-500">
                <Bed className="h-12 w-12 mx-auto mb-2 text-slate-300" />
                <p>{isDoctorOrAdmin ? 'No patients currently admitted. Use “Admit Patient”.' : 'No patients currently admitted.'}</p>
              </Card>
            ) : (
              <div className="grid gap-4">
                {admissions.map((adm) => {
                  const pid = patientIdOf(adm);
                  return (
                    <Card key={adm._id} className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <button className="text-left flex-1 min-w-[220px]" onClick={() => openDrawer(adm._id)}>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-800">{adm.patientName}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${ACUITY_BADGE[adm.acuity || 'stable']}`}>
                              {adm.acuity || 'stable'}
                            </span>
                            <span className="text-[11px] text-slate-500">LOS {adm.losDays ?? 0}d</span>
                          </div>
                          <p className="text-sm text-slate-500">
                            {adm.wardName} · Room {adm.roomNumber} · Bed {adm.bedNumber}
                            {adm.bedType ? ` · ${adm.bedType.replace('_', ' ')}` : ''}
                          </p>
                          <p className="text-xs text-slate-400">
                            Admitted {formatDate(adm.admitDate)} by {adm.admittingDoctorName || 'Doctor'}
                          </p>
                        </button>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button variant="outline" size="sm" onClick={() => openDrawer(adm._id)}>
                            <FileText className="h-4 w-4 mr-1" /> Open chart
                          </Button>
                          {isDoctorOrAdmin ? (
                            <>
                              <Button variant="outline" size="sm" onClick={() => openNurseReports(adm)}>
                                <FileText className="h-4 w-4 mr-1" /> Nurse report
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => handleOrderVitals(adm._id)} disabled={vitalsOrdered.has(adm._id)}>
                                <Stethoscope className="h-4 w-4 mr-1" /> {vitalsOrdered.has(adm._id) ? 'Ordered' : 'Order Vitals'}
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => navigate('/app/doctor', { state: { openPrescriptionForPatientId: pid } })}>
                                <Pill className="h-4 w-4 mr-1" /> Prescribe
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => openTransfer(adm)}>
                                <ArrowRightLeft className="h-4 w-4 mr-1" /> Transfer
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => openSummary(adm)}>
                                <FileText className="h-4 w-4 mr-1" /> Summary
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => openBedCharge(adm)}>
                                <DollarSign className="h-4 w-4 mr-1" /> Bed Charge
                              </Button>
                              <Button variant="destructive" size="sm" onClick={() => openDischarge(adm)}>
                                <LogOut className="h-4 w-4 mr-1" /> Discharge
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button variant="outline" size="sm" onClick={() => navigate(`/app/ward/vitals${pid ? `?patientId=${encodeURIComponent(pid)}` : ''}`)}>
                                <Stethoscope className="h-4 w-4 mr-1" /> Record Vitals
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => navigate(`/app/ward/medications-backup${pid ? `?patientId=${encodeURIComponent(pid)}` : ''}`)}>
                                <Pill className="h-4 w-4 mr-1" /> Administer Meds
                              </Button>
                              <Button variant="outline" size="sm" onClick={() => openReport(adm)}>
                                <FileText className="h-4 w-4 mr-1" /> Report
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* WORKFLOW */}
          <TabsContent value="workflow" className="mt-4">
            <Card className="p-6 space-y-4">
              <h3 className="font-semibold text-slate-800">IPD workflow</h3>
              <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
                <li><strong>Admission (ADT):</strong> Pick a free bed on the board → admit. Bed class & tariff are pulled from the configured bed.</li>
                <li><strong>Rounding:</strong> Doctor records daily progress notes (SOAP); nurse records structured nursing notes (DAR) per shift.</li>
                <li><strong>Monitoring:</strong> Vitals flow into a NEWS2 early-warning score; acuity (stable / watch / critical) drives board colouring.</li>
                <li><strong>Transfers:</strong> Move a patient between wards/beds; the destination bed's tariff is applied automatically.</li>
                <li><strong>Billing:</strong> Bed charges post to the admission invoice per day; medications & procedures bill through their own flows.</li>
                <li><strong>Discharge:</strong> Generate a printable discharge summary, then discharge to free the bed.</li>
              </ul>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Patient drawer */}
      <IPDPatientDrawer
        open={drawerOpen}
        admissionId={drawerAdmissionId}
        onOpenChange={setDrawerOpen}
        onChanged={loadData}
        onTransfer={openTransfer}
        onDischarge={openDischarge}
        onBedCharge={openBedCharge}
        onPrescribe={(adm) => { const pid = patientIdOf(adm); navigate('/app/doctor', { state: { openPrescriptionForPatientId: pid } }); }}
        onSendReport={openReport}
        onRecordVitals={(adm) => { const pid = patientIdOf(adm); navigate(`/app/ward/vitals${pid ? `?patientId=${encodeURIComponent(pid)}` : ''}`); }}
      />

      {/* Admit dialog */}
      <Dialog open={admitOpen} onOpenChange={setAdmitOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Admit patient to IPD</DialogTitle>
            <DialogDescription>Assign a ward, room and bed. Patient status becomes Admitted.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2 max-h-[70vh] overflow-y-auto pr-1">
            <div>
              <Label>Patient</Label>
              <Select value={admitPatientId} onValueChange={setAdmitPatientId}>
                <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
                <SelectContent>
                  {allPatients.map((p) => (
                    <SelectItem key={p._id} value={p._id}>
                      {p.firstName} {p.lastName} {p.patientId ? `(MRN: ${p.patientId})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Ward name</Label>
              <Input value={admitWard} onChange={(e) => setAdmitWard(e.target.value)} placeholder="General Ward" />
            </div>
            {availableWardBeds.length > 0 && (
              <div>
                <Label>Free bed in {admitWard}</Label>
                <Select
                  value=""
                  onValueChange={(v) => {
                    const bed = availableWardBeds.find((b) => b._id === v);
                    if (bed) {
                      setAdmitRoom(bed.roomNumber);
                      setAdmitBed(bed.bedNumber);
                      setAdmitBedType(bed.bedType);
                      setAdmitRate(bed.dailyRate ? String(bed.dailyRate) : '');
                    }
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Select a free bed" /></SelectTrigger>
                  <SelectContent>
                    {availableWardBeds.map((b) => (
                      <SelectItem key={b._id} value={b._id}>
                        Room {b.roomNumber} · Bed {b.bedNumber} ({b.bedType.replace('_', ' ')})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Room number</Label>
                <Input value={admitRoom} onChange={(e) => setAdmitRoom(e.target.value)} placeholder="e.g. 101" />
              </div>
              <div>
                <Label>Bed number</Label>
                <Input value={admitBed} onChange={(e) => setAdmitBed(e.target.value)} placeholder="e.g. 1" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Bed class</Label>
                <Select value={admitBedType} onValueChange={(v) => setAdmitBedType(v as BedClass)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {BED_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Bed rate / day</Label>
                <Input type="number" min={0} value={admitRate} onChange={(e) => setAdmitRate(e.target.value)} placeholder="0.00" />
              </div>
            </div>
            <div>
              <Label>Provisional diagnosis (optional)</Label>
              <Input value={admitDiagnosis} onChange={(e) => setAdmitDiagnosis(e.target.value)} placeholder="e.g. Community-acquired pneumonia" />
            </div>
            <div>
              <Label>Admission notes (optional)</Label>
              <Textarea value={admitNotes} onChange={(e) => setAdmitNotes(e.target.value)} placeholder="Presenting complaint, plan…" rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdmitOpen(false)}>Cancel</Button>
            <Button onClick={handleAdmit} disabled={submitting}>{submitting ? 'Saving...' : 'Admit'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage beds dialog */}
      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Manage ward beds</DialogTitle>
            <DialogDescription>Add beds to a ward and set their class, tariff and availability.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2 max-h-[70vh] overflow-y-auto pr-1">
            <div className="rounded-lg border p-3 space-y-3">
              <p className="font-semibold text-sm text-slate-700">Add beds</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Ward name</Label>
                  <Input value={newWard} onChange={(e) => setNewWard(e.target.value)} />
                </div>
                <div>
                  <Label>Room number</Label>
                  <Input value={newRoom} onChange={(e) => setNewRoom(e.target.value)} placeholder="e.g. 101" />
                </div>
              </div>
              <div>
                <Label>Bed numbers (comma separated)</Label>
                <Input value={newBedNumbers} onChange={(e) => setNewBedNumbers(e.target.value)} placeholder="e.g. 1,2,3,4" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Bed class</Label>
                  <Select value={newBedType} onValueChange={(v) => setNewBedType(v as BedClass)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {BED_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Rate / day</Label>
                  <Input type="number" min={0} value={newRate} onChange={(e) => setNewRate(e.target.value)} placeholder="0.00" />
                </div>
              </div>
              <div className="flex justify-end">
                <Button size="sm" onClick={handleCreateBeds} disabled={submitting}>
                  <Plus className="h-4 w-4 mr-1" /> Add beds
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-sm text-slate-700">Existing beds ({beds.length})</p>
              {beds.length === 0 ? (
                <p className="text-sm text-slate-500">No beds configured yet.</p>
              ) : (
                <div className="max-h-64 overflow-y-auto divide-y">
                  {beds.map((b) => (
                    <div key={b._id} className="flex items-center justify-between gap-2 py-2">
                      <div className="text-sm">
                        <span className="font-medium text-slate-800">{b.wardName} · R{b.roomNumber}/B{b.bedNumber}</span>
                        <span className="text-slate-500"> · {b.bedType.replace('_', ' ')} · {b.dailyRate}/day</span>
                        {b.occupied && <span className="ml-2 text-xs text-blue-600">occupied</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <Select value={b.status} onValueChange={(v) => handleBedStatus(b, v as BedAvailability)}>
                          <SelectTrigger className="h-8 w-32"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="available">Available</SelectItem>
                            <SelectItem value="cleaning">Cleaning</SelectItem>
                            <SelectItem value="maintenance">Maintenance</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteBed(b)} disabled={b.occupied}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setManageOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transfer dialog */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transfer patient</DialogTitle>
            <DialogDescription>
              {transferAdmission ? `Move ${transferAdmission.patientName} from ${transferAdmission.wardName} ${transferAdmission.roomNumber}/${transferAdmission.bedNumber}.` : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div>
              <Label>Destination ward</Label>
              <Input value={transferWard} onChange={(e) => setTransferWard(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Room number</Label>
                <Input value={transferRoom} onChange={(e) => setTransferRoom(e.target.value)} />
              </div>
              <div>
                <Label>Bed number</Label>
                <Input value={transferBed} onChange={(e) => setTransferBed(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Reason (optional)</Label>
              <Input value={transferReason} onChange={(e) => setTransferReason(e.target.value)} placeholder="e.g. Requires closer monitoring" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTransferOpen(false)}>Cancel</Button>
            <Button onClick={handleTransfer} disabled={submitting}>{submitting ? 'Transferring…' : 'Transfer'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Discharge dialog */}
      <Dialog open={dischargeOpen} onOpenChange={setDischargeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discharge patient</DialogTitle>
            <DialogDescription>
              {dischargeAdmission ? `${dischargeAdmission.patientName} will be marked Discharged and the bed freed.` : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div>
              <Label>Discharge type</Label>
              <Select value={dischargeType} onValueChange={setDischargeType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DISCHARGE_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Discharge notes (optional)</Label>
              <Textarea value={dischargeNotes} onChange={(e) => setDischargeNotes(e.target.value)} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDischargeOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDischarge} disabled={submitting}>{submitting ? 'Discharging…' : 'Discharge'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Discharge summary dialog */}
      <Dialog open={summaryOpen} onOpenChange={setSummaryOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Discharge summary</DialogTitle>
            <DialogDescription>{summaryAdmission ? `Clinical summary for ${summaryAdmission.patientName}` : ''}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2 max-h-[70vh] overflow-y-auto pr-1">
            <div><Label>Diagnosis</Label><Textarea value={sumDiagnosis} onChange={(e) => setSumDiagnosis(e.target.value)} rows={2} /></div>
            <div><Label>Hospital course</Label><Textarea value={sumCourse} onChange={(e) => setSumCourse(e.target.value)} rows={3} /></div>
            <div><Label>Condition on discharge</Label><Textarea value={sumCondition} onChange={(e) => setSumCondition(e.target.value)} rows={2} /></div>
            <div><Label>Medications on discharge</Label><Textarea value={sumMeds} onChange={(e) => setSumMeds(e.target.value)} rows={3} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Diet</Label><Input value={sumDiet} onChange={(e) => setSumDiet(e.target.value)} /></div>
              <div><Label>Activity</Label><Input value={sumActivity} onChange={(e) => setSumActivity(e.target.value)} /></div>
            </div>
            <div><Label>Follow-up</Label><Textarea value={sumFollowUp} onChange={(e) => setSumFollowUp(e.target.value)} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handlePrintSummary}><Printer className="h-4 w-4 mr-1" /> Print</Button>
            <Button variant="outline" onClick={() => setSummaryOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveSummary} disabled={submitting}>{submitting ? 'Saving…' : 'Save summary'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bed charge dialog */}
      <Dialog open={bedChargeOpen} onOpenChange={setBedChargeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add bed charge</DialogTitle>
            <DialogDescription>Post a per-day bed charge to the admission invoice.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div>
              <Label>Number of days</Label>
              <Input type="number" min={1} value={bedDays} onChange={(e) => setBedDays(parseInt(e.target.value, 10) || 1)} />
            </div>
            <div>
              <Label>Price per day</Label>
              <Input type="number" min={0} step={0.01} value={bedUnitPrice} onChange={(e) => setBedUnitPrice(e.target.value)} placeholder="0.00" />
            </div>
            <div>
              <Label>Description (optional)</Label>
              <Input value={bedDescription} onChange={(e) => setBedDescription(e.target.value)} placeholder="Bed charge" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBedChargeOpen(false)}>Cancel</Button>
            <Button onClick={handleAddBedCharge} disabled={submitting}>{submitting ? 'Adding…' : 'Add charge'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Nurse report dialog (preserved) */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> IPD nursing report — Report to doctor</DialogTitle>
            <DialogDescription>Summary of medications and vitals for handoff.</DialogDescription>
          </DialogHeader>
          {reportLoading ? (
            <div className="py-8 flex items-center justify-center text-muted-foreground">Loading report data…</div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-6 pr-2">
              <div id="nurse-report-content" className="space-y-6">
                <div>
                  <h3 className="font-semibold text-slate-800 border-b pb-1">Patient &amp; location</h3>
                  <p className="text-sm text-slate-700 mt-1">{reportPatientName}</p>
                  <p className="text-sm text-slate-600">{reportWardInfo}</p>
                  <p className="text-xs text-slate-500 mt-1">Report generated: {new Date().toLocaleString()}</p>
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 border-b pb-1 flex items-center gap-2"><Pill className="h-4 w-4" /> Medications</h3>
                  {reportData.prescriptions.length === 0 ? (
                    <p className="text-sm text-muted-foreground mt-2">No prescribed medications on file.</p>
                  ) : (
                    <ul className="mt-2 space-y-3">
                      {reportData.prescriptions.flatMap((p: any) => (p.medications || []).map((m: any, idx: number) => {
                        const name = m.medication || m.name;
                        const task = reportData.nurseTasks.find((t: any) => t.taskType === 'MEDICATION' && (t.medicationDetails?.medicationName === name || (t.description && String(t.description).includes(name))));
                        const given = task?.status === 'COMPLETED';
                        const parts = [name, m.dosage].filter(Boolean);
                        return (
                          <li key={`${p._id}-${idx}`} className="flex items-start justify-between gap-2 text-sm py-2 border-b border-slate-100 last:border-0">
                            <div>
                              <span className="font-medium">{parts.join(' ')}</span>
                              {(m.frequency || m.duration) && <span className="text-slate-600"> — {[m.frequency, m.duration].filter(Boolean).join(', ')}</span>}
                            </div>
                            {given ? <CheckCircle className="h-4 w-4 text-green-600 shrink-0 mt-0.5" /> : <span className="text-amber-600 shrink-0">Pending</span>}
                          </li>
                        );
                      }))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 border-b pb-1 flex items-center gap-2"><Stethoscope className="h-4 w-4" /> Vitals history</h3>
                  {reportData.vitalsHistory.length === 0 ? (
                    <p className="text-sm text-muted-foreground mt-2">No vitals recorded yet.</p>
                  ) : (
                    <div className="mt-2 overflow-x-auto">
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="border-b bg-slate-50 text-left">
                            <th className="p-2 whitespace-nowrap">Date / time</th>
                            <th className="p-2">BP</th>
                            <th className="p-2">Temp</th>
                            <th className="p-2">Pulse</th>
                            <th className="p-2">SpO₂</th>
                            <th className="p-2">RR</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.vitalsHistory.slice(0, 20).map((v: any, i: number) => (
                            <tr key={i} className="border-b border-slate-100">
                              <td className="p-2 whitespace-nowrap">{v.measurementDate ? new Date(v.measurementDate).toLocaleString() : '—'}</td>
                              <td className="p-2">{v.systolic != null && v.diastolic != null ? `${v.systolic}/${v.diastolic}` : '—'}</td>
                              <td className="p-2">{v.temperature != null ? `${v.temperature}°C` : '—'}</td>
                              <td className="p-2">{v.pulse ?? '—'}</td>
                              <td className="p-2">{v.spo2 != null ? `${v.spo2}%` : '—'}</td>
                              <td className="p-2">{v.respiratoryRate ?? '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 border-b pb-1 flex items-center gap-2"><ClipboardList className="h-4 w-4" /> Nursing notes (DAR)</h3>
                  {reportDarNotes.length === 0 ? (
                    <p className="text-sm text-muted-foreground mt-2">No nursing notes recorded.</p>
                  ) : (
                    <ul className="mt-2 space-y-3">
                      {[...reportDarNotes]
                        .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())
                        .map((n, i) => (
                          <li key={i} className="text-sm border-b border-slate-100 last:border-0 pb-2">
                            <p className="text-xs font-semibold uppercase text-slate-500">
                              {n.shift} shift{n.recordedAt ? ` · ${new Date(n.recordedAt).toLocaleString()}` : ''}{n.recordedByName ? ` · ${n.recordedByName}` : ''}
                            </p>
                            {n.data && <p className="text-slate-700"><span className="font-medium">D:</span> {n.data}</p>}
                            {n.action && <p className="text-slate-700"><span className="font-medium">A:</span> {n.action}</p>}
                            {n.response && <p className="text-slate-700"><span className="font-medium">R:</span> {n.response}</p>}
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-800 border-b pb-1">Write report to doctor</h3>
                  <Textarea
                    className="mt-2 min-h-[100px] resize-y"
                    placeholder="e.g. Patient stable. Vitals within normal limits. No complaints. Continue to monitor."
                    value={reportNursingNotes}
                    onChange={(e) => setReportNursingNotes(e.target.value)}
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" onClick={handleSendReportToDoctor} disabled={reportSending || !reportAdmissionId}>
                      <Send className="h-4 w-4 mr-1" /> {reportSending ? 'Sending…' : 'Send report to doctor'}
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleCopyReport}>
                      {reportCopied ? <CheckCircle className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                      {reportCopied ? 'Copied' : 'Copy summary'}
                    </Button>
                    <Button variant="outline" size="sm" onClick={handlePrintReport}>
                      <Printer className="h-4 w-4 mr-1" /> Print report
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Doctor: nurse reports viewer (preserved) */}
      <Dialog open={nurseReportsOpen} onOpenChange={setNurseReportsOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><FileText className="h-5 w-5" /> Nurse reports</DialogTitle>
            <DialogDescription>Reports sent by the nurse for this patient.</DialogDescription>
          </DialogHeader>
          {nurseReportsLoading ? (
            <div className="py-8 text-center text-muted-foreground">Loading…</div>
          ) : nurseReportsList.length === 0 ? (
            <div className="py-6 text-center text-slate-500">No nurse reports yet for this patient.</div>
          ) : (
            <div className="flex-1 overflow-hidden flex flex-col gap-4 min-h-0">
              <div className="flex flex-col gap-1 overflow-y-auto max-h-[200px]">
                {nurseReportsList.map((n: any) => {
                  const senderName = n.senderId?.firstName != null ? `${n.senderId.firstName} ${n.senderId.lastName || ''}`.trim() : n.data?.nurseName || 'Nurse';
                  const date = n.timestamp ? new Date(n.timestamp).toLocaleString() : '';
                  const isSelected = nurseReportSelected?._id === n._id;
                  return (
                    <button
                      key={n._id}
                      type="button"
                      onClick={() => setNurseReportSelected(n)}
                      className={`text-left px-3 py-2 rounded-md border transition-colors ${isSelected ? 'bg-slate-100 border-slate-300' : 'border-slate-200 hover:bg-slate-50'}`}
                    >
                      <span className="font-medium text-slate-800">{senderName}</span>
                      <span className="text-slate-500 text-sm ml-2">{date}</span>
                    </button>
                  );
                })}
              </div>
              {nurseReportSelected?.data?.reportText != null && (
                <div className="flex-1 min-h-0 flex flex-col border rounded-md bg-slate-50/50">
                  <p className="text-xs text-slate-500 px-3 pt-2">Full report</p>
                  <pre className="flex-1 overflow-auto p-4 text-sm text-slate-700 whitespace-pre-wrap font-sans border-t">
                    {nurseReportSelected.data.reportText}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Legend: React.FC<{ className: string; label: string }> = ({ className, label }) => (
  <span className="flex items-center gap-1"><span className={`inline-block w-3 h-3 rounded-sm ${className}`} />{label}</span>
);

const BedTile: React.FC<{ bed: BedBoardEntry; onClick: () => void }> = ({ bed, onClick }) => {
  const state = bed.occupied
    ? (bed.acuity === 'critical' ? 'critical' : bed.acuity === 'watch' ? 'watch' : 'occupied')
    : bed.status;
  const styles: Record<string, string> = {
    available: 'border-emerald-200 bg-emerald-50 hover:border-emerald-400',
    occupied: 'border-blue-200 bg-blue-50 hover:border-blue-400',
    watch: 'border-amber-300 bg-amber-50 hover:border-amber-400',
    critical: 'border-red-300 bg-red-50 hover:border-red-400',
    cleaning: 'border-amber-200 bg-amber-50/60 hover:border-amber-400',
    maintenance: 'border-slate-200 bg-slate-100 hover:border-slate-400',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left rounded-xl border p-3 min-h-[84px] transition-colors flex flex-col justify-between ${styles[state] || styles.available}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">R{bed.roomNumber} · B{bed.bedNumber}</span>
        {bed.occupied
          ? <span className={`w-2.5 h-2.5 rounded-full ${bed.acuity === 'critical' ? 'bg-red-500' : bed.acuity === 'watch' ? 'bg-amber-500' : 'bg-blue-500'}`} />
          : <Bed className="h-3.5 w-3.5 text-slate-400" />}
      </div>
      <div className="mt-2">
        {bed.occupied ? (
          <>
            <p className="text-sm font-medium text-slate-800 truncate">{bed.patientName || 'Occupied'}</p>
            <p className="text-[11px] text-slate-500">LOS {bed.losDays}d · {bed.bedType.replace('_', ' ')}</p>
          </>
        ) : (
          <p className="text-xs capitalize text-slate-500">{bed.status}</p>
        )}
      </div>
    </button>
  );
};

export default IPDManagement;
