import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Calendar, Clock, User, Search, FileText, CheckCircle2, ClipboardList, Layers, AlertCircle, Thermometer, Activity, Plus, CalendarClock, Pencil, AlertTriangle, Loader2, X } from 'lucide-react';
import { toast } from 'react-hot-toast';
import WoundCareSchedule from '../../components/WoundCareSchedule';
import EarIrrigationAssessment from '../../components/EarIrrigationAssessment';
import { API_BASE_URL } from '../../config';
import apiService from '../../services/apiService';

interface Procedure {
  _id: string;
  patientId: {
    _id: string;
    firstName: string;
    lastName: string;
    patientId?: string;
    dateOfBirth?: string;
  };
  patientName: string;
  procedureType: string;
  procedureName: string;
  previousVisitId?: string;
  description: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  scheduledTime: string;
  completedTime?: string;
  cancellationReason?: string;
  duration: number;
  location: string;
  roomNumber?: string;
  bedNumber?: string;
  instructions?: string;
  preProcedureNotes?: string;
  postProcedureNotes?: string;
  complications?: string;
  assignedNurseName: string;
  amount?: number;
  currency?: string;
  billingStatus?: 'pending' | 'paid' | 'cancelled';
  // Enhanced wound care fields
  woundDetails?: {
    woundType: string;
    woundLocation: string;
    woundSize?: {
      length: number;
      width: number;
      depth: number;
    };
    woundStage: string;
    woundCharacteristics: {
      tissueType: string;
      exudateType: string;
      exudateAmount: string;
      odor: string;
    };
    woundAge: string;
    riskFactors: string[];
  };
  woundCareSupplies?: {
    primaryDressing: string;
    secondaryDressing: string;
    cleansingSolution: string;
    additionalSupplies: Array<{
      item: string;
      quantity: number;
      unit: string;
    }>;
  };
  woundAssessment?: {
    painLevel: number;
    temperature?: number;
    surroundingSkin: string;
    woundBed: string;
    infectionSigns: string[];
  };
  treatmentPlan?: {
    frequency: string;
    duration: number;
    specialInstructions?: string;
    followUpSchedule: string;
  };
  // Enhanced ear irrigation fields
  earIrrigationDetails?: {
    earType: string;
    earSide: string;
    earCondition: string;
    earAnatomy: {
      externalCanal: string;
      tympanicMembrane: string;
      discharge: string;
    };
    contraindications: string[];
  };
  earIrrigationAssessment?: {
    painLevel: number;
    hearingLevel: string;
    earCanalCondition: string;
    irrigationTolerance: string;
    complications: string[];
    patientComfort: string;
  };
  earIrrigationSupplies?: {
    irrigationSolution: string;
    irrigationTemperature: string;
    syringeType: string;
    additionalSupplies: string[];
    protectiveEquipment: string[];
  };
  earIrrigationPlan?: {
    irrigationMethod: string;
    pressureLevel: string;
    duration: number;
    frequency: string;
    followUpRequired: boolean;
    followUpInstructions?: string;
    patientEducation: string;
  };
}

const Procedures: React.FC = () => {
  const { user, getToken } = useAuth();
  const [procedures, setProcedures] = useState<Procedure[]>([]);

  // Group procedures by main procedure and sessions
  const groupProcedures = (procedures: Procedure[]) => {
    const grouped: { [key: string]: { main: Procedure; sessions: Procedure[]; } } = {};
    const standalone: Procedure[] = [];

    const byId = new Map(procedures.map(p => [p._id, p]));
    const parentIds = new Set(
      procedures
        .filter(p => p.previousVisitId)
        .map(p => p.previousVisitId!.toString())
    );

    procedures.forEach(procedure => {
      if (procedure.procedureName.includes('Session') && procedure.previousVisitId) {
        const mainId = procedure.previousVisitId.toString();
        if (!grouped[mainId]) {
          const mainProcedure = byId.get(mainId);
          if (mainProcedure) {
            grouped[mainId] = { main: mainProcedure, sessions: [] };
          }
        }
        if (grouped[mainId]) {
          grouped[mainId].sessions.push(procedure);
        }
      } else {
        if (parentIds.has(procedure._id)) {
          if (!grouped[procedure._id]) {
            grouped[procedure._id] = { main: procedure, sessions: [] };
          }
        } else {
          standalone.push(procedure);
        }
      }
    });

    // Sort sessions by session number
    Object.values(grouped).forEach(group => {
      group.sessions.sort((a, b) => {
        const aNum = parseInt(a.procedureName.match(/Session (\d+)/)?.[1] || '0');
        const bNum = parseInt(b.procedureName.match(/Session (\d+)/)?.[1] || '0');
        return aNum - bNum;
      });
    });

    return { grouped, standalone };
  };

  // Toggle expansion of procedure sessions
  const toggleProcedureExpansion = (procedureId: string) => {
    setExpandedProcedures(prev => {
      const newSet = new Set(prev);
      if (newSet.has(procedureId)) {
        newSet.delete(procedureId);
      } else {
        newSet.add(procedureId);
      }
      return newSet;
    });
  };

  // Safe Date / Time parsing helper to prevent UI crashes on invalid date values
  const safeFormatDate = (dateVal: any, timeOnly = false) => {
    if (!dateVal) return 'N/A';
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return 'N/A';
    if (timeOnly) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString();
  };

  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedProcedure, setSelectedProcedure] = useState<Procedure | null>(null);
  const [filter, setFilter] = useState('all');
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showWoundAssessmentModal, setShowWoundAssessmentModal] = useState(false);
  const [showVisitHistoryModal, setShowVisitHistoryModal] = useState(false);
  const [visitHistory, setVisitHistory] = useState<any[]>([]);
  const [progressData, setProgressData] = useState<any>({});
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [completionData, setCompletionData] = useState({
    postProcedureNotes: '',
    complications: '',
    amount: 0
  });
  const [expandedProcedures, setExpandedProcedures] = useState<Set<string>>(new Set());
  const [photoUploading, setPhotoUploading] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [woundAssessmentData, setWoundAssessmentData] = useState({
    patientName: '',
    woundType: 'acute_wound',
    woundLocation: '',
    woundSize: { length: 0, width: 0, depth: 0 },
    woundStage: 'stage_1',
    tissueType: 'granulation',
    exudateType: 'serous',
    exudateAmount: 'minimal',
    odor: 'none',
    woundAge: 'acute',
    riskFactors: [] as string[],
    painLevel: 0,
    temperature: 37,
    surroundingSkin: 'normal',
    woundBed: 'clean',
    infectionSigns: [] as string[],
    primaryDressing: 'gauze',
    secondaryDressing: 'gauze_roll',
    cleansingSolution: 'normal_saline',
    frequency: 'daily',
    duration: 0,
    specialInstructions: '',
    photoUrl: ''
  });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size exceeds 5MB limit');
      return;
    }

    try {
      setPhotoUploading(true);
      const token = getToken();
      if (!token) {
        throw new Error('No authentication token found');
      }

      const uploadFormData = new FormData();
      uploadFormData.append('photo', file);

      const response = await fetch(`${API_BASE_URL}/api/procedures/upload-photo`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: uploadFormData
      });

      if (response.ok) {
        const data = await response.json();
        setWoundAssessmentData(prev => ({
          ...prev,
          photoUrl: data.photoUrl
        }));
        toast.success('Wound photo uploaded successfully');
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to upload photo');
      }
    } catch (error: any) {
      console.error('Photo upload error:', error);
      toast.error(`Photo upload failed: ${error.message}`);
    } finally {
      setPhotoUploading(false);
    }
  };

  const [showEarIrrigationAssessment, setShowEarIrrigationAssessment] = useState(false);
  const [selectedEarIrrigationProcedure, setSelectedEarIrrigationProcedure] = useState<Procedure | null>(null);

  const [formData, setFormData] = useState({
    patientId: '',
    procedureType: '',
    procedureName: '',
    description: '',
    priority: 'normal',
    scheduledTime: '',
    duration: '', // Let user specify duration
    location: 'Ward',
    roomNumber: '',
    bedNumber: '',
    instructions: '',
    preProcedureNotes: ''
  });

  // Searchable patient picker for the New Procedure form
  const [patientQuery, setPatientQuery] = useState('');
  const [patientOptions, setPatientOptions] = useState<any[]>([]);
  const [patientSearching, setPatientSearching] = useState(false);
  const [pickedPatient, setPickedPatient] = useState<any | null>(null);

  // Reschedule / edit procedure
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [savingReschedule, setSavingReschedule] = useState(false);
  const [rescheduleData, setRescheduleData] = useState({
    scheduledTime: '',
    duration: '',
    priority: 'normal',
    location: '',
    roomNumber: '',
    instructions: '',
    procedureName: '',
    description: ''
  });

  // Cancel procedure with a reason
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Procedure | null>(null);

  useEffect(() => {
    fetchProcedures();
  }, []);

  // Close the image lightbox on Escape
  useEffect(() => {
    if (!lightboxImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxImage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxImage]);

  // Convert an ISO date into the value shape a datetime-local input expects
  const toLocalInput = (dateVal: string) => {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  // Debounced patient lookup backed by the quick-load endpoint
  const patientSearchTimer = useRef<number | null>(null);

  const runPatientSearch = async (term: string) => {
    try {
      setPatientSearching(true);
      const token = getToken();
      const res = await fetch(
        `${API_BASE_URL}/api/patients/quick-load?search=${encodeURIComponent(term)}&limit=20&includeCompleted=true`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      const data = await res.json();
      setPatientOptions(data?.patients || data?.data || []);
    } catch (error) {
      console.error('Patient search failed:', error);
      setPatientOptions([]);
    } finally {
      setPatientSearching(false);
    }
  };

  const searchPatients = (q: string) => {
    setPatientQuery(q);
    setPickedPatient(null);
    setFormData(prev => ({ ...prev, patientId: '' }));

    if (patientSearchTimer.current) {
      window.clearTimeout(patientSearchTimer.current);
    }
    if (q.trim().length < 2) {
      setPatientOptions([]);
      return;
    }
    patientSearchTimer.current = window.setTimeout(() => runPatientSearch(q.trim()), 300);
  };

  const pickPatient = (patient: any) => {
    const id = patient._id || patient.id;
    setPickedPatient(patient);
    setFormData(prev => ({ ...prev, patientId: id }));
    setPatientQuery(`${patient.firstName} ${patient.lastName}`);
    setPatientOptions([]);
  };

  const resetNewProcedureForm = () => {
    setPatientQuery('');
    setPatientOptions([]);
    setPickedPatient(null);
    setFormData({
      patientId: '',
      procedureType: '',
      procedureName: '',
      description: '',
      priority: 'normal',
      scheduledTime: '',
      duration: '',
      location: 'Ward',
      roomNumber: '',
      bedNumber: '',
      instructions: '',
      preProcedureNotes: ''
    });
  };

  const openReschedule = (procedure: Procedure) => {
    setSelectedProcedure(procedure);
    setRescheduleData({
      scheduledTime: toLocalInput(procedure.scheduledTime),
      duration: String(procedure.duration ?? ''),
      priority: procedure.priority || 'normal',
      location: procedure.location || '',
      roomNumber: procedure.roomNumber || '',
      instructions: procedure.instructions || '',
      procedureName: procedure.procedureName || '',
      description: procedure.description || ''
    });
    setShowRescheduleModal(true);
  };

  const submitReschedule = async () => {
    if (!selectedProcedure) return;
    if (!rescheduleData.scheduledTime) {
      toast.error('Please choose a new date and time');
      return;
    }
    const durationNum = parseInt(rescheduleData.duration, 10);
    if (!durationNum || durationNum < 5) {
      toast.error('Duration must be at least 5 minutes');
      return;
    }
    try {
      setSavingReschedule(true);
      const token = getToken();
      const response = await fetch(`${API_BASE_URL}/api/procedures/${selectedProcedure._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          scheduledTime: rescheduleData.scheduledTime,
          duration: durationNum,
          priority: rescheduleData.priority,
          location: rescheduleData.location,
          roomNumber: rescheduleData.roomNumber,
          instructions: rescheduleData.instructions,
          procedureName: rescheduleData.procedureName,
          description: rescheduleData.description
        })
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to update procedure');
      }
      toast.success('Procedure updated successfully');
      setShowRescheduleModal(false);
      setSelectedProcedure(null);
      fetchProcedures();
    } catch (error: any) {
      console.error('Reschedule error:', error);
      toast.error(error.message || 'Failed to update procedure');
    } finally {
      setSavingReschedule(false);
    }
  };

  const openCancel = (procedure: Procedure) => {
    setCancelTarget(procedure);
    setCancelReason('');
    setShowCancelModal(true);
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    if (!cancelReason.trim()) {
      toast.error('Please enter a cancellation reason');
      return;
    }
    try {
      setCancelling(true);
      await updateStatus(cancelTarget._id, 'cancelled', { cancellationReason: cancelReason.trim() });
      setShowCancelModal(false);
      setCancelTarget(null);
      setCancelReason('');
    } catch (error) {
      // updateStatus already surfaces the error toast
    } finally {
      setCancelling(false);
    }
  };

  const fetchVisitHistory = async (patientId: string) => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      const response = await fetch(`${API_BASE_URL}/api/procedures/patient/${patientId}/history?procedureType=wound_care`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setVisitHistory(data.visitHistory || []);
        setProgressData(data.progressData || {});
        setSelectedPatientId(patientId);
        setShowVisitHistoryModal(true);
      } else {
        toast.error('Failed to fetch visit history');
      }
    } catch (error) {
      console.error('Error fetching visit history:', error);
      toast.error('Failed to fetch visit history');
    }
  };

  const handleEarIrrigationAssessment = (procedure: Procedure) => {
    setSelectedEarIrrigationProcedure(procedure);
    setShowEarIrrigationAssessment(true);
  };

  const handleEarIrrigationAssessmentComplete = async (assessmentData: any) => {
    try {
      if (!selectedEarIrrigationProcedure) return;

      const token = getToken();
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      const response = await fetch(`${API_BASE_URL}/api/procedures/${selectedEarIrrigationProcedure._id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: 'completed',
          earIrrigationDetails: assessmentData.earIrrigationDetails,
          earIrrigationAssessment: assessmentData.earIrrigationAssessment,
          earIrrigationSupplies: assessmentData.earIrrigationSupplies,
          earIrrigationPlan: assessmentData.earIrrigationPlan,
          postProcedureNotes: 'Ear irrigation assessment completed successfully'
        })
      });

      if (response.ok) {
        toast.success('Ear irrigation assessment completed successfully!');
        await fetchProcedures(); // Refresh the procedures list
        setShowEarIrrigationAssessment(false);
        setSelectedEarIrrigationProcedure(null);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to complete assessment');
      }
    } catch (error) {
      console.error('Error completing ear irrigation assessment:', error);
      toast.error('Failed to complete ear irrigation assessment');
    }
  };

  const fetchProcedures = async () => {
    try {
      setLoading(true);
      console.log('Fetching procedures...');
      console.log('API_BASE_URL:', API_BASE_URL);
      console.log('Current hostname:', window.location.hostname);
      const token = getToken();
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      const response = await apiService.get('/api/procedures/my-procedures', {
        timeout: 30000,
        params: { limit: 100 },
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setProcedures(response.data);
      
    } catch (error: any) {
      console.error('Error fetching procedures:', error);
      
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        toast.error('Request timed out. Please check your connection and try again.');
      } else if (error.message?.includes('Network Error') || error.message?.includes('Failed to fetch') || error.code === 'ERR_NETWORK') {
        toast.error('Unable to connect to backend server. Please check your connection and try again.', { duration: 10000 });
      } else if (error.response) {
        console.error('Failed to fetch procedures:', error.response.status, error.response.statusText);
        toast.error(`Failed to fetch procedures: ${error.response.status}`);
      } else {
        toast.error(`Failed to fetch procedures: ${error.message || 'Unknown error'}`);
      }
    } finally {
      setLoading(false);
    }
  };




  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.patientId) {
      toast.error('Please select a patient from the search results');
      return;
    }
    if (!formData.duration) {
      toast.error('Please enter a procedure duration in minutes');
      return;
    }

    try {
      const token = getToken();
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      const response = await fetch(`${API_BASE_URL}/api/procedures`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        toast.success('Procedure created successfully');
        setShowForm(false);
        resetNewProcedureForm();
        fetchProcedures();
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to create procedure (${response.status})`);
      }
    } catch (error: any) {
      console.error('Create procedure error:', error);
      toast.error(error.message || 'Failed to create procedure');
    }
  };

  const updateStatus = async (procedureId: string, status: string, additionalData = {}) => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      const response = await fetch(`${API_BASE_URL}/api/procedures/${procedureId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status, ...additionalData })
      });

      if (response.ok) {
        const result = await response.json();
        toast.success('Status updated successfully');
        fetchProcedures();
        return result;
      } else {
        const errorData = await response.json();
        console.error('Backend error:', errorData);
        throw new Error(errorData.error || 'Failed to update status');
      }
    } catch (error: any) {
      console.error('Update status error:', error);
      toast.error(error.message || 'Failed to update status');
      throw error;
    }
  };

  // A wound care procedure is not assessable until the wound assessment has been filled in
  const isWoundAssessmentPending = (procedure: Procedure) => {
    if (procedure.procedureType !== 'wound_care') return false;
    const location = procedure.woundDetails?.woundLocation;
    return !location || location === 'To be assessed';
  };

  // A treatment session cannot be completed before the day it is scheduled for
  const isSessionDayReached = (date?: string | Date) => {
    if (!date) return true;
    const sessionDate = new Date(date);
    if (isNaN(sessionDate.getTime())) return true;
    sessionDate.setHours(0, 0, 0, 0);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return sessionDate.getTime() <= startOfToday.getTime();
  };

  const handleCompleteProcedure = async (procedure: Procedure) => {
    // Wound care procedures cannot be completed until the wound assessment is filled in
    if (isWoundAssessmentPending(procedure)) {
      toast.error('Complete the wound assessment before completing this procedure.');
      return;
    }

    // A course can only be finished once every visit session is completed
    try {
      const token = getToken();
      const res = await fetch(`${API_BASE_URL}/api/procedures/${procedure._id}/schedule`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const schedule = await res.json();
        const sessions: any[] = schedule.sessions || [];
        const followUps = sessions.filter(s => String(s.id) !== String(procedure._id));
        if (followUps.length > 0) {
          const pending = followUps.filter(s => s.status !== 'completed');
          if (pending.length > 0) {
            toast.error(`All treatment sessions must be completed first (${followUps.length - pending.length}/${followUps.length} done).`);
            return;
          }
        }
      }
    } catch (error) {
      console.error('Session completion check failed:', error);
    }
    setSelectedProcedure(procedure);
    setShowCompletionModal(true);
  };

  const handleWoundAssessment = (procedure: Procedure) => {
    // Ensure wound details exist to prevent undefined errors
    if (!procedure.woundDetails) {
      procedure.woundDetails = {
        woundType: 'acute_wound',
        woundLocation: 'To be assessed',
        woundSize: { length: 0.1, width: 0.1, depth: 0.1 },
        woundStage: 'stage_1',
        woundCharacteristics: {
          tissueType: 'granulation',
          exudateType: 'serous',
          exudateAmount: 'minimal',
          odor: 'none'
        },
        woundAge: 'acute',
        riskFactors: []
      };
    }
    if (!procedure.woundDetails.woundCharacteristics) {
      procedure.woundDetails.woundCharacteristics = {
        tissueType: 'granulation',
        exudateType: 'serous',
        exudateAmount: 'minimal',
        odor: 'none'
      };
    }
    if (!procedure.woundAssessment) {
      procedure.woundAssessment = {
        painLevel: 0,
        temperature: 37,
        surroundingSkin: 'normal',
        woundBed: 'clean',
        infectionSigns: []
      };
    }
    if (!procedure.woundCareSupplies) {
      procedure.woundCareSupplies = {
        primaryDressing: 'gauze',
        secondaryDressing: 'gauze_roll',
        cleansingSolution: 'normal_saline',
        additionalSupplies: []
      };
    }
    if (!procedure.treatmentPlan) {
      procedure.treatmentPlan = {
        frequency: 'daily',
        duration: 0,
        specialInstructions: 'Assess wound and update treatment plan as needed',
        followUpSchedule: 'daily'
      };
    }
    setSelectedProcedure(procedure);
    // Pre-fill with existing data if available
    if (procedure.woundDetails) {
      setWoundAssessmentData({
        patientName: procedure.patientName || '',
        woundType: procedure.woundDetails.woundType,
        woundLocation: procedure.woundDetails.woundLocation || '',
        woundSize: procedure.woundDetails.woundSize || { length: 0, width: 0, depth: 0 },
        woundStage: procedure.woundDetails.woundStage,
        tissueType: procedure.woundDetails.woundCharacteristics.tissueType,
        exudateType: procedure.woundDetails.woundCharacteristics.exudateType,
        exudateAmount: procedure.woundDetails.woundCharacteristics.exudateAmount,
        odor: procedure.woundDetails.woundCharacteristics.odor,
        woundAge: procedure.woundDetails.woundAge,
        riskFactors: procedure.woundDetails.riskFactors || [],
        painLevel: procedure.woundAssessment?.painLevel || 0,
        temperature: procedure.woundAssessment?.temperature || 37,
        surroundingSkin: procedure.woundAssessment?.surroundingSkin || 'normal',
        woundBed: procedure.woundAssessment?.woundBed || 'clean',
        infectionSigns: procedure.woundAssessment?.infectionSigns || [],
        primaryDressing: procedure.woundCareSupplies?.primaryDressing || 'gauze',
        secondaryDressing: procedure.woundCareSupplies?.secondaryDressing || 'gauze_roll',
        cleansingSolution: procedure.woundCareSupplies?.cleansingSolution || 'normal_saline',
        frequency: procedure.treatmentPlan?.frequency || 'daily',
        duration: procedure.treatmentPlan?.duration || 0,
        specialInstructions: procedure.treatmentPlan?.specialInstructions || '',
        photoUrl: procedure.woundAssessment?.photoUrl || ''
      });
    }
    setShowWoundAssessmentModal(true);
  };

  const handleViewAssessment = (procedure: Procedure) => {
    // Check if this is an ear irrigation procedure
    if (procedure.procedureType === 'ear_irrigation' || procedure.procedureName.toLowerCase().includes('ear irrigation') || procedure.procedureName.toLowerCase().includes('ear irrgation')) {
      setSelectedEarIrrigationProcedure(procedure);
      setShowEarIrrigationAssessment(true);
      return;
    }

    // For wound care procedures, ensure wound details exist to prevent undefined errors
    if (!procedure.woundDetails) {
      procedure.woundDetails = {
        woundType: 'acute_wound',
        woundLocation: 'To be assessed',
        woundSize: { length: 0.1, width: 0.1, depth: 0.1 },
        woundStage: 'stage_1',
        woundCharacteristics: {
          tissueType: 'granulation',
          exudateType: 'serous',
          exudateAmount: 'minimal',
          odor: 'none'
        },
        woundAge: 'acute',
        riskFactors: []
      };
    }
    if (!procedure.woundDetails.woundCharacteristics) {
      procedure.woundDetails.woundCharacteristics = {
        tissueType: 'granulation',
        exudateType: 'serous',
        exudateAmount: 'minimal',
        odor: 'none'
      };
    }
    if (!procedure.woundAssessment) {
      procedure.woundAssessment = {
        painLevel: 0,
        temperature: 37,
        surroundingSkin: 'normal',
        woundBed: 'clean',
        infectionSigns: []
      };
    }
    if (!procedure.woundCareSupplies) {
      procedure.woundCareSupplies = {
        primaryDressing: 'gauze',
        secondaryDressing: 'gauze_roll',
        cleansingSolution: 'normal_saline',
        additionalSupplies: []
      };
    }
    if (!procedure.treatmentPlan) {
      procedure.treatmentPlan = {
        frequency: 'daily',
        duration: 0,
        specialInstructions: 'Assess wound and update treatment plan as needed',
        followUpSchedule: 'daily'
      };
    }
    setSelectedProcedure(procedure);
    // Pre-fill with existing data if available
    if (procedure.woundDetails) {
      setWoundAssessmentData({
        patientName: procedure.patientName || '',
        woundType: procedure.woundDetails.woundType,
        woundLocation: procedure.woundDetails.woundLocation || '',
        woundSize: procedure.woundDetails.woundSize || { length: 0, width: 0, depth: 0 },
        woundStage: procedure.woundDetails.woundStage,
        tissueType: procedure.woundDetails.woundCharacteristics.tissueType,
        exudateType: procedure.woundDetails.woundCharacteristics.exudateType,
        exudateAmount: procedure.woundDetails.woundCharacteristics.exudateAmount,
        odor: procedure.woundDetails.woundCharacteristics.odor,
        woundAge: procedure.woundDetails.woundAge,
        riskFactors: procedure.woundDetails.riskFactors || [],
        painLevel: procedure.woundAssessment?.painLevel || 0,
        temperature: procedure.woundAssessment?.temperature || 37,
        surroundingSkin: procedure.woundAssessment?.surroundingSkin || 'normal',
        woundBed: procedure.woundAssessment?.woundBed || 'clean',
        infectionSigns: procedure.woundAssessment?.infectionSigns || [],
        primaryDressing: procedure.woundCareSupplies?.primaryDressing || 'gauze',
        secondaryDressing: procedure.woundCareSupplies?.secondaryDressing || 'gauze_roll',
        cleansingSolution: procedure.woundCareSupplies?.cleansingSolution || 'normal_saline',
        frequency: procedure.treatmentPlan?.frequency || 'daily',
        duration: procedure.treatmentPlan?.duration || 0,
        specialInstructions: procedure.treatmentPlan?.specialInstructions || '',
        photoUrl: procedure.woundAssessment?.photoUrl || ''
      });
    }
    setShowWoundAssessmentModal(true);
  };

  const submitCompletion = async () => {
    if (!selectedProcedure) return;
    
    await updateStatus(selectedProcedure._id, 'completed', {
      postProcedureNotes: completionData.postProcedureNotes,
      complications: completionData.complications
      // Amount is not sent - it will use the service price automatically
    });
    
    setShowCompletionModal(false);
    setCompletionData({
      postProcedureNotes: '',
      complications: '',
      amount: 0
    });
    setSelectedProcedure(null);
  };

  const submitWoundAssessment = async () => {
    if (!selectedProcedure) {
      toast.error('No procedure selected');
      return;
    }

    // Validate required fields
    if (!(woundAssessmentData.woundLocation || '').trim()) {
      toast.error('Please enter wound location');
      return;
    }

    if (woundAssessmentData.duration <= 0) {
      toast.error('Please enter a valid treatment duration (greater than 0)');
      return;
    }

    try {
      console.log('Submitting wound assessment for procedure:', selectedProcedure._id);
      console.log('Assessment data:', woundAssessmentData);
      console.log('Selected wound type:', woundAssessmentData.woundType);
      console.log('Selected wound location:', woundAssessmentData.woundLocation);
      console.log('Selected treatment frequency:', woundAssessmentData.frequency);

      const assessmentData = {
        woundDetails: {
          woundType: woundAssessmentData.woundType,
          woundLocation: woundAssessmentData.woundLocation,
          woundSize: woundAssessmentData.woundSize,
          woundStage: woundAssessmentData.woundStage,
          woundCharacteristics: {
            tissueType: woundAssessmentData.tissueType,
            exudateType: woundAssessmentData.exudateType,
            exudateAmount: woundAssessmentData.exudateAmount,
            odor: woundAssessmentData.odor
          },
          woundAge: woundAssessmentData.woundAge,
          riskFactors: woundAssessmentData.riskFactors
        },
        woundAssessment: {
          painLevel: woundAssessmentData.painLevel,
          temperature: woundAssessmentData.temperature,
          surroundingSkin: woundAssessmentData.surroundingSkin,
          woundBed: woundAssessmentData.woundBed,
          infectionSigns: woundAssessmentData.infectionSigns,
          photoUrl: woundAssessmentData.photoUrl
        },
        woundCareSupplies: {
          primaryDressing: woundAssessmentData.primaryDressing,
          secondaryDressing: woundAssessmentData.secondaryDressing,
          cleansingSolution: woundAssessmentData.cleansingSolution,
          additionalSupplies: []
        },
        treatmentPlan: {
          frequency: woundAssessmentData.frequency,
          duration: woundAssessmentData.duration,
          specialInstructions: woundAssessmentData.specialInstructions,
          followUpSchedule: 'daily'
        }
      };

      console.log('Sending assessment data to backend:', assessmentData);

      const result = await updateStatus(selectedProcedure._id, 'in_progress', assessmentData);
      
      if (result && result.error) {
        throw new Error(result.error);
      }

      // Auto-generate the full visit schedule from the treatment plan so a
      // multi-day course (e.g. 15 days, every other day) is not left as a single visit.
      if (woundAssessmentData.frequency && woundAssessmentData.duration > 0) {
        try {
          const token = getToken();
          const followUpRes = await fetch(
            `${API_BASE_URL}/api/procedures/${selectedProcedure._id}/create-followup`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                frequency: woundAssessmentData.frequency,
                duration: woundAssessmentData.duration,
                startDate: selectedProcedure.scheduledTime
              })
            }
          );
          if (followUpRes.ok) {
            const followUpData = await followUpRes.json();
            if (!followUpData.alreadyGenerated && followUpData.schedule) {
              toast.success(`Generated ${followUpData.schedule.totalSessions} follow-up visit(s)`);
            }
          } else {
            const errData = await followUpRes.json().catch(() => ({}));
            console.error('Follow-up schedule generation failed:', errData);
            toast.error(errData.error || 'Visit schedule could not be generated');
          }
        } catch (scheduleError) {
          console.error('Error generating follow-up schedule:', scheduleError);
        }
      }

      setShowWoundAssessmentModal(false);
      setWoundAssessmentData({
        patientName: '',
        woundType: 'acute_wound',
        woundLocation: '',
        woundSize: { length: 0, width: 0, depth: 0 },
        woundStage: 'stage_1',
        tissueType: 'granulation',
        exudateType: 'serous',
        exudateAmount: 'minimal',
        odor: 'none',
        woundAge: 'acute',
        riskFactors: [],
        painLevel: 0,
        temperature: 37,
        surroundingSkin: 'normal',
        woundBed: 'clean',
        infectionSigns: [],
        primaryDressing: 'gauze',
        secondaryDressing: 'gauze_roll',
        cleansingSolution: 'normal_saline',
        frequency: 'daily',
        duration: 0,
        specialInstructions: '',
        photoUrl: ''
      });
      setSelectedProcedure(null);
      toast.success('Wound assessment updated successfully');
      fetchProcedures();
    } catch (error) {
      console.error('Error updating wound assessment:', error);
      toast.error(`Failed to update wound assessment: ${error.message}`);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-[hsl(var(--status-info))] text-[hsl(var(--status-info-foreground))] border-[hsl(var(--status-info-border))]';
      case 'in_progress': return 'bg-[hsl(var(--task-in-progress))] text-[hsl(var(--task-in-progress-foreground))] border-[hsl(var(--task-in-progress-border))]';
      case 'completed': return 'bg-[hsl(var(--task-completed))] text-[hsl(var(--task-completed-foreground))] border-[hsl(var(--task-completed-border))]';
      case 'cancelled': return 'bg-[hsl(var(--task-cancelled))] text-[hsl(var(--task-cancelled-foreground))] border-[hsl(var(--task-cancelled-border))]';
      default: return 'bg-muted/20 text-muted-foreground border-border/30';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-[hsl(var(--priority-urgent))] text-[hsl(var(--priority-urgent-foreground))] border-[hsl(var(--priority-urgent-border))]';
      case 'high': return 'bg-[hsl(var(--priority-high))] text-[hsl(var(--priority-high-foreground))] border-[hsl(var(--priority-high-border))]';
      case 'normal': return 'bg-[hsl(var(--priority-medium))] text-[hsl(var(--priority-medium-foreground))] border-[hsl(var(--priority-medium-border))]';
      case 'low': return 'bg-[hsl(var(--priority-low))] text-[hsl(var(--priority-low-foreground))] border-[hsl(var(--priority-low-border))]';
      default: return 'bg-muted/20 text-muted-foreground border-border/30';
    }
  };



  // Helper function to check if a procedure is a blood pressure procedure
  const isBloodPressureProcedure = (procedure: Procedure) => {
    const isBloodPressureType = procedure.procedureType === 'blood_pressure' || 
                                procedure.procedureType?.toLowerCase().includes('blood_pressure');
    const hasBloodPressureName = procedure.procedureName?.toLowerCase().includes('blood pressure') ||
                                 procedure.description?.toLowerCase().includes('blood pressure');
    return isBloodPressureType || hasBloodPressureName;
  };

  // Filter out blood pressure procedures first
  const nonBloodPressureProcedures = procedures.filter(procedure => !isBloodPressureProcedure(procedure));

  // A procedure is overdue when it is still open but its scheduled time has passed
  const isOverdue = (procedure: Procedure) => {
    if (procedure.status === 'completed' || procedure.status === 'cancelled') return false;
    const t = new Date(procedure.scheduledTime).getTime();
    return !isNaN(t) && t < Date.now();
  };

  const PRIORITY_WEIGHT: Record<string, number> = { urgent: 0, high: 1, normal: 2, low: 3 };

  // Queue order: overdue first, then by priority, then earliest scheduled time
  const compareQueue = (a: Procedure, b: Procedure) => {
    const keyA = [isOverdue(a) ? 0 : 1, PRIORITY_WEIGHT[a.priority] ?? 2, new Date(a.scheduledTime).getTime() || 0];
    const keyB = [isOverdue(b) ? 0 : 1, PRIORITY_WEIGHT[b.priority] ?? 2, new Date(b.scheduledTime).getTime() || 0];
    for (let i = 0; i < keyA.length; i++) {
      if (keyA[i] !== keyB[i]) return keyA[i] - keyB[i];
    }
    return 0;
  };

  // Filter predicate shared by the list and the filter chips
  // "Active" (the default tab) keeps the working queue focused: completed work
  // is moved out to its own Completed tab instead of taking up space here.
  const matchesFilter = (procedure: Procedure) => {
    if (filter === 'all') return procedure.status !== 'completed' && procedure.status !== 'cancelled';
    if (filter === 'overdue') return isOverdue(procedure);
    if (filter === 'urgent') return procedure.priority === 'urgent' && procedure.status !== 'completed' && procedure.status !== 'cancelled';
    return procedure.status === filter;
  };

  const matchesSearch = (procedure: Procedure) => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return true;
    return (procedure.patientName || '').toLowerCase().includes(term) ||
           (procedure.procedureName || '').toLowerCase().includes(term) ||
           (procedure.patientId?.patientId || '').toLowerCase().includes(term);
  };

  // Group and filter procedures (excluding blood pressure)
  const { grouped, standalone } = groupProcedures(nonBloodPressureProcedures);
  const groupedEntries = Object.entries(grouped);

  const filteredStandalone = standalone.filter(p => matchesFilter(p) && matchesSearch(p));

  const filteredGrouped = groupedEntries.filter(([_, group]) =>
    (matchesFilter(group.main) || group.sessions.some(session => matchesFilter(session))) && matchesSearch(group.main)
  );

  // One ordered queue so urgent / overdue work surfaces at the top of the page
  const queueEntries = [
    ...standalone.map(p => ({ id: p._id, main: p, isGrouped: false })),
    ...groupedEntries.map(([id, group]) => ({ id, main: group.main, isGrouped: true }))
  ].sort((a, b) => compareQueue(a.main, b.main));

  const queueOrder: Record<string, number> = {};
  queueEntries.forEach((entry, index) => { queueOrder[entry.id] = index; });

  // Live counts for the filter chips (counted per rendered card)
  const chipCounts = {
    all: queueEntries.filter(e => e.main.status !== 'completed' && e.main.status !== 'cancelled').length,
    scheduled: queueEntries.filter(e => e.main.status === 'scheduled').length,
    in_progress: queueEntries.filter(e => e.main.status === 'in_progress').length,
    completed: queueEntries.filter(e => e.main.status === 'completed').length,
    overdue: queueEntries.filter(e => isOverdue(e.main)).length,
    urgent: queueEntries.filter(e => e.main.priority === 'urgent' && e.main.status !== 'completed' && e.main.status !== 'cancelled').length
  };

  // Calculate Clinical Stats (EHR Cockpit Overview)
  const stats = {
    scheduled: nonBloodPressureProcedures.filter(p => p.status === 'scheduled').length,
    inProgress: nonBloodPressureProcedures.filter(p => p.status === 'in_progress').length,
    completedToday: nonBloodPressureProcedures.filter(p => {
      if (p.status !== 'completed') return false;
      const timeVal = p.completedTime || p.scheduledTime;
      if (!timeVal) return false;
      const d = new Date(timeVal);
      if (isNaN(d.getTime())) return false;
      const today = new Date().toDateString();
      return today === d.toDateString();
    }).length,
    urgentCount: nonBloodPressureProcedures.filter(p => p.priority === 'urgent' && p.status !== 'completed').length,
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted/30 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-muted/30 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 bg-slate-50/50 min-h-screen">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-blue-900 p-6 rounded-xl border border-slate-700 shadow-sm">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center">
              <ClipboardList className="w-5 h-5 text-blue-300" />
            </span>
            Nursing Procedures Queue
          </h1>
          <p className="text-slate-300 text-sm mt-1.5">
            Epic Systems EHR Hyperspace Dashboard • Manage clinical procedures &amp; assessments
          </p>
        </div>
        <div className="flex gap-2.5">
          <Button
            onClick={fetchProcedures}
            variant="outline"
            className="border-white/20 bg-white/5 text-slate-100 font-semibold hover:bg-white/15 hover:text-white"
          >
            Refresh
          </Button>
          <Button
            onClick={() => { resetNewProcedureForm(); setShowForm(true); }}
            className="bg-blue-500 hover:bg-blue-400 text-white font-semibold shadow-sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Procedure
          </Button>
        </div>
      </div>

      {/* EHR Performance Cockpit (Quick Stats Overview) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Active Queue</span>
            <span className="text-2xl font-bold text-slate-800">{stats.scheduled} Scheduled</span>
            {chipCounts.overdue > 0 && (
              <span className="text-[10px] font-bold text-red-600 flex items-center gap-1 mt-0.5">
                <AlertTriangle className="w-3 h-3" /> {chipCounts.overdue} past due
              </span>
            )}
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Underway</span>
            <span className="text-2xl font-bold text-slate-800">{stats.inProgress} In Progress</span>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-green-50 text-green-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Completed Today</span>
            <span className="text-2xl font-bold text-slate-800">{stats.completedToday} Completed</span>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${stats.urgentCount > 0 ? 'bg-red-50 text-red-600 animate-pulse' : 'bg-slate-50 text-slate-400'}`}>
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider block">Urgent Alerts</span>
            <span className={`text-2xl font-bold ${stats.urgentCount > 0 ? 'text-red-600' : 'text-slate-800'}`}>{stats.urgentCount} High Priority</span>
          </div>
        </div>
      </div>

      {/* Chart Search & Filter Controls (sticky worklist toolbar) */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col gap-3">
        <div className="flex flex-col md:flex-row gap-3 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search chart by patient name, MRN/ID or procedure name..."
              className="pl-9 bg-slate-50/50 border-slate-200 focus:bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <span className="text-[11px] font-semibold text-slate-400 whitespace-nowrap">
            {filteredStandalone.length + filteredGrouped.length} of {chipCounts.all} shown
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {([
            { key: 'all', label: 'Active', count: chipCounts.all },
            { key: 'scheduled', label: 'Scheduled', count: chipCounts.scheduled },
            { key: 'in_progress', label: 'In Progress', count: chipCounts.in_progress },
            { key: 'completed', label: 'Completed', count: chipCounts.completed },
            { key: 'overdue', label: 'Overdue', count: chipCounts.overdue },
            { key: 'urgent', label: 'Urgent', count: chipCounts.urgent },
            { key: 'cancelled', label: 'Cancelled', count: chipCounts.cancelled }
          ] as const).map((chip) => {
            const isActive = filter === chip.key;
            const activeClass =
              chip.key === 'overdue' ? 'bg-red-600 text-white border-red-600'
              : chip.key === 'urgent' ? 'bg-amber-500 text-white border-amber-500'
              : 'bg-slate-900 text-white border-slate-900';
            const idleClass =
              chip.key === 'overdue' ? 'bg-white text-red-600 border-red-200 hover:bg-red-50'
              : chip.key === 'urgent' ? 'bg-white text-amber-600 border-amber-200 hover:bg-amber-50'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50';
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilter(chip.key)}
                className={`px-3 py-1.5 rounded-full border text-[11px] font-bold uppercase tracking-wide transition-colors flex items-center gap-1.5 ${isActive ? activeClass : idleClass}`}
              >
                {chip.key === 'overdue' && <AlertTriangle className="w-3.5 h-3.5" />}
                {chip.key === 'urgent' && <AlertCircle className="w-3.5 h-3.5" />}
                {chip.label}
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${isActive ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Procedures List */}
      <div className="grid gap-5">
        {filteredStandalone.length === 0 && filteredGrouped.length === 0 && (
          <div className="bg-white p-12 text-center rounded-xl border border-slate-200 shadow-xs">
            <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-700">No Procedures Found</h3>
            <p className="text-slate-400 text-sm mt-1">Try adjusting your chart search term or status filters.</p>
          </div>
        )}

        {/* Standalone Procedures */}
        {filteredStandalone.map((procedure) => (
          <div
            key={procedure._id}
            style={{ order: queueOrder[procedure._id] ?? 0 }}
            className={`bg-white rounded-xl border shadow-xs overflow-hidden flex flex-col md:flex-row hover:shadow-md transition-all duration-200 ${
              isOverdue(procedure)
                ? 'border-red-300 border-l-4 border-l-red-500 hover:border-red-400'
                : 'border-slate-200 hover:border-blue-400/80'
            }`}
          >
            {/* Storyboard Panel (Left Column) */}
            <div className="w-full md:w-64 bg-slate-50/80 p-4 border-r border-slate-200 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-10 h-10 rounded-full text-white flex items-center justify-center font-bold text-sm shadow-sm ${isOverdue(procedure) ? 'bg-red-600' : 'bg-blue-600'}`}>
                    {procedure.patientName.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 leading-tight text-sm md:text-base">{procedure.patientName}</h3>
                    <span className="text-[10px] font-mono text-slate-500 block mt-0.5">MRN: {procedure.patientId?.patientId || 'N/A'}</span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-200/80">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">Status</span>
                    <span className="flex items-center gap-1.5">
                      {isOverdue(procedure) && (
                        <Badge className="px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider bg-red-50 text-red-700 border border-red-300">
                          <AlertTriangle className="w-3 h-3 mr-1" /> Overdue
                        </Badge>
                      )}
                      <Badge className={`px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider ${getStatusColor(procedure.status)}`}>
                        {procedure.status?.replace('_', ' ') || procedure.status}
                      </Badge>
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">Priority</span>
                    <Badge className={`px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider ${getPriorityColor(procedure.priority)}`}>
                      {procedure.priority}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-slate-400" /> Date</span>
                    <span className={`font-semibold ${isOverdue(procedure) ? 'text-red-600' : 'text-slate-700'}`}>{safeFormatDate(procedure.scheduledTime)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400" /> Time</span>
                    <span className={`font-semibold ${isOverdue(procedure) ? 'text-red-600' : 'text-slate-700'}`}>{safeFormatDate(procedure.scheduledTime, true)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/80 text-xs text-slate-500 space-y-1">
                <div>Location: <strong className="text-slate-700">{procedure.location}</strong></div>
                {procedure.roomNumber && <div>Room: <strong className="text-slate-700">{procedure.roomNumber}</strong></div>}
                <div>Duration: <strong className="text-slate-700">{procedure.duration} min</strong></div>
                {procedure.cancellationReason && (
                  <div className="text-red-600 pt-1">Cancel reason: <strong>{procedure.cancellationReason}</strong></div>
                )}
              </div>
            </div>

            {/* Documentation Flowsheet Panel (Right/Center Column) */}
            <div className="flex-1 p-5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h4 className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <Activity className="w-4.5 h-4.5 text-blue-600" />
                    {procedure.procedureName}
                  </h4>
                  <span className="text-[10px] text-slate-400 font-mono">Chart ID: {procedure._id.slice(-6).toUpperCase()}</span>
                </div>
                <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 mb-4 italic">
                  "{procedure.description}"
                </p>

                {/* Flowsheet Section */}
                {procedure.procedureType === 'wound_care' && procedure.woundDetails ? (
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
                    <div className="bg-blue-50/50 px-3.5 py-2 border-b border-slate-200 flex justify-between items-center">
                      <span className="text-[11px] font-bold text-blue-800 flex items-center gap-1.5">
                        <ClipboardList className="w-4 h-4 text-blue-600" />
                        Epic Flowsheet: Clinical Wound Assessment
                      </span>
                      {procedure.woundDetails.woundStage && (
                        <span className="text-[9px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                          {procedure.woundDetails.woundStage?.replace('_', ' ')}
                        </span>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-y-3 gap-x-4 p-3.5 text-xs">
                      <div>
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5">Wound Type</span>
                        <span className="text-slate-800 font-bold">{procedure.woundDetails.woundType?.replace('_', ' ') || 'Pending Assessment'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5">Anatomical Location</span>
                        <span className="text-slate-800 font-bold">{procedure.woundDetails.woundLocation || 'Pending Assessment'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5">Tissue Type</span>
                        <span className="text-slate-800 font-bold">{procedure.woundDetails.woundCharacteristics?.tissueType?.replace('_', ' ') || 'Pending Assessment'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5">Wound Bed</span>
                        <span className="text-slate-800 font-bold">{procedure.woundAssessment?.woundBed || 'Pending Assessment'}</span>
                      </div>

                      <div className="border-t border-slate-100 pt-2.5">
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5">Pain Score</span>
                        <span className={`font-bold text-xs ${procedure.woundAssessment?.painLevel > 5 ? 'text-red-500 animate-pulse' : 'text-slate-800'}`}>
                          {procedure.woundAssessment?.painLevel !== undefined ? `${procedure.woundAssessment.painLevel}/10` : 'Pending'}
                        </span>
                      </div>
                      <div className="border-t border-slate-100 pt-2.5">
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5 flex items-center gap-0.5">
                          <Thermometer className="w-3.5 h-3.5 text-slate-400" /> Temperature
                        </span>
                        <span className="text-slate-800 font-bold">
                          {procedure.woundAssessment?.temperature !== undefined ? `${procedure.woundAssessment.temperature}°C` : 'Pending'}
                        </span>
                      </div>
                      <div className="border-t border-slate-100 pt-2.5">
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5">Frequency</span>
                        <span className="text-slate-800 font-bold">{procedure.treatmentPlan?.frequency?.replace('_', ' ') || 'Pending'}</span>
                      </div>
                      <div className="border-t border-slate-100 pt-2.5">
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5">Duration</span>
                        <span className="text-slate-800 font-bold">{procedure.treatmentPlan?.duration ? `${procedure.treatmentPlan.duration} days` : 'Pending'}</span>
                      </div>
                    </div>

                    {procedure.woundAssessment?.photoUrl && (
                      <div className="border-t border-slate-200 bg-slate-50/40 px-3.5 py-2.5 flex items-center gap-3.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Wound Site Image:</span>
                        <div className="w-12 h-12 rounded border border-slate-200 overflow-hidden relative shadow-2xs bg-white">
                          <img 
                            src={`${API_BASE_URL}${procedure.woundAssessment.photoUrl}`} 
                            alt="Wound site" 
                            className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
                            onClick={() => setLightboxImage(`${API_BASE_URL}${procedure.woundAssessment.photoUrl}`)}
                          />
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">(Click thumbnail to view full image)</span>
                      </div>
                    )}

                    {procedure.woundCareSupplies && (
                      <div className="bg-slate-50/50 border-t border-slate-200 px-3.5 py-2 flex items-center flex-wrap gap-1.5">
                        <span className="text-[9px] font-bold text-slate-500 uppercase mr-1">Supplies Allocated:</span>
                        {procedure.woundCareSupplies.primaryDressing && (
                          <span className="inline-block bg-slate-200/80 text-slate-700 text-[10px] px-2.5 py-0.5 rounded-md font-medium border border-slate-300/40">
                            {procedure.woundCareSupplies.primaryDressing.replace('_', ' ')}
                          </span>
                        )}
                        {procedure.woundCareSupplies.secondaryDressing && procedure.woundCareSupplies.secondaryDressing !== 'none' && (
                          <span className="inline-block bg-slate-200/80 text-slate-700 text-[10px] px-2.5 py-0.5 rounded-md font-medium border border-slate-300/40">
                            {procedure.woundCareSupplies.secondaryDressing.replace('_', ' ')}
                          </span>
                        )}
                        {procedure.woundCareSupplies.cleansingSolution && (
                          <span className="inline-block bg-slate-200/80 text-slate-700 text-[10px] px-2.5 py-0.5 rounded-md font-medium border border-slate-300/40">
                            {procedure.woundCareSupplies.cleansingSolution.replace('_', ' ')}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ) : procedure.procedureType === 'ear_irrigation' && procedure.earIrrigationDetails ? (
                  <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-2xs">
                    <div className="bg-blue-50/50 px-3.5 py-2 border-b border-slate-200 flex justify-between items-center">
                      <span className="text-[11px] font-bold text-blue-800 flex items-center gap-1.5">
                        <ClipboardList className="w-4 h-4 text-blue-600" />
                        Epic Flowsheet: Ear Irrigation Assessment
                      </span>
                      <span className="text-[9px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                        {procedure.earIrrigationDetails.earSide?.replace('_', ' ')} Ear
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-y-3 gap-x-4 p-3.5 text-xs">
                      <div>
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5">Condition</span>
                        <span className="text-slate-800 font-bold">{procedure.earIrrigationDetails.earCondition?.replace('_', ' ') || 'Pending Assessment'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5">Discharge</span>
                        <span className="text-slate-800 font-bold">{procedure.earIrrigationDetails.earAnatomy?.discharge || 'Pending Assessment'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5">Tympanic Membrane</span>
                        <span className="text-slate-800 font-bold">{procedure.earIrrigationDetails.earAnatomy?.tympanicMembrane || 'Pending Assessment'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-semibold uppercase tracking-wider text-[9px] mb-0.5">Hearing Level</span>
                        <span className="text-slate-800 font-bold">{procedure.earIrrigationAssessment?.hearingLevel || 'Pending Assessment'}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-dashed border-slate-200 rounded-lg p-5 text-center text-xs text-slate-400">
                    <FileText className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                    No clinical flowsheet assessment documented yet. Click <strong>Assessment</strong> to begin chart entry.
                  </div>
                )}
              </div>

              {/* Action Buttons Panel */}
              <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-slate-100">
                {procedure.status === 'scheduled' && (
                  <Button 
                    size="sm" 
                    onClick={() => updateStatus(procedure._id, 'in_progress')}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
                  >
                    Start Procedure
                  </Button>
                )}
                {procedure.status === 'in_progress' && (
                  <Button 
                    size="sm" 
                    onClick={() => handleCompleteProcedure(procedure)}
                    disabled={isWoundAssessmentPending(procedure)}
                    title={isWoundAssessmentPending(procedure) ? 'Complete the wound assessment first' : undefined}
                    className="bg-green-600 hover:bg-green-700 text-white font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Complete
                  </Button>
                )}
                {procedure.procedureType === 'wound_care' && procedure.status !== 'completed' && procedure.status !== 'cancelled' && (
                  <Button 
                    size="sm" 
                    onClick={() => handleWoundAssessment(procedure)}
                    className="bg-sky-500 hover:bg-sky-600 text-white font-semibold transition-colors"
                  >
                    Wound Assessment
                  </Button>
                )}
                {(procedure.procedureType === 'ear_irrigation' || procedure.procedureName.toLowerCase().includes('ear irrigation') || procedure.procedureName.toLowerCase().includes('ear irrgation')) && procedure.status !== 'completed' && procedure.status !== 'cancelled' && (
                  <Button 
                    size="sm" 
                    onClick={() => handleEarIrrigationAssessment(procedure)}
                    className="bg-sky-500 hover:bg-sky-600 text-white font-semibold transition-colors"
                  >
                    Ear Assessment
                  </Button>
                )}
                {procedure.procedureType === 'wound_care' && procedure.woundDetails && (
                  <Button 
                    size="sm" 
                    onClick={() => handleViewAssessment(procedure)}
                    className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold transition-colors"
                  >
                    View Assessment
                  </Button>
                )}
                {procedure.procedureType === 'wound_care' && (
                  <Button 
                    size="sm" 
                    onClick={() => fetchVisitHistory(procedure.patientId?._id || procedure.patientId)}
                    className="bg-slate-600 hover:bg-slate-700 text-white font-semibold transition-colors"
                  >
                    View History
                  </Button>
                )}
                {procedure.status !== 'completed' && procedure.status !== 'cancelled' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openReschedule(procedure)}
                    className="border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                  >
                    <Pencil className="w-3.5 h-3.5 mr-1.5" />
                    Reschedule / Edit
                  </Button>
                )}
                {procedure.status !== 'completed' && procedure.status !== 'cancelled' && (
                  <Button 
                    size="sm" 
                    onClick={() => openCancel(procedure)}
                    className="bg-red-500 hover:bg-red-600 text-white font-semibold transition-colors ml-auto"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}

        {/* Grouped Procedures with Sessions */}
        {filteredGrouped.map(([procedureId, group]) => (
          <div
            key={procedureId}
            style={{ order: queueOrder[procedureId] ?? 0 }}
            className={`bg-white rounded-xl border shadow-xs overflow-hidden flex flex-col md:flex-row hover:shadow-md transition-all duration-200 ${
              isOverdue(group.main)
                ? 'border-red-300 border-l-4 border-l-red-500 hover:border-red-400'
                : 'border-slate-200 border-l-4 border-l-blue-500 hover:border-blue-400/80'
            }`}
          >
            {/* Storyboard Panel (Left Column) */}
            <div className="w-full md:w-64 bg-slate-50/80 p-4 border-r border-slate-200 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                    {group.main.patientName.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 leading-tight text-sm md:text-base">{group.main.patientName}</h3>
                    <span className="text-[10px] font-mono text-slate-500 block mt-0.5">MRN: {group.main.patientId?.patientId || 'N/A'}</span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-200/80">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">Status</span>
                    <Badge className={`px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider ${getStatusColor(group.main.status)}`}>
                      {group.main.status?.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">Priority</span>
                    <Badge className={`px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider ${getPriorityColor(group.main.priority)}`}>
                      {group.main.priority}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-medium">Course</span>
                    <Badge className="bg-blue-100 text-blue-800 text-[9px] font-bold border-0">
                      {group.sessions.length} Sessions
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200/80 text-xs text-slate-500 space-y-1">
                <div>Scheduled: <strong className="text-slate-700">{safeFormatDate(group.main.scheduledTime)}</strong></div>
                <div>Time: <strong className="text-slate-700">{safeFormatDate(group.main.scheduledTime, true)}</strong></div>
              </div>
            </div>

            {/* Documentation Timeline Panel (Right/Center Column) */}
            <div className="flex-1 p-5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <h4 className="text-base font-bold text-slate-800 flex items-center gap-2">
                    <Layers className="w-5 h-5 text-blue-600" />
                    {group.main.procedureName}
                  </h4>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 font-mono">Course ID: {group.main._id.slice(-6).toUpperCase()}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleProcedureExpansion(procedureId)}
                      className="p-1 h-6 w-6 text-slate-400 hover:text-slate-700"
                    >
                      {expandedProcedures.has(procedureId) ? '▼' : '▶'}
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 mb-4 italic">
                  "{group.main.description}"
                </p>

                {/* Session Progress Tracker */}
                <div className="mb-4 bg-slate-50/50 p-3.5 rounded-lg border border-slate-150 flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs text-slate-600 font-semibold">
                    <span>Clinical Session Progress Tracker</span>
                    <span>
                      {group.sessions.filter(s => s.status === 'completed').length} / {group.sessions.length} Completed
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ 
                        width: `${(group.sessions.filter(s => s.status === 'completed').length / group.sessions.length) * 100}%` 
                      }}
                    />
                  </div>
                </div>

                {/* Expandable Sessions visit timeline */}
                {expandedProcedures.has(procedureId) && (
                  <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                    <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Visit Timeline</h5>
                    {group.sessions.map((session) => (
                      <div key={session._id} className="bg-slate-50/50 border border-slate-200/80 rounded-lg p-3.5 flex justify-between items-center hover:border-slate-300 transition-colors">
                        <div>
                          <span className="font-bold text-xs text-slate-800">{session.procedureName}</span>
                          <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500">
                            <span className="flex items-center gap-0.5"><Calendar className="w-3.5 h-3.5" /> {safeFormatDate(session.scheduledTime)}</span>
                            <span className="flex items-center gap-0.5"><Clock className="w-3.5 h-3.5" /> {safeFormatDate(session.scheduledTime, true)}</span>
                          </div>
                        </div>
                        <div className="flex gap-2 items-center">
                          <Badge className={`px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider ${getStatusColor(session.status)}`}>
                            {session.status?.replace('_', ' ')}
                          </Badge>
                          {session.status === 'scheduled' && (
                            <>
                              <Button 
                                size="sm" 
                                onClick={() => updateStatus(session._id, 'in_progress')}
                                className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] px-2.5 py-1 h-7.5 font-semibold transition-colors"
                              >
                                Start
                              </Button>
                              <Button 
                                size="sm" 
                                onClick={() => handleCompleteProcedure(session)}
                                disabled={!isSessionDayReached(session.scheduledTime)}
                                title={!isSessionDayReached(session.scheduledTime) ? 'Available on the scheduled day' : undefined}
                                className="bg-green-600 hover:bg-green-700 text-white text-[11px] px-2.5 py-1 h-7.5 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Complete
                              </Button>
                            </>
                          )}
                          {session.status === 'in_progress' && (
                            <Button 
                              size="sm" 
                              onClick={() => handleCompleteProcedure(session)}
                              disabled={!isSessionDayReached(session.scheduledTime)}
                              title={!isSessionDayReached(session.scheduledTime) ? 'Available on the scheduled day' : undefined}
                              className="bg-green-600 hover:bg-green-700 text-white text-[11px] px-2.5 py-1 h-7.5 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              Complete
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Main Actions Panel */}
              <div className="flex flex-wrap gap-2 mt-5 pt-4 border-t border-slate-100">
                {group.main.status === 'scheduled' && (
                  <Button 
                    size="sm" 
                    onClick={() => updateStatus(group.main._id, 'in_progress')}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors"
                  >
                    Start Procedure
                  </Button>
                )}
                {group.main.status === 'in_progress' && (
                  <Button 
                    size="sm" 
                    onClick={() => handleCompleteProcedure(group.main)}
                    disabled={isWoundAssessmentPending(group.main)}
                    title={isWoundAssessmentPending(group.main) ? 'Complete the wound assessment first' : undefined}
                    className="bg-green-600 hover:bg-green-700 text-white font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Complete
                  </Button>
                )}
                {group.main.procedureType === 'wound_care' && group.main.status !== 'completed' && group.main.status !== 'cancelled' && (
                  <Button 
                    size="sm" 
                    onClick={() => handleWoundAssessment(group.main)}
                    className="bg-sky-500 hover:bg-sky-600 text-white font-semibold transition-colors"
                  >
                    Wound Assessment
                  </Button>
                )}
                {(group.main.procedureType === 'ear_irrigation' || group.main.procedureName.toLowerCase().includes('ear irrigation') || group.main.procedureName.toLowerCase().includes('ear irrgation')) && group.main.status !== 'completed' && group.main.status !== 'cancelled' && (
                  <Button 
                    size="sm" 
                    onClick={() => handleEarIrrigationAssessment(group.main)}
                    className="bg-sky-500 hover:bg-sky-600 text-white font-semibold transition-colors"
                  >
                    Ear Assessment
                  </Button>
                )}
                {group.main.woundDetails && (
                  <Button 
                    size="sm" 
                    onClick={() => handleViewAssessment(group.main)}
                    className="bg-indigo-500 hover:bg-indigo-600 text-white font-semibold transition-colors"
                  >
                    View Assessment
                  </Button>
                )}
                {group.main.status !== 'completed' && group.main.status !== 'cancelled' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openReschedule(group.main)}
                    className="border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                  >
                    <Pencil className="w-3.5 h-3.5 mr-1.5" />
                    Reschedule / Edit
                  </Button>
                )}
                {group.main.status !== 'completed' && group.main.status !== 'cancelled' && (
                  <Button 
                    size="sm" 
                    onClick={() => openCancel(group.main)}
                    className="bg-red-500 hover:bg-red-600 text-white font-semibold transition-colors ml-auto"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* New Procedure Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-primary-foreground rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-4">New Procedure</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Patient picker (required by the API) */}
              <div>
                <Label htmlFor="patientSearch">Patient <span className="text-red-500">*</span></Label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="patientSearch"
                    autoComplete="off"
                    className="pl-9"
                    placeholder="Search patient by name or MRN..."
                    value={patientQuery}
                    onChange={(e) => searchPatients(e.target.value)}
                  />
                  {patientSearching && (
                    <Loader2 className="absolute right-3 top-2.5 h-4 w-4 text-slate-400 animate-spin" />
                  )}

                  {!pickedPatient && patientOptions.length > 0 && (
                    <div className="absolute z-10 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg">
                      {patientOptions.map((p) => (
                        <button
                          key={p._id || p.id}
                          type="button"
                          onClick={() => pickPatient(p)}
                          className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0"
                        >
                          <span className="text-sm font-semibold text-slate-800 block">
                            {p.firstName} {p.lastName}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500">
                            MRN: {p.patientId || 'N/A'}
                            {p.gender ? ` • ${p.gender}` : ''}
                            {p.age ? ` • ${p.age}y` : ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {pickedPatient && (
                  <div className="mt-2 flex items-center gap-2 text-xs bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                    <span className="font-semibold text-green-800">
                      {pickedPatient.firstName} {pickedPatient.lastName}
                    </span>
                    <span className="font-mono text-green-700">
                      MRN: {pickedPatient.patientId || 'N/A'}
                    </span>
                  </div>
                )}

                {!pickedPatient && patientQuery.trim().length >= 2 && !patientSearching && patientOptions.length === 0 && (
                  <p className="mt-1.5 text-[11px] text-slate-400">No matching patients found.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="procedureType">Procedure Type</Label>
                  <Select value={formData.procedureType} onValueChange={(value) => setFormData({...formData, procedureType: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="wound_care">Wound Care</SelectItem>
                      <SelectItem value="dressing_change">Dressing Change</SelectItem>
                      <SelectItem value="catheter_care">Catheter Care</SelectItem>
                      <SelectItem value="iv_care">IV Care</SelectItem>
                      <SelectItem value="injection">Injection</SelectItem>
                      <SelectItem value="blood_draw">Blood Draw</SelectItem>
                      <SelectItem value="vital_signs">Vital Signs</SelectItem>
                      <SelectItem value="medication_administration">Medication Administration</SelectItem>
                      <SelectItem value="patient_education">Patient Education</SelectItem>
                      <SelectItem value="assessment">Assessment</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="priority">Priority</Label>
                  <Select value={formData.priority} onValueChange={(value) => setFormData({...formData, priority: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="procedureName">Procedure Name</Label>
                <Input
                  id="procedureName"
                  value={formData.procedureName}
                  onChange={(e) => setFormData({...formData, procedureName: e.target.value})}
                  placeholder="e.g., Wound Dressing Change"
                  required
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Describe the procedure..."
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="scheduledTime">Scheduled Time</Label>
                  <Input
                    id="scheduledTime"
                    type="datetime-local"
                    value={formData.scheduledTime}
                    onChange={(e) => setFormData({...formData, scheduledTime: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="duration">Duration (minutes)</Label>
                  <Input
                    id="duration"
                    type="number"
                    value={formData.duration}
                    onChange={(e) => setFormData({...formData, duration: e.target.value})}
                    placeholder="Enter duration in minutes (e.g., 15, 30, 45)"
                    min="5"
                    max="480"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="location">Location</Label>
                  <Input
                    id="location"
                    value={formData.location}
                    onChange={(e) => setFormData({...formData, location: e.target.value})}
                    placeholder="Ward, Room, etc."
                  />
                </div>
                <div>
                  <Label htmlFor="roomNumber">Room Number</Label>
                  <Input
                    id="roomNumber"
                    value={formData.roomNumber}
                    onChange={(e) => setFormData({...formData, roomNumber: e.target.value})}
                    placeholder="Optional"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="instructions">Instructions</Label>
                <Textarea
                  id="instructions"
                  value={formData.instructions}
                  onChange={(e) => setFormData({...formData, instructions: e.target.value})}
                  placeholder="Special instructions for the procedure..."
                />
              </div>

              <div>
                <Label htmlFor="preProcedureNotes">Pre-Procedure Notes</Label>
                <Textarea
                  id="preProcedureNotes"
                  value={formData.preProcedureNotes}
                  onChange={(e) => setFormData({...formData, preProcedureNotes: e.target.value})}
                  placeholder="Any notes before the procedure..."
                />
              </div>

              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); resetNewProcedureForm(); }}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-primary hover:bg-primary">
                  Create Procedure
                </Button>
              </div>
            </form>
                     </div>
         </div>
       )}

       {/* Procedure Completion Modal */}
       {showCompletionModal && selectedProcedure && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
           <div className="bg-primary-foreground rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
             <h2 className="text-2xl font-bold mb-4">Complete Procedure</h2>
             <div className="space-y-4">
               <div className="p-4 bg-primary/10 rounded-lg">
                 <p className="font-medium text-primary">Procedure: {selectedProcedure.procedureName}</p>
                 <p className="text-primary">Patient: {selectedProcedure.patientName}</p>
               </div>

               <div>
                 <Label htmlFor="postProcedureNotes">Post-Procedure Notes</Label>
                 <Textarea
                   id="postProcedureNotes"
                   value={completionData.postProcedureNotes}
                   onChange={(e) => setCompletionData({...completionData, postProcedureNotes: e.target.value})}
                   placeholder="Notes about the completed procedure..."
                 />
               </div>

               <div>
                 <Label htmlFor="complications">Complications (if any)</Label>
                 <Textarea
                   id="complications"
                   value={completionData.complications}
                   onChange={(e) => setCompletionData({...completionData, complications: e.target.value})}
                   placeholder="Any complications that occurred..."
                 />
               </div>

               <div>
                 <Label>Service Price (ETB)</Label>
                 <div className="p-3 bg-muted/10 rounded-md border">
                   <p className="text-lg font-semibold text-muted-foreground">
                     {selectedProcedure.amount || 0} ETB
                   </p>
                   <p className="text-sm text-muted-foreground mt-1">
                     Price is set from service configuration and cannot be changed by nurses
                   </p>
                 </div>
               </div>

               <div className="flex gap-2 justify-end">
                 <Button 
                   type="button" 
                   variant="outline" 
                   onClick={() => {
                     setShowCompletionModal(false);
                    setCompletionData({
                      postProcedureNotes: '',
                      complications: '',
                      amount: 0
                    });
                     setSelectedProcedure(null);
                   }}
                 >
                   Cancel
                 </Button>
                 <Button 
                   type="button" 
                   onClick={submitCompletion}
                   className="bg-primary hover:bg-primary"
                 >
                   Complete & Submit
                 </Button>
               </div>
             </div>
           </div>
         </div>
       )}

       {/* Reschedule / Edit Procedure Modal */}
      {showRescheduleModal && selectedProcedure && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-start">
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-blue-600" />
                Reschedule / Edit Procedure
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => { setShowRescheduleModal(false); setSelectedProcedure(null); }}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Patient: <strong className="text-slate-700">{selectedProcedure.patientName}</strong>
              <span className="mx-1.5">•</span>
              MRN {selectedProcedure.patientId?.patientId || 'N/A'}
            </p>

            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="rsTime">Scheduled Date &amp; Time</Label>
                  <Input
                    id="rsTime"
                    type="datetime-local"
                    value={rescheduleData.scheduledTime}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, scheduledTime: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="rsDuration">Duration (minutes)</Label>
                  <Input
                    id="rsDuration"
                    type="number"
                    min="5"
                    max="480"
                    value={rescheduleData.duration}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, duration: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Priority</Label>
                  <Select value={rescheduleData.priority} onValueChange={(value) => setRescheduleData({ ...rescheduleData, priority: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="rsLocation">Location</Label>
                  <Input
                    id="rsLocation"
                    value={rescheduleData.location}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, location: e.target.value })}
                    placeholder="Ward, Room, etc."
                  />
                </div>
                <div>
                  <Label htmlFor="rsRoom">Room Number</Label>
                  <Input
                    id="rsRoom"
                    value={rescheduleData.roomNumber}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, roomNumber: e.target.value })}
                    placeholder="Optional"
                  />
                </div>
                <div>
                  <Label htmlFor="rsName">Procedure Name</Label>
                  <Input
                    id="rsName"
                    value={rescheduleData.procedureName}
                    onChange={(e) => setRescheduleData({ ...rescheduleData, procedureName: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="rsDesc">Description</Label>
                <Textarea
                  id="rsDesc"
                  value={rescheduleData.description}
                  onChange={(e) => setRescheduleData({ ...rescheduleData, description: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="rsInstructions">Instructions</Label>
                <Textarea
                  id="rsInstructions"
                  value={rescheduleData.instructions}
                  onChange={(e) => setRescheduleData({ ...rescheduleData, instructions: e.target.value })}
                  placeholder="Special instructions for the procedure..."
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end mt-6">
              <Button
                variant="outline"
                onClick={() => { setShowRescheduleModal(false); setSelectedProcedure(null); }}
              >
                Cancel
              </Button>
              <Button
                onClick={submitReschedule}
                disabled={savingReschedule}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              >
                {savingReschedule ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Procedure Modal (cancellation reason is stored on the chart) */}
      {showCancelModal && cancelTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-9 h-9 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </span>
              <h2 className="text-lg font-bold text-slate-900">Cancel this procedure?</h2>
            </div>
            <p className="text-sm text-slate-600 mb-4">
              <strong>{cancelTarget.procedureName}</strong> for <strong>{cancelTarget.patientName}</strong> will be
              marked as cancelled. The reason is saved on the patient's chart.
            </p>
            <Label htmlFor="cancelReason">Cancellation reason <span className="text-red-500">*</span></Label>
            <Textarea
              id="cancelReason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g., Patient declined, transferred to another ward..."
              className="mt-1.5"
            />
            <div className="flex gap-2 justify-end mt-5">
              <Button
                variant="outline"
                onClick={() => { setShowCancelModal(false); setCancelTarget(null); setCancelReason(''); }}
              >
                Keep Procedure
              </Button>
              <Button
                onClick={confirmCancel}
                disabled={cancelling}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold"
              >
                {cancelling && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Confirm Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 text-white/90 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-2 transition-colors"
            aria-label="Close image"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImage}
            alt="Wound site full view"
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Wound Assessment Modal */}
       {showWoundAssessmentModal && selectedProcedure && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
           <div className="bg-primary-foreground rounded-lg p-6 w-full max-w-6xl max-h-[90vh] overflow-y-auto">
             <h2 className="text-2xl font-bold mb-4">Professional Wound Assessment</h2>
             <div className="p-4 bg-secondary/10 rounded-lg mb-4">
               <p className="font-medium text-secondary-foreground">Patient: {selectedProcedure.patientName}</p>
               <p className="text-secondary-foreground">Procedure: {selectedProcedure.procedureName}</p>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               {/* Wound Details Section */}
               <div className="space-y-4">
                 <h3 className="text-lg font-semibold text-muted-foreground border-b pb-2">Wound Details</h3>
                 
                 <div>
                   <Label htmlFor="woundType">Wound Type</Label>
                   <Select value={woundAssessmentData.woundType} onValueChange={(value) => setWoundAssessmentData({...woundAssessmentData, woundType: value})}>
                     <SelectTrigger>
                       <SelectValue />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="surgical_wound">Surgical Wound</SelectItem>
                       <SelectItem value="pressure_ulcer">Pressure Ulcer</SelectItem>
                       <SelectItem value="diabetic_ulcer">Diabetic Ulcer</SelectItem>
                       <SelectItem value="venous_ulcer">Venous Ulcer</SelectItem>
                       <SelectItem value="arterial_ulcer">Arterial Ulcer</SelectItem>
                       <SelectItem value="trauma_wound">Trauma Wound</SelectItem>
                       <SelectItem value="burn_wound">Burn Wound</SelectItem>
                       <SelectItem value="infected_wound">Infected Wound</SelectItem>
                       <SelectItem value="chronic_wound">Chronic Wound</SelectItem>
                       <SelectItem value="acute_wound">Acute Wound</SelectItem>
                       <SelectItem value="other">Other</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>

                 <div>
                   <Label htmlFor="woundLocation">Wound Location</Label>
                   <Input
                     id="woundLocation"
                     value={woundAssessmentData.woundLocation}
                     onChange={(e) => setWoundAssessmentData({...woundAssessmentData, woundLocation: e.target.value})}
                     placeholder="e.g., Right lower leg, anterior aspect"
                   />
                 </div>

                 <div className="grid grid-cols-3 gap-2">
                   <div>
                     <Label htmlFor="length">Length (cm)</Label>
                     <Input
                       id="length"
                       type="number"
                       value={woundAssessmentData.woundSize.length}
                       onChange={(e) => setWoundAssessmentData({
                         ...woundAssessmentData, 
                         woundSize: {...woundAssessmentData.woundSize, length: parseFloat(e.target.value) || 0}
                       })}
                       min="0"
                       step="0.1"
                     />
                   </div>
                   <div>
                     <Label htmlFor="width">Width (cm)</Label>
                     <Input
                       id="width"
                       type="number"
                       value={woundAssessmentData.woundSize.width}
                       onChange={(e) => setWoundAssessmentData({
                         ...woundAssessmentData, 
                         woundSize: {...woundAssessmentData.woundSize, width: parseFloat(e.target.value) || 0}
                       })}
                       min="0"
                       step="0.1"
                     />
                   </div>
                   <div>
                     <Label htmlFor="depth">Depth (cm)</Label>
                     <Input
                       id="depth"
                       type="number"
                       value={woundAssessmentData.woundSize.depth}
                       onChange={(e) => setWoundAssessmentData({
                         ...woundAssessmentData, 
                         woundSize: {...woundAssessmentData.woundSize, depth: parseFloat(e.target.value) || 0}
                       })}
                       min="0"
                       step="0.1"
                     />
                   </div>
                 </div>

                 <div>
                   <Label htmlFor="woundStage">Wound Stage</Label>
                   <Select value={woundAssessmentData.woundStage} onValueChange={(value) => setWoundAssessmentData({...woundAssessmentData, woundStage: value})}>
                     <SelectTrigger>
                       <SelectValue />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="stage_1">Stage 1</SelectItem>
                       <SelectItem value="stage_2">Stage 2</SelectItem>
                       <SelectItem value="stage_3">Stage 3</SelectItem>
                       <SelectItem value="stage_4">Stage 4</SelectItem>
                       <SelectItem value="unstageable">Unstageable</SelectItem>
                       <SelectItem value="deep_tissue_injury">Deep Tissue Injury</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>
               </div>

               {/* Wound Characteristics Section */}
               <div className="space-y-4">
                 <h3 className="text-lg font-semibold text-muted-foreground border-b pb-2">Wound Characteristics</h3>
                 
                 <div>
                   <Label htmlFor="tissueType">Tissue Type</Label>
                   <Select value={woundAssessmentData.tissueType} onValueChange={(value) => setWoundAssessmentData({...woundAssessmentData, tissueType: value})}>
                     <SelectTrigger>
                       <SelectValue />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="granulation">Granulation</SelectItem>
                       <SelectItem value="slough">Slough</SelectItem>
                       <SelectItem value="necrotic">Necrotic</SelectItem>
                       <SelectItem value="epithelial">Epithelial</SelectItem>
                       <SelectItem value="mixed">Mixed</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>

                 <div>
                   <Label htmlFor="exudateType">Exudate Type</Label>
                   <Select value={woundAssessmentData.exudateType} onValueChange={(value) => setWoundAssessmentData({...woundAssessmentData, exudateType: value})}>
                     <SelectTrigger>
                       <SelectValue />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="serous">Serous</SelectItem>
                       <SelectItem value="sanguineous">Sanguineous</SelectItem>
                       <SelectItem value="serosanguineous">Serosanguineous</SelectItem>
                       <SelectItem value="purulent">Purulent</SelectItem>
                       <SelectItem value="none">None</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>

                 <div>
                   <Label htmlFor="exudateAmount">Exudate Amount</Label>
                   <Select value={woundAssessmentData.exudateAmount} onValueChange={(value) => setWoundAssessmentData({...woundAssessmentData, exudateAmount: value})}>
                     <SelectTrigger>
                       <SelectValue />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="none">None</SelectItem>
                       <SelectItem value="minimal">Minimal</SelectItem>
                       <SelectItem value="moderate">Moderate</SelectItem>
                       <SelectItem value="heavy">Heavy</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>

                 <div>
                   <Label htmlFor="odor">Odor</Label>
                   <Select value={woundAssessmentData.odor} onValueChange={(value) => setWoundAssessmentData({...woundAssessmentData, odor: value})}>
                     <SelectTrigger>
                       <SelectValue />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="none">None</SelectItem>
                       <SelectItem value="mild">Mild</SelectItem>
                       <SelectItem value="moderate">Moderate</SelectItem>
                       <SelectItem value="strong">Strong</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>

                                  <div>
                    <Label htmlFor="painLevel">Pain Level (0-10)</Label>
                    <Input
                      id="painLevel"
                      type="number"
                      value={woundAssessmentData.painLevel}
                      onChange={(e) => setWoundAssessmentData({...woundAssessmentData, painLevel: parseInt(e.target.value) || 0})}
                      min="0"
                      max="10"
                    />
                  </div>

                  <div className="pt-2">
                    <Label className="block mb-1.5 font-semibold text-slate-700">Wound Site Photo</Label>
                    {woundAssessmentData.photoUrl ? (
                      <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                        <div className="w-16 h-16 rounded overflow-hidden border border-slate-300 relative shadow-2xs">
                          <img 
                            src={`${API_BASE_URL}${woundAssessmentData.photoUrl}`} 
                            alt="Wound site preview" 
                            className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform"
                            onClick={() => setLightboxImage(`${API_BASE_URL}${woundAssessmentData.photoUrl}`)}
                          />
                        </div>
                        <div className="flex-1">
                          <span className="text-xs text-slate-600 block font-medium truncate">wound_image.jpg</span>
                          <span className="text-[10px] text-green-600 font-semibold block">Attached successfully</span>
                        </div>
                        <Button 
                          type="button" 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => setWoundAssessmentData({...woundAssessmentData, photoUrl: ''})}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 font-bold font-semibold"
                        >
                          Remove
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-lg p-5 bg-slate-50/50 hover:bg-slate-50 transition-colors">
                        {photoUploading ? (
                          <div className="flex flex-col items-center gap-2">
                            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                            <span className="text-xs text-slate-500 font-semibold">Uploading image...</span>
                          </div>
                        ) : (
                          <label className="cursor-pointer flex flex-col items-center gap-2 w-full text-center">
                            <span className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shadow-xs">
                              📷
                            </span>
                            <div>
                              <span className="text-xs font-bold text-blue-600 block">Take Photo or Upload Image</span>
                              <span className="text-[10px] text-slate-400 block mt-0.5">Supports camera capture on mobile</span>
                            </div>
                            <input 
                              type="file" 
                              accept="image/*" 
                              capture="environment" 
                              className="hidden" 
                              onChange={handlePhotoUpload} 
                            />
                          </label>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

             {/* Treatment Plan Section */}
             <div className="mt-6 space-y-4">
               <h3 className="text-lg font-semibold text-muted-foreground border-b pb-2">Treatment Plan</h3>
               
               <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <div>
                   <Label htmlFor="primaryDressing">Primary Dressing</Label>
                   <Select value={woundAssessmentData.primaryDressing} onValueChange={(value) => setWoundAssessmentData({...woundAssessmentData, primaryDressing: value})}>
                     <SelectTrigger>
                       <SelectValue />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="gauze">Gauze</SelectItem>
                       <SelectItem value="hydrocolloid">Hydrocolloid</SelectItem>
                       <SelectItem value="hydrogel">Hydrogel</SelectItem>
                       <SelectItem value="foam">Foam</SelectItem>
                       <SelectItem value="alginate">Alginate</SelectItem>
                       <SelectItem value="collagen">Collagen</SelectItem>
                       <SelectItem value="transparent_film">Transparent Film</SelectItem>
                       <SelectItem value="antimicrobial">Antimicrobial</SelectItem>
                       <SelectItem value="other">Other</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>

                 <div>
                   <Label htmlFor="cleansingSolution">Cleansing Solution</Label>
                   <Select value={woundAssessmentData.cleansingSolution} onValueChange={(value) => setWoundAssessmentData({...woundAssessmentData, cleansingSolution: value})}>
                     <SelectTrigger>
                       <SelectValue />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="normal_saline">Normal Saline</SelectItem>
                       <SelectItem value="sterile_water">Sterile Water</SelectItem>
                       <SelectItem value="antiseptic_solution">Antiseptic Solution</SelectItem>
                       <SelectItem value="wound_cleanser">Wound Cleanser</SelectItem>
                       <SelectItem value="other">Other</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>

                 <div>
                   <Label htmlFor="frequency">Treatment Frequency</Label>
                   <Select value={woundAssessmentData.frequency} onValueChange={(value) => setWoundAssessmentData({...woundAssessmentData, frequency: value})}>
                     <SelectTrigger>
                       <SelectValue />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="daily">Daily</SelectItem>
                       <SelectItem value="twice_daily">Twice Daily</SelectItem>
                       <SelectItem value="every_other_day">Every Other Day</SelectItem>
                       <SelectItem value="weekly">Weekly</SelectItem>
                       <SelectItem value="as_needed">As Needed</SelectItem>
                     </SelectContent>
                   </Select>
                 </div>

                 <div>
                   <Label htmlFor="treatmentDuration">Treatment Duration (days)</Label>
                   <Input
                     id="treatmentDuration"
                     type="number"
                     value={woundAssessmentData.duration}
                     onChange={(e) => setWoundAssessmentData({...woundAssessmentData, duration: parseInt(e.target.value) || 0})}
                     placeholder="Enter duration in days (e.g., 7, 14, 30)"
                     min="0"
                     max="365"
                   />
                 </div>

               </div>

               {/* Schedule Preview */}
               <div className="mt-6 w-full">
                 <WoundCareSchedule
                   patientName={woundAssessmentData.patientName || 'Patient'}
                   frequency={woundAssessmentData.frequency}
                   duration={woundAssessmentData.duration}
                   startDate={new Date()}
                   procedureId={selectedProcedure?._id}
                   className="w-full max-w-none"
                 />
               </div>

               <div>
                 <Label htmlFor="specialInstructions">Special Instructions</Label>
                 <Textarea
                   id="specialInstructions"
                   value={woundAssessmentData.specialInstructions}
                   onChange={(e) => setWoundAssessmentData({...woundAssessmentData, specialInstructions: e.target.value})}
                   placeholder="Any special instructions for wound care..."
                 />
               </div>
             </div>

             <div className="flex gap-2 justify-end mt-6">
               <Button 
                 type="button" 
                 variant="outline" 
                 onClick={() => {
                   setShowWoundAssessmentModal(false);
                   setSelectedProcedure(null);
                 }}
               >
                 Cancel
               </Button>
               <Button 
                 type="button" 
                 onClick={submitWoundAssessment}
                 className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 shadow-sm transition-colors"
               >
                 Save Assessment
               </Button>
             </div>
           </div>
         </div>
       )}

       {/* Ear Irrigation Assessment Modal */}
       {showEarIrrigationAssessment && selectedEarIrrigationProcedure && (
         <EarIrrigationAssessment
           procedureId={selectedEarIrrigationProcedure._id}
           patientName={selectedEarIrrigationProcedure.patientName}
           onAssessmentComplete={handleEarIrrigationAssessmentComplete}
           onClose={() => {
             setShowEarIrrigationAssessment(false);
             setSelectedEarIrrigationProcedure(null);
           }}
           existingData={selectedEarIrrigationProcedure.earIrrigationDetails ? {
             earIrrigationDetails: selectedEarIrrigationProcedure.earIrrigationDetails,
             earIrrigationAssessment: selectedEarIrrigationProcedure.earIrrigationAssessment,
             earIrrigationSupplies: selectedEarIrrigationProcedure.earIrrigationSupplies,
             earIrrigationPlan: selectedEarIrrigationProcedure.earIrrigationPlan
           } : undefined}
           isViewMode={selectedEarIrrigationProcedure.status === 'completed'}
         />
       )}

       {/* Visit History Modal */}
       {showVisitHistoryModal && (
         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
           <div className="bg-primary-foreground rounded-lg p-6 w-full max-w-6xl max-h-[90vh] overflow-y-auto">
             <div className="flex justify-between items-center mb-6">
               <h2 className="text-2xl font-bold">Patient Visit History & Progress</h2>
               <Button 
                 variant="outline" 
                 onClick={() => setShowVisitHistoryModal(false)}
                 className="text-muted-foreground"
               >
                 ✕
               </Button>
             </div>

             {/* Progress Summary */}
             {progressData && (
               <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border">
                 <h3 className="text-lg font-semibold text-primary mb-3">📈 Progress Summary</h3>
                 <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                   <div className="text-center">
                     <div className="text-2xl font-bold text-primary">{progressData.totalVisits || 0}</div>
                     <div className="text-sm text-primary">Total Visits</div>
                   </div>
                   <div className="text-center">
                     <div className="text-2xl font-bold text-primary">
                       {progressData.averageInterval ? Math.round(progressData.averageInterval) : 0}
                     </div>
                     <div className="text-sm text-primary">Avg. Days Between Visits</div>
                   </div>
                   <div className="text-center">
                     <div className="text-2xl font-bold text-secondary-foreground">
                       {safeFormatDate(progressData.firstVisit)}
                     </div>
                     <div className="text-sm text-secondary-foreground">First Visit</div>
                   </div>
                   <div className="text-center">
                     <div className="text-2xl font-bold text-accent-foreground">
                       {safeFormatDate(progressData.lastVisit)}
                     </div>
                     <div className="text-sm text-accent-foreground">Last Visit</div>
                   </div>
                 </div>
               </div>
             )}

             {/* Visit History List */}
             <div className="space-y-4">
               <h3 className="text-lg font-semibold text-muted-foreground">🕒 Visit History</h3>
               {visitHistory.length === 0 ? (
                 <div className="text-center py-8 text-muted-foreground">
                   No previous visits found for this patient.
                 </div>
               ) : (
                 visitHistory.map((visit, index) => (
                   <div key={visit._id} className={`p-4 rounded-lg border ${visit.isLatest ? 'bg-accent/10 border-yellow-200' : 'bg-muted/10 border-border/30'}`}>
                     <div className="flex justify-between items-start mb-3">
                       <div className="flex items-center gap-3">
                         <div className={`w-8 h-8 rounded-full flex items-center justify-center text-primary-foreground font-bold ${visit.isLatest ? 'bg-accent' : 'bg-primary'}`}>
                           {visit.visitNumber}
                         </div>
                         <div>
                           <h4 className="font-semibold text-muted-foreground">
                             Visit #{visit.visitNumber} - {safeFormatDate(visit.scheduledTime)}
                           </h4>
                           <p className="text-sm text-muted-foreground">
                             {safeFormatDate(visit.scheduledTime, true)} • {visit.assignedNurseName}
                           </p>
                         </div>
                       </div>
                       <div className="flex gap-2">
                         <Badge className={getStatusColor(visit.status)}>
                           {visit.status?.replace('_', ' ')}
                         </Badge>
                         {visit.isLatest && (
                           <Badge className="bg-accent/20 text-accent-foreground">
                             Latest
                           </Badge>
                         )}
                       </div>
                     </div>

                     {/* Wound Assessment Summary */}
                     {visit.woundDetails && (
                       <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3 p-3 bg-primary-foreground rounded border">
                         <div>
                           <strong className="text-muted-foreground">Wound Type:</strong>
                           <p className="text-sm">{visit.woundDetails.woundType?.replace('_', ' ') || 'Not set'}</p>
                         </div>
                         <div>
                           <strong className="text-muted-foreground">Stage:</strong>
                           <p className="text-sm">{visit.woundDetails.woundStage?.replace('_', ' ') || 'Not set'}</p>
                         </div>
                         <div>
                           <strong className="text-muted-foreground">Pain Level:</strong>
                           <p className="text-sm">{visit.woundAssessment?.painLevel || 'Not set'}/10</p>
                         </div>
                         <div>
                           <strong className="text-muted-foreground">Location:</strong>
                           <p className="text-sm">{visit.woundDetails.woundLocation || 'Not set'}</p>
                         </div>
                         <div>
                           <strong className="text-muted-foreground">Tissue:</strong>
                           <p className="text-sm">{visit.woundDetails.woundCharacteristics?.tissueType?.replace('_', ' ') || 'Not set'}</p>
                         </div>
                       <div>
                           <strong className="text-muted-foreground">Improvement:</strong>
                           <p className="text-sm">{visit.improvementStatus || 'Not assessed'}</p>
                         </div>
                       </div>
                      )}

                      {/* Visit Wound Photos Gallery */}
                      {((visit.woundAssessment?.photos && visit.woundAssessment.photos.length > 0) || visit.woundAssessment?.photoUrl) && (
                        <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                          <strong className="text-slate-500 text-xs font-bold uppercase tracking-wider block mb-2">📷 Wound Progress Photos</strong>
                          <div className="flex flex-wrap gap-2">
                            {visit.woundAssessment.photos && visit.woundAssessment.photos.length > 0 ? (
                              visit.woundAssessment.photos.map((url: string, idx: number) => (
                                <div key={idx} className="w-16 h-16 rounded border border-slate-200 overflow-hidden bg-white shadow-2xs relative hover:scale-105 transition-transform">
                                  <img 
                                    src={`${API_BASE_URL}${url}`} 
                                    alt={`Wound progress ${idx + 1}`} 
                                    className="w-full h-full object-cover cursor-pointer"
                                    onClick={() => setLightboxImage(`${API_BASE_URL}${url}`)}
                                  />
                                </div>
                              ))
                            ) : (
                              visit.woundAssessment.photoUrl && (
                                <div className="w-16 h-16 rounded border border-slate-200 overflow-hidden bg-white shadow-2xs relative hover:scale-105 transition-transform">
                                  <img 
                                    src={`${API_BASE_URL}${visit.woundAssessment.photoUrl}`} 
                                    alt="Wound progress" 
                                    className="w-full h-full object-cover cursor-pointer"
                                    onClick={() => setLightboxImage(`${API_BASE_URL}${visit.woundAssessment.photoUrl}`)}
                                  />
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}

                     {/* Progress Notes */}
                     {visit.progressNotes && (
                       <div className="mt-3 p-3 bg-primary/10 rounded border">
                         <strong className="text-primary">Progress Notes:</strong>
                         <p className="text-sm text-primary mt-1">{visit.progressNotes}</p>
                       </div>
                     )}
                   </div>
                 ))
               )}
             </div>

             <div className="flex justify-end mt-6">
               <Button 
                 onClick={() => setShowVisitHistoryModal(false)}
                 className="bg-primary hover:bg-primary"
               >
                 Close
               </Button>
             </div>
           </div>
         </div>
       )}

     </div>
   );
 };

export default Procedures; 