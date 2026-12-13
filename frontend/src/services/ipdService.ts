import api from './api';

export type IpdAcuity = 'stable' | 'watch' | 'critical';
export type BedClass = 'general' | 'semi_private' | 'private' | 'icu' | 'isolation' | 'pediatric' | 'maternity';
export type BedAvailability = 'available' | 'cleaning' | 'maintenance';

export interface NursingNote {
  _id?: string;
  shift: 'morning' | 'evening' | 'night';
  data: string;
  action: string;
  response: string;
  recordedByName?: string;
  recordedAt: string;
}

export interface DoctorNote {
  _id?: string;
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  recordedByName?: string;
  recordedAt: string;
}

export interface TransferRecord {
  _id?: string;
  fromWard: string;
  fromRoom: string;
  fromBed: string;
  toWard: string;
  toRoom: string;
  toBed: string;
  reason?: string;
  transferredByName?: string;
  transferredAt: string;
}

export interface DischargeSummary {
  diagnosis?: string;
  hospitalCourse?: string;
  conditionOnDischarge?: string;
  medications?: string;
  followUp?: string;
  diet?: string;
  activity?: string;
  generatedByName?: string;
  generatedAt?: string;
}

export interface IPDAdmission {
  _id: string;
  patientId: { _id: string; firstName?: string; lastName?: string; patientId?: string; dateOfBirth?: string; gender?: string; contactNumber?: string } | string;
  patientName: string;
  wardName: string;
  wardType?: string;
  roomNumber: string;
  bedNumber: string;
  bedType?: BedClass;
  dailyBedRate?: number;
  admitDate: string;
  dischargeDate?: string;
  admittingDoctorId: { _id: string; firstName?: string; lastName?: string } | string;
  admittingDoctorName?: string;
  attendingNurseName?: string;
  provisionalDiagnosis?: string;
  finalDiagnosis?: string;
  acuity?: IpdAcuity;
  status: 'active' | 'discharged';
  admissionNotes?: string;
  dischargeNotes?: string;
  dischargeType?: 'routine' | 'transfer' | 'referral' | 'ama' | 'expired';
  nursingNotes?: NursingNote[];
  doctorNotes?: DoctorNote[];
  transferHistory?: TransferRecord[];
  dischargeSummary?: DischargeSummary;
  invoiceId?: string | { _id?: string; invoiceNumber?: string; total?: number; balance?: number; amountPaid?: number; status?: string };
  losDays?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface IPDPatient {
  _id: string;
  firstName: string;
  lastName: string;
  patientId?: string;
  status: string;
  roomNumber?: string;
  assignedDoctorId?: { firstName?: string; lastName?: string };
  assignedNurseId?: { firstName?: string; lastName?: string };
  admission?: {
    wardName: string;
    roomNumber: string;
    bedNumber: string;
    admitDate: string;
    admissionId: string;
    acuity?: IpdAcuity;
    losDays?: number;
  } | null;
}

export interface WardBed {
  _id: string;
  wardName: string;
  roomNumber: string;
  bedNumber: string;
  bedType: BedClass;
  dailyRate: number;
  status: BedAvailability;
  notes?: string;
}

export interface BedBoardEntry extends WardBed {
  occupied: boolean;
  admissionId: string | null;
  patientName: string | null;
  acuity: IpdAcuity | null;
  admitDate: string | null;
  admittingDoctorName: string | null;
  losDays: number;
}

export interface IpdCensus {
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  cleaningBeds: number;
  maintenanceBeds: number;
  occupancyRate: number;
  admissionsToday: number;
  dischargesToday: number;
  averageLengthOfStay: number;
  criticalCount: number;
  watchCount: number;
}

export interface AdmitPayload {
  patientId: string;
  wardName?: string;
  wardType?: string;
  roomNumber: string;
  bedNumber: string;
  bedType?: BedClass;
  dailyBedRate?: number;
  admissionNotes?: string;
  provisionalDiagnosis?: string;
  attendingNurseId?: string;
  acuity?: IpdAcuity;
}

export const ipdService = {
  async getAdmissions(status?: 'active' | 'discharged') {
    const params = status ? `?status=${status}` : '';
    const res = await api.get<{ success: boolean; data: IPDAdmission[] }>(`/api/ipd/admissions${params}`);
    return res.data.data || [];
  },

  async getPatients() {
    const res = await api.get<{ success: boolean; data: IPDPatient[] }>('/api/ipd/patients');
    return res.data.data || [];
  },

  async getAdmission(id: string) {
    const res = await api.get<{ success: boolean; data: IPDAdmission }>(`/api/ipd/admissions/${id}`);
    return res.data.data;
  },

  async admitPatient(body: AdmitPayload) {
    const res = await api.post<{ success: boolean; data: IPDAdmission }>('/api/ipd/admit', body);
    return res.data.data;
  },

  async dischargeAdmission(admissionId: string, dischargeNotes?: string, dischargeType?: string) {
    const res = await api.patch<{ success: boolean; data: IPDAdmission }>(
      `/api/ipd/admissions/${admissionId}/discharge`,
      { dischargeNotes, dischargeType }
    );
    return res.data.data;
  },

  async transferAdmission(admissionId: string, body: { wardName?: string; roomNumber: string; bedNumber: string; reason?: string }) {
    const res = await api.post<{ success: boolean; data: IPDAdmission }>(
      `/api/ipd/admissions/${admissionId}/transfer`,
      body
    );
    return res.data.data;
  },

  async addNursingNote(admissionId: string, note: { shift: string; data?: string; action?: string; response?: string }) {
    const res = await api.post<{ success: boolean; data: NursingNote[] }>(
      `/api/ipd/admissions/${admissionId}/nursing-notes`,
      note
    );
    return res.data.data;
  },

  async addDoctorNote(admissionId: string, note: { subjective?: string; objective?: string; assessment?: string; plan?: string; acuity?: IpdAcuity }) {
    const res = await api.post<{ success: boolean; data: DoctorNote[] }>(
      `/api/ipd/admissions/${admissionId}/doctor-notes`,
      note
    );
    return res.data.data;
  },

  async setAcuity(admissionId: string, acuity: IpdAcuity) {
    const res = await api.post<{ success: boolean; data: IPDAdmission }>(
      `/api/ipd/admissions/${admissionId}/acuity`,
      { acuity }
    );
    return res.data.data;
  },

  async saveDischargeSummary(admissionId: string, summary: DischargeSummary) {
    const res = await api.post<{ success: boolean; data: DischargeSummary }>(
      `/api/ipd/admissions/${admissionId}/discharge-summary`,
      summary
    );
    return res.data.data;
  },

  async addBedCharge(admissionId: string, days: number, unitPrice: number, description?: string) {
    const res = await api.post<{ success: boolean; data: { invoiceId: string; item: unknown; total: number } }>(
      `/api/ipd/admissions/${admissionId}/bed-charge`,
      { days, unitPrice, description }
    );
    return res.data.data;
  },

  async orderVitals(admissionId: string) {
    const res = await api.post<{ success: boolean; data: unknown }>(
      `/api/ipd/admissions/${admissionId}/order-vitals`
    );
    return res.data.data;
  },

  async getBeds() {
    const res = await api.get<{ success: boolean; data: BedBoardEntry[] }>('/api/ipd/beds');
    return res.data.data || [];
  },

  async createBeds(beds: Array<Partial<WardBed> & { wardName: string; roomNumber: string; bedNumber: string }>) {
    const res = await api.post<{ success: boolean; data: WardBed[] }>('/api/ipd/beds', { beds });
    return res.data.data || [];
  },

  async updateBed(id: string, patch: Partial<WardBed>) {
    const res = await api.patch<{ success: boolean; data: WardBed }>(`/api/ipd/beds/${id}`, patch);
    return res.data.data;
  },

  async deleteBed(id: string) {
    const res = await api.delete<{ success: boolean; data: WardBed }>(`/api/ipd/beds/${id}`);
    return res.data.data;
  },

  async getCensus() {
    const res = await api.get<{ success: boolean; data: IpdCensus }>('/api/ipd/census');
    return res.data.data;
  },

  async sendReportToDoctor(admissionId: string, reportText: string) {
    const res = await api.post<{ success: boolean; data: { notificationId: string }; message: string }>(
      `/api/ipd/admissions/${admissionId}/send-report`,
      { reportText }
    );
    return res.data;
  },
};
