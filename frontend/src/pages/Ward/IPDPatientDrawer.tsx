import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, Bed, Calendar, ClipboardList, FileText, Heart, Pill, Stethoscope, User,
  ArrowRightLeft, Plus, CheckCircle2, Loader2
} from 'lucide-react';
import {
  ipdService, IPDAdmission, NursingNote, DoctorNote, IpdAcuity
} from '../../services/ipdService';
import { computeNews2, news2ToAcuity, News2Result } from '../../utils/news2';
import api from '../../services/api';
import prescriptionService from '../../services/prescriptionService';
import nurseTaskService from '../../services/nurseTaskService';
import { useAuth } from '../../context/AuthContext';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '../../components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '../../components/ui/select';
import { useToast } from '../../components/ui/use-toast';

const ACUITY_STYLES: Record<IpdAcuity, { label: string; badge: string }> = {
  stable: { label: 'Stable', badge: 'bg-emerald-100 text-emerald-800' },
  watch: { label: 'Watch', badge: 'bg-amber-100 text-amber-800' },
  critical: { label: 'Critical', badge: 'bg-red-100 text-red-800' },
};

const SHIFTS: Array<{ value: string; label: string }> = [
  { value: 'morning', label: 'Morning shift' },
  { value: 'evening', label: 'Evening shift' },
  { value: 'night', label: 'Night shift' },
];

// Common DAR phrases so the nurse can tap-to-fill instead of typing every time.
const DAR_SUGGESTIONS: { data: string[]; action: string[]; response: string[] } = {
  data: [
    'No complaints', 'Complains of pain', 'Febrile', 'Stable and comfortable',
    'Shortness of breath', 'Poor appetite', 'Vomited', 'Dizzy', 'Cough present',
  ],
  action: [
    'Vitals checked', 'Medication administered', 'Position changed', 'IV fluids continued',
    'Doctor informed', 'Wound dressing done', 'Pain relief given', 'Encouraged oral intake',
  ],
  response: [
    'No distress', 'Relieved', 'Improved', 'Sleeping', 'Afebrile',
    'Pain reduced', 'Tolerating feeds', 'No change',
  ],
};

const DAR_FIELDS: { key: 'data' | 'action' | 'response'; label: string; placeholder: string }[] = [
  { key: 'data', label: 'D · Data', placeholder: 'Observations, complaints, vitals summary…' },
  { key: 'action', label: 'A · Action', placeholder: 'What you did (interventions, meds given)…' },
  { key: 'response', label: 'R · Response', placeholder: 'Patient response to the action…' },
];

interface Props {
  open: boolean;
  admissionId: string | null;
  onOpenChange: (open: boolean) => void;
  onChanged: () => void;
  onTransfer: (adm: IPDAdmission) => void;
  onDischarge: (adm: IPDAdmission) => void;
  onBedCharge: (adm: IPDAdmission) => void;
  onPrescribe: (adm: IPDAdmission) => void;
  onSendReport: (adm: IPDAdmission) => void;
  onRecordVitals: (adm: IPDAdmission) => void;
}

const patientOf = (adm: IPDAdmission | null) => (adm && typeof adm.patientId === 'object' ? adm.patientId : null);
const pidOf = (adm: IPDAdmission | null): string | null => {
  if (!adm) return null;
  if (typeof adm.patientId === 'object' && adm.patientId) return adm.patientId._id;
  return typeof adm.patientId === 'string' ? adm.patientId : null;
};

const IPDPatientDrawer: React.FC<Props> = ({
  open, admissionId, onOpenChange, onChanged, onTransfer, onDischarge, onBedCharge, onPrescribe, onSendReport, onRecordVitals
}) => {
  const { user, getToken } = useAuth();
  const { toast } = useToast();
  const isDoctorOrAdmin = user?.role === 'doctor' || user?.role === 'admin';
  const canWriteNotes = user?.role === 'nurse' || isDoctorOrAdmin;
  const canRecordVitals = user?.role === 'nurse' || user?.role === 'admin';

  const [admission, setAdmission] = useState<IPDAdmission | null>(null);
  const [loading, setLoading] = useState(false);
  const [vitals, setVitals] = useState<any[]>([]);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [nurseTasks, setNurseTasks] = useState<any[]>([]);
  const [savingNote, setSavingNote] = useState(false);
  const [syncingAcuity, setSyncingAcuity] = useState(false);

  // Nursing (DAR) form
  const [nursingShift, setNursingShift] = useState('morning');
  const [nursingData, setNursingData] = useState('');
  const [nursingAction, setNursingAction] = useState('');
  const [nursingResponse, setNursingResponse] = useState('');

  // Doctor (SOAP) form
  const [soapSubjective, setSoapSubjective] = useState('');
  const [soapObjective, setSoapObjective] = useState('');
  const [soapAssessment, setSoapAssessment] = useState('');
  const [soapPlan, setSoapPlan] = useState('');

  // Tap-to-fill: append a suggested phrase to a DAR field, avoiding duplicates.
  const appendDarPhrase = (current: string, setter: (v: string) => void, phrase: string) => {
    const value = current.trim();
    if (!value) return setter(phrase);
    if (value.toLowerCase().includes(phrase.toLowerCase())) return;
    setter(`${value.replace(/[.;,\s]+$/, '')}; ${phrase}`);
  };

  const load = async () => {
    if (!admissionId) return;
    setLoading(true);
    try {
      const adm = await ipdService.getAdmission(admissionId);
      setAdmission(adm);
      const pid = pidOf(adm);
      if (pid) {
        const token = getToken() || '';
        const [historyRes, presc, tasks] = await Promise.all([
          api.get(`/api/vital-signs/patient/${pid}/history?limit=50`)
            .then((r: any) => r.data?.data?.vitalSignsHistory || [])
            .catch(() => []),
          prescriptionService.getPrescriptionsByPatient(pid).catch(() => []),
          nurseTaskService.getPatientNurseTasks(pid, token).catch(() => []),
        ]);
        setVitals(Array.isArray(historyRes) ? historyRes : []);
        setPrescriptions(Array.isArray(presc) ? presc : []);
        setNurseTasks(Array.isArray(tasks) ? tasks : []);
      }
    } catch (e: any) {
      toast({ title: 'Error', description: 'Failed to load admission details', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && admissionId) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, admissionId]);

  const latestVitals = useMemo(() => {
    if (!vitals.length) return null;
    const sorted = [...vitals].sort((a, b) => new Date(b.measurementDate || 0).getTime() - new Date(a.measurementDate || 0).getTime());
    return sorted[0];
  }, [vitals]);

  const news2: News2Result = useMemo(() => computeNews2({
    respiratoryRate: latestVitals?.respiratoryRate ?? null,
    spo2: latestVitals?.spo2 ?? null,
    systolic: latestVitals?.systolic ?? null,
    diastolic: latestVitals?.diastolic ?? null,
    pulse: latestVitals?.pulse ?? null,
    temperature: latestVitals?.temperature ?? null,
  }), [latestVitals]);

  const medicines = useMemo(() => {
    const rows: Array<{ name: string; detail: string; given: boolean }> = [];
    prescriptions.forEach((p: any) => {
      (p.medications || []).forEach((m: any) => {
        const name = m.medication || m.name || 'Medication';
        const task = nurseTasks.find((t: any) => t.taskType === 'MEDICATION' && (
          t.medicationDetails?.medicationName === name ||
          (t.description && String(t.description).includes(name))
        ));
        const parts = [m.dosage, m.frequency, m.duration ? `for ${m.duration}` : '', (m.route && m.route !== 'Oral') ? m.route : ''].filter(Boolean);
        rows.push({ name, detail: parts.join(' · '), given: task?.status === 'COMPLETED' });
      });
    });
    return rows;
  }, [prescriptions, nurseTasks]);

  const handleSyncAcuity = async () => {
    if (!admission) return;
    setSyncingAcuity(true);
    try {
      await ipdService.setAcuity(admission._id, news2ToAcuity(news2));
      toast({ title: 'Acuity updated', description: 'Admission acuity synced with the latest NEWS2 score.' });
      await load();
      onChanged();
    } catch (e: any) {
      toast({ title: 'Error', description: e?.response?.data?.message || 'Failed to update acuity', variant: 'destructive' });
    } finally {
      setSyncingAcuity(false);
    }
  };

  const handleAddNursingNote = async () => {
    if (!admission) return;
    if (!nursingData.trim() && !nursingAction.trim() && !nursingResponse.trim()) {
      toast({ title: 'Validation', description: 'Enter at least one DAR field.', variant: 'destructive' });
      return;
    }
    setSavingNote(true);
    try {
      await ipdService.addNursingNote(admission._id, {
        shift: nursingShift, data: nursingData, action: nursingAction, response: nursingResponse,
      });
      setNursingData(''); setNursingAction(''); setNursingResponse('');
      toast({ title: 'Saved', description: 'Nursing note added to the chart.' });
      await load();
    } catch (e: any) {
      toast({ title: 'Error', description: e?.response?.data?.message || 'Failed to add note', variant: 'destructive' });
    } finally {
      setSavingNote(false);
    }
  };

  const handleAddDoctorNote = async () => {
    if (!admission) return;
    if (!soapSubjective.trim() && !soapObjective.trim() && !soapAssessment.trim() && !soapPlan.trim()) {
      toast({ title: 'Validation', description: 'Enter at least one SOAP field.', variant: 'destructive' });
      return;
    }
    setSavingNote(true);
    try {
      await ipdService.addDoctorNote(admission._id, {
        subjective: soapSubjective, objective: soapObjective, assessment: soapAssessment, plan: soapPlan,
        acuity: news2ToAcuity(news2),
      });
      setSoapSubjective(''); setSoapObjective(''); setSoapAssessment(''); setSoapPlan('');
      toast({ title: 'Saved', description: 'Progress note added to the chart.' });
      await load();
      onChanged();
    } catch (e: any) {
      toast({ title: 'Error', description: e?.response?.data?.message || 'Failed to add note', variant: 'destructive' });
    } finally {
      setSavingNote(false);
    }
  };

  const fmt = (d?: string) => (d ? new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—');
  const patient = patientOf(admission);
  const invoice = admission && typeof admission.invoiceId === 'object' ? admission.invoiceId : null;
  const estimatedAccrued = (admission?.dailyBedRate || 0) * (admission?.losDays || 0);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-hidden flex flex-col p-0">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            {admission?.patientName || 'Patient'}
          </SheetTitle>
          <SheetDescription>
            {admission ? (
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span>{patient?.patientId ? `MRN ${patient.patientId}` : 'MRN —'}</span>
                <span>·</span>
                <span>{admission.wardName} · Room {admission.roomNumber} · Bed {admission.bedNumber}</span>
                <span>·</span>
                <span>LOS {admission.losDays ?? 0}d</span>
              </span>
            ) : 'Loading…'}
          </SheetDescription>
        </SheetHeader>

        {loading && !admission ? (
          <div className="flex-1 flex items-center justify-center text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading patient chart…
          </div>
        ) : admission ? (
          <Tabs defaultValue="overview" className="flex-1 flex flex-col min-h-0">
            <div className="px-4 pt-3">
              <TabsList className="grid grid-cols-5 w-full">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="vitals">Vitals</TabsTrigger>
                <TabsTrigger value="notes">Notes</TabsTrigger>
                <TabsTrigger value="meds">Meds</TabsTrigger>
                <TabsTrigger value="billing">Billing</TabsTrigger>
              </TabsList>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {/* OVERVIEW */}
              <TabsContent value="overview" className="mt-0 space-y-4">
                <div className="rounded-lg border p-3 flex items-center justify-between bg-slate-50">
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${ACUITY_STYLES[admission.acuity || 'stable'].badge}`}>
                      {ACUITY_STYLES[admission.acuity || 'stable'].label}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${news2.badgeClass}`}>
                      NEWS2 {news2.empty ? '—' : news2.total}
                    </span>
                  </div>
                  {isDoctorOrAdmin && !news2.empty && (
                    <Button size="sm" variant="outline" onClick={handleSyncAcuity} disabled={syncingAcuity}>
                      {syncingAcuity ? 'Syncing…' : 'Sync acuity to NEWS2'}
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Info label="Admitted" value={fmt(admission.admitDate)} icon={<Calendar className="h-4 w-4" />} />
                  <Info label="Length of stay" value={`${admission.losDays ?? 0} day(s)`} icon={<Activity className="h-4 w-4" />} />
                  <Info label="Bed class" value={(admission.bedType || 'general').replace('_', ' ')} icon={<Bed className="h-4 w-4" />} />
                  <Info label="Bed rate / day" value={`${admission.dailyBedRate || 0}`} icon={<FileText className="h-4 w-4" />} />
                  <Info label="Attending doctor" value={admission.admittingDoctorName || '—'} icon={<Stethoscope className="h-4 w-4" />} />
                  <Info label="Attending nurse" value={admission.attendingNurseName || '—'} icon={<User className="h-4 w-4" />} />
                  {patient?.gender && <Info label="Gender" value={patient.gender} />}
                  {patient?.contactNumber && <Info label="Contact" value={patient.contactNumber} />}
                </div>

                <div className="text-sm">
                  <p className="font-semibold text-slate-700 mb-1">Diagnosis</p>
                  <p className="text-slate-600 whitespace-pre-wrap">{admission.finalDiagnosis || admission.provisionalDiagnosis || '—'}</p>
                </div>

                <div className="text-sm">
                  <p className="font-semibold text-slate-700 mb-1">Admission notes</p>
                  <p className="text-slate-600 whitespace-pre-wrap">{admission.admissionNotes || '—'}</p>
                </div>

                {!!admission.transferHistory?.length && (
                  <div className="text-sm">
                    <p className="font-semibold text-slate-700 mb-2 flex items-center gap-1"><ArrowRightLeft className="h-4 w-4" /> Transfer history</p>
                    <ul className="space-y-2">
                      {[...admission.transferHistory].reverse().map((t, i) => (
                        <li key={i} className="border-l-2 border-slate-200 pl-3">
                          <p className="text-slate-700">
                            {t.fromWard} {t.fromRoom}/{t.fromBed} → {t.toWard} {t.toRoom}/{t.toBed}
                          </p>
                          <p className="text-xs text-slate-500">{fmt(t.transferredAt)} · {t.transferredByName || ''} {t.reason ? `· ${t.reason}` : ''}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t">
                  {isDoctorOrAdmin && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => onPrescribe(admission)}><Pill className="h-4 w-4 mr-1" /> Prescribe</Button>
                      <Button size="sm" variant="outline" onClick={() => onTransfer(admission)}><ArrowRightLeft className="h-4 w-4 mr-1" /> Transfer</Button>
                      <Button size="sm" variant="outline" onClick={() => onBedCharge(admission)}><FileText className="h-4 w-4 mr-1" /> Bed charge</Button>
                      <Button size="sm" variant="destructive" onClick={() => onDischarge(admission)}>Discharge</Button>
                    </>
                  )}
                  {user?.role === 'nurse' && (
                    <Button size="sm" variant="outline" onClick={() => onSendReport(admission)}><FileText className="h-4 w-4 mr-1" /> Report to doctor</Button>
                  )}
                </div>
              </TabsContent>

              {/* VITALS & NEWS2 */}
              <TabsContent value="vitals" className="mt-0 space-y-4">
                <div className={`rounded-lg border p-4 ${news2.panelClass}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className={`h-5 w-5 ${news2.total >= 5 ? 'text-red-600' : 'text-slate-500'}`} />
                      <span className="font-semibold text-slate-800">NEWS2 early-warning score</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${news2.badgeClass}`}>
                      {news2.empty ? 'No data' : news2.total}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{news2.empty ? 'Record vitals to compute NEWS2.' : news2.label}</p>
                  {news2.completeness === 'partial' && !news2.empty && (
                    <p className="text-xs text-amber-700 mt-1">Based on partial data (some parameters missing).</p>
                  )}
                  {!news2.empty && (
                    <table className="w-full text-xs mt-3 border-collapse">
                      <thead>
                        <tr className="text-left text-slate-500 border-b">
                          <th className="py-1">Parameter</th>
                          <th className="py-1">Value</th>
                          <th className="py-1 text-right">Score</th>
                        </tr>
                      </thead>
                      <tbody>
                        {news2.breakdown.map((b, i) => (
                          <tr key={i} className="border-b border-slate-100">
                            <td className="py-1 text-slate-700">{b.parameter}</td>
                            <td className="py-1 text-slate-600">{b.value}</td>
                            <td className={`py-1 text-right font-semibold ${b.score >= 3 ? 'text-red-600' : b.score > 0 ? 'text-amber-600' : 'text-slate-500'}`}>{b.score}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-semibold text-slate-700 flex items-center gap-1"><Heart className="h-4 w-4" /> Vitals history</p>
                    {canRecordVitals && (
                      <Button size="sm" variant="outline" onClick={() => onRecordVitals(admission)}>
                        <Activity className="h-4 w-4 mr-1" /> Record vitals
                      </Button>
                    )}
                  </div>
                  {vitals.length === 0 ? (
                    <p className="text-sm text-slate-500">No vitals recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="border-b bg-slate-50 text-left">
                            <th className="p-2 whitespace-nowrap">Date / time</th>
                            <th className="p-2">BP</th>
                            <th className="p-2">Temp</th>
                            <th className="p-2">Pulse</th>
                            <th className="p-2">SpO₂</th>
                            <th className="p-2">RR</th>
                            <th className="p-2">By</th>
                          </tr>
                        </thead>
                        <tbody>
                          {vitals.slice(0, 20).map((v: any, i: number) => (
                            <tr key={i} className="border-b border-slate-100">
                              <td className="p-2 whitespace-nowrap">{v.measurementDate ? new Date(v.measurementDate).toLocaleString() : '—'}</td>
                              <td className="p-2">{v.systolic != null && v.diastolic != null ? `${v.systolic}/${v.diastolic}` : '—'}</td>
                              <td className="p-2">{v.temperature != null ? `${v.temperature}°C` : '—'}</td>
                              <td className="p-2">{v.pulse ?? '—'}</td>
                              <td className="p-2">{v.spo2 != null ? `${v.spo2}%` : '—'}</td>
                              <td className="p-2">{v.respiratoryRate ?? '—'}</td>
                              <td className="p-2">{v.measuredByName || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </TabsContent>

              {/* NOTES */}
              <TabsContent value="notes" className="mt-0 space-y-6">
                {canWriteNotes && (
                  <div className="rounded-lg border p-3 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-800 flex items-center gap-1"><ClipboardList className="h-4 w-4" /> Add nursing note (DAR)</p>
                      <Select value={nursingShift} onValueChange={setNursingShift}>
                        <SelectTrigger className="w-[150px] h-8"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {SHIFTS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    {DAR_FIELDS.map((f) => {
                      const value = f.key === 'data' ? nursingData : f.key === 'action' ? nursingAction : nursingResponse;
                      const setter = f.key === 'data' ? setNursingData : f.key === 'action' ? setNursingAction : setNursingResponse;
                      return (
                        <div key={f.key} className="space-y-1.5">
                          <Label className="text-xs font-semibold text-slate-500">{f.label}</Label>
                          <div className="flex flex-wrap gap-1.5">
                            {DAR_SUGGESTIONS[f.key].map((phrase) => (
                              <button
                                type="button"
                                key={phrase}
                                onClick={() => appendDarPhrase(value, setter, phrase)}
                                className="px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 text-[11px] text-slate-600 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700 transition-colors"
                              >
                                {phrase}
                              </button>
                            ))}
                          </div>
                          <Textarea placeholder={f.placeholder} value={value} onChange={(e) => setter(e.target.value)} rows={2} />
                        </div>
                      );
                    })}

                    <div className="flex justify-end">
                      <Button size="sm" onClick={handleAddNursingNote} disabled={savingNote}>
                        <Plus className="h-4 w-4 mr-1" /> {savingNote ? 'Saving…' : 'Save nursing note'}
                      </Button>
                    </div>
                  </div>
                )}

                {isDoctorOrAdmin && (
                  <div className="rounded-lg border p-3 space-y-3">
                    <p className="font-semibold text-slate-800 flex items-center gap-1"><Stethoscope className="h-4 w-4" /> Add progress note (SOAP)</p>
                    <Textarea placeholder="Subjective — what the patient reports…" value={soapSubjective} onChange={(e) => setSoapSubjective(e.target.value)} rows={2} />
                    <Textarea placeholder="Objective — exam findings, vitals, results…" value={soapObjective} onChange={(e) => setSoapObjective(e.target.value)} rows={2} />
                    <Textarea placeholder="Assessment — clinical impression…" value={soapAssessment} onChange={(e) => setSoapAssessment(e.target.value)} rows={2} />
                    <Textarea placeholder="Plan — investigations, treatment, review…" value={soapPlan} onChange={(e) => setSoapPlan(e.target.value)} rows={2} />
                    <div className="flex justify-end">
                      <Button size="sm" onClick={handleAddDoctorNote} disabled={savingNote}>
                        <Plus className="h-4 w-4 mr-1" /> {savingNote ? 'Saving…' : 'Save progress note'}
                      </Button>
                    </div>
                  </div>
                )}

                <NoteList
                  title="Nursing notes"
                  notes={(admission.nursingNotes || []) as NursingNote[]}
                  render={(n) => (
                    <>
                      <p className="text-xs font-semibold uppercase text-slate-500">{n.shift} shift · {fmt(n.recordedAt)} · {n.recordedByName || ''}</p>
                      {n.data && <p className="text-slate-700"><span className="font-medium">D:</span> {n.data}</p>}
                      {n.action && <p className="text-slate-700"><span className="font-medium">A:</span> {n.action}</p>}
                      {n.response && <p className="text-slate-700"><span className="font-medium">R:</span> {n.response}</p>}
                    </>
                  )}
                  empty="No nursing notes recorded."
                />

                <NoteList
                  title="Doctor progress notes"
                  notes={(admission.doctorNotes || []) as DoctorNote[]}
                  render={(n) => (
                    <>
                      <p className="text-xs font-semibold uppercase text-slate-500">{fmt(n.recordedAt)} · {n.recordedByName || ''}</p>
                      {n.subjective && <p className="text-slate-700"><span className="font-medium">S:</span> {n.subjective}</p>}
                      {n.objective && <p className="text-slate-700"><span className="font-medium">O:</span> {n.objective}</p>}
                      {n.assessment && <p className="text-slate-700"><span className="font-medium">A:</span> {n.assessment}</p>}
                      {n.plan && <p className="text-slate-700"><span className="font-medium">P:</span> {n.plan}</p>}
                    </>
                  )}
                  empty="No progress notes recorded."
                />
              </TabsContent>

              {/* MEDICATIONS */}
              <TabsContent value="meds" className="mt-0">
                {medicines.length === 0 ? (
                  <p className="text-sm text-slate-500">No prescribed medications on file.</p>
                ) : (
                  <ul className="space-y-2">
                    {medicines.map((m, i) => (
                      <li key={i} className="flex items-start justify-between gap-2 text-sm py-2 border-b border-slate-100 last:border-0">
                        <div>
                          <span className="font-medium text-slate-800">{m.name}</span>
                          {m.detail && <span className="text-slate-600"> — {m.detail}</span>}
                        </div>
                        {m.given
                          ? <span className="flex items-center gap-1 text-green-600 shrink-0"><CheckCircle2 className="h-4 w-4" /> Given</span>
                          : <span className="text-amber-600 shrink-0">Pending</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>

              {/* BILLING */}
              <TabsContent value="billing" className="mt-0 space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-slate-500">Invoice total</p>
                    <p className="text-lg font-bold text-slate-800">{invoice?.total ?? 0}</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-slate-500">Paid</p>
                    <p className="text-lg font-bold text-emerald-600">{invoice?.amountPaid ?? 0}</p>
                  </div>
                  <div className="rounded-lg border p-3">
                    <p className="text-xs text-slate-500">Balance</p>
                    <p className="text-lg font-bold text-red-600">{invoice?.balance ?? 0}</p>
                  </div>
                </div>

                <div className="rounded-lg border p-3 text-sm">
                  <p className="font-semibold text-slate-700 mb-1">Accrued bed charge (estimate)</p>
                  <p className="text-slate-600">
                    {admission.losDays ?? 0} day(s) × {admission.dailyBedRate || 0} = <span className="font-semibold">{estimatedAccrued}</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Bed charges are posted to the invoice via “Bed charge”.</p>
                </div>

                {isDoctorOrAdmin && (
                  <Button size="sm" onClick={() => onBedCharge(admission)}>
                    <FileText className="h-4 w-4 mr-1" /> Add bed charge to invoice
                  </Button>
                )}

                {invoice?.invoiceNumber && (
                  <p className="text-xs text-slate-500">Invoice {invoice.invoiceNumber} · status {invoice.status || '—'}</p>
                )}
              </TabsContent>
            </div>
          </Tabs>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500">Admission not found.</div>
        )}
      </SheetContent>
    </Sheet>
  );
};

const Info: React.FC<{ label: string; value: string; icon?: React.ReactNode }> = ({ label, value, icon }) => (
  <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-2">
    <p className="text-xs text-slate-500 flex items-center gap-1">{icon}{label}</p>
    <p className="text-slate-800 font-medium capitalize break-words">{value}</p>
  </div>
);

const NoteList = <T,>({ title, notes, render, empty }: { title: string; notes: T[]; render: (n: T) => React.ReactNode; empty: string }) => (
  <div>
    <p className="font-semibold text-slate-700 mb-2">{title}</p>
    {notes.length === 0 ? (
      <p className="text-sm text-slate-500">{empty}</p>
    ) : (
      <ul className="space-y-3">
        {[...notes].reverse().map((n, i) => (
          <li key={i} className="border-l-2 border-slate-200 pl-3 space-y-0.5 text-sm">{render(n)}</li>
        ))}
      </ul>
    )}
  </div>
);

export default IPDPatientDrawer;
