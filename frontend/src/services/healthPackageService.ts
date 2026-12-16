import api from './api';

export type PackageCategory =
  | 'General'
  | 'Chronic Care'
  | 'Maternity'
  | 'Wellness'
  | 'Executive'
  | 'Pediatric'
  | 'Surgical'
  | 'Other';

export interface CatalogServiceRef {
  serviceId?: string;
  name: string;
  category?: string;
  type?: string;
  price?: number;
}

export interface HealthPackage {
  _id?: string;
  id?: string;
  name: string;
  description?: string;
  category?: PackageCategory;
  tags?: string[];
  total_visits: number;
  validity_days: number;
  price: number;
  services: string[];
  catalog_services?: CatalogServiceRef[];
  family_shared?: boolean;
  max_members?: number;
  is_active?: boolean;
}

export interface PackageMember {
  _id?: string;
  patientId?: string | { _id?: string; firstName?: string; lastName?: string; patientId?: string };
  name: string;
  mrn?: string;
  relationship?: string;
  visits_used: number;
}

export interface PatientPackage {
  _id?: string;
  id?: string;
  patient_id: string;
  package_id: HealthPackage | string;
  purchased_date: string;
  expiry_date: string;
  total_visits: number;
  visits_used: number;
  visits_remaining: number;
  status: 'active' | 'completed' | 'expired' | 'cancelled' | 'frozen';
  payment_status: 'paid' | 'partial' | 'pending';
  amount_paid: number;
  balance_due: number;
  family_shared?: boolean;
  members?: PackageMember[];
  frozen?: boolean;
  frozen_at?: string;
  frozen_days?: number;
  renewal_count?: number;
  last_renewed_at?: string;
  cancelled_at?: string;
  cancellation_reason?: string;
  refund_amount?: number;
}

export interface PackageVisit {
  _id?: string;
  id?: string;
  patient_package_id: string;
  patient_id: string;
  member_patient_id?: string;
  member_name?: string;
  visit_date: string;
  visit_number: number;
  attended_by: any;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  blood_sugar_fasting?: number;
  blood_sugar_random?: number;
  weight_kg?: number;
  bmi?: number;
  diagnosis_notes?: string;
  medications_given: string[];
  lab_results: string[];
  next_visit_due_date?: string;
  next_visit_notes?: string;
  payment_collected: number;
  needs_consultation?: boolean;
  needs_vitals?: boolean;
  needs_lab?: boolean;
  lab_services_ordered?: string[];
}

export interface PackageUtilization {
  _id: string;
  name: string;
  totalAssigned: number;
  totalVisitsAllocated: number;
  totalVisitsConsumed: number;
  activeCount: number;
  completedCount: number;
  expiredCount: number;
  utilizationRate: number;
}

export interface VitalsTrendPoint {
  visit_number: string;
  date: string;
  systolic: number | null;
  diastolic: number | null;
  sugar_fasting: number | null;
  sugar_random: number | null;
  weight: number | null;
  bmi: number | null;
}

export interface PackageFollowUp {
  patient_package_id: string;
  patient_id: string;
  patientName: string;
  mrn?: string;
  contactNumber?: string;
  packageName: string;
  next_visit_due_date: string;
  next_visit_notes?: string;
  visit_number?: number;
  visits_remaining?: number;
  frozen?: boolean;
  daysUntil: number;
  isOverdue: boolean;
  isDueToday: boolean;
}

export interface PackageAnalytics {
  revenue: {
    totalCollected: number;
    totalOutstanding: number;
    totalSubscriptions: number;
  };
  visits: {
    allocated: number;
    consumed: number;
    utilizationRate: number;
  };
  statusCounts: {
    active: number;
    completed: number;
    expired: number;
    cancelled: number;
    frozen: number;
  };
  expiringSoon: number;
  topPackages: Array<{
    _id: string;
    name: string;
    subscribers: number;
    visitsConsumed: number;
    collected: number;
  }>;
  monthlyVisits: Array<{ label: string; visits: number }>;
  monthlyRevenue: Array<{ label: string; invoiced: number; collected: number }>;
}

const healthPackageService = {
  // Catalog templates
  createPackage: async (packageData: Omit<HealthPackage, 'id' | '_id'>): Promise<HealthPackage> => {
    const response = await api.post<{ success: boolean; data: HealthPackage }>('/api/packages', packageData);
    return response.data.data;
  },

  getPackages: async (): Promise<HealthPackage[]> => {
    const response = await api.get<{ success: boolean; data: HealthPackage[] }>('/api/packages');
    return response.data.data;
  },

  updatePackage: async (id: string, packageData: Partial<HealthPackage>): Promise<HealthPackage> => {
    const response = await api.put<{ success: boolean; data: HealthPackage }>(`/api/packages/${id}`, packageData);
    return response.data.data;
  },

  // Subscriptions
  assignPackage: async (patientId: string, assignData: { package_id: string; start_date?: string; amount_paid: number }): Promise<PatientPackage> => {
    const response = await api.post<{ success: boolean; data: PatientPackage }>(`/api/patients/${patientId}/packages`, assignData);
    return response.data.data;
  },

  getPatientPackages: async (patientId: string): Promise<PatientPackage[]> => {
    const response = await api.get<{ success: boolean; data: PatientPackage[] }>(`/api/patients/${patientId}/packages`);
    return response.data.data;
  },

  getAllPatientPackages: async (): Promise<PatientPackage[]> => {
    const response = await api.get<{ success: boolean; data: PatientPackage[] }>('/api/patient-packages');
    return response.data.data;
  },

  getPatientPackageDetails: async (patientId: string, pkgId: string): Promise<{ package: PatientPackage; visits: PackageVisit[] }> => {
    const response = await api.get<{ success: boolean; data: { package: PatientPackage; visits: PackageVisit[] } }>(`/api/patients/${patientId}/packages/${pkgId}`);
    return response.data.data;
  },

  // Visits
  recordVisit: async (patientPackageId: string, visitData: Partial<PackageVisit> & { bypassSameDayWarning?: boolean; assignedNurseId?: string; assignedDoctorId?: string }): Promise<{ success: boolean; message: string; vitalsWarning?: string; data: PackageVisit }> => {
    const response = await api.post<{ success: boolean; message: string; vitalsWarning?: string; data: PackageVisit }>(`/api/patient-packages/${patientPackageId}/visits`, visitData);
    return response.data;
  },

  getVisits: async (patientPackageId: string): Promise<PackageVisit[]> => {
    const response = await api.get<{ success: boolean; data: PackageVisit[] }>(`/api/patient-packages/${patientPackageId}/visits`);
    return response.data.data;
  },

  updateVisit: async (patientPackageId: string, visitId: string, visitData: Partial<PackageVisit>): Promise<PackageVisit> => {
    const response = await api.put<{ success: boolean; data: PackageVisit }>(`/api/patient-packages/${patientPackageId}/visits/${visitId}`, visitData);
    return response.data.data;
  },

  // Lifecycle: renew / freeze / cancel / transfer
  renewPackage: async (id: string, payload: { extra_visits?: number; extra_validity_days?: number; renewal_fee?: number; amount_paid?: number; note?: string }): Promise<PatientPackage> => {
    const response = await api.post<{ success: boolean; message: string; data: PatientPackage }>(`/api/patient-packages/${id}/renew`, payload);
    return response.data.data;
  },

  freezePackage: async (id: string): Promise<PatientPackage> => {
    const response = await api.post<{ success: boolean; message: string; data: PatientPackage }>(`/api/patient-packages/${id}/freeze`);
    return response.data.data;
  },

  unfreezePackage: async (id: string): Promise<PatientPackage> => {
    const response = await api.post<{ success: boolean; message: string; data: PatientPackage }>(`/api/patient-packages/${id}/unfreeze`);
    return response.data.data;
  },

  cancelPackage: async (id: string, payload: { reason?: string; refund_amount?: number }): Promise<PatientPackage> => {
    const response = await api.post<{ success: boolean; message: string; data: PatientPackage }>(`/api/patient-packages/${id}/cancel`, payload);
    return response.data.data;
  },

  transferPackage: async (id: string, payload: { new_patient_id: string; note?: string }): Promise<any> => {
    const response = await api.post<{ success: boolean; message: string; data: any }>(`/api/patient-packages/${id}/transfer`, payload);
    return response.data;
  },

  // Family members
  addMember: async (id: string, payload: { patient_id: string; relationship?: string }): Promise<PatientPackage> => {
    const response = await api.post<{ success: boolean; message: string; data: PatientPackage }>(`/api/patient-packages/${id}/members`, payload);
    return response.data.data;
  },

  removeMember: async (id: string, memberId: string): Promise<PatientPackage> => {
    const response = await api.delete<{ success: boolean; message: string; data: PatientPackage }>(`/api/patient-packages/${id}/members/${memberId}`);
    return response.data.data;
  },

  // Reports
  getPackageUtilizationReport: async (): Promise<PackageUtilization[]> => {
    const response = await api.get<{ success: boolean; data: PackageUtilization[] }>('/api/reports/packages/utilization');
    return response.data.data;
  },

  getPackageFollowUps: async (): Promise<PackageFollowUp[]> => {
    const response = await api.get<{ success: boolean; data: PackageFollowUp[] }>('/api/reports/packages/follow-ups');
    return response.data.data;
  },

  getPackageAnalytics: async (): Promise<PackageAnalytics> => {
    const response = await api.get<{ success: boolean; data: PackageAnalytics }>('/api/reports/packages/analytics');
    return response.data.data;
  },

  getPatientVitalsTrendReport: async (patientId: string, patientPackageId?: string): Promise<VitalsTrendPoint[]> => {
    const params = patientPackageId ? { patient_package_id: patientPackageId } : {};
    const response = await api.get<{ success: boolean; data: VitalsTrendPoint[] }>(`/api/reports/patients/${patientId}/vitals`, { params });
    return response.data.data;
  }
};

export default healthPackageService;
