import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { 
  PlusIcon, 
  CalendarIcon as CalendarOutlineIcon,
  ClockIcon,
  TrashIcon,
  CheckCircleIcon,
  MagnifyingGlassIcon,
  FunnelIcon,
  PencilIcon,
  XCircleIcon,
  EyeIcon,
} from '@heroicons/react/24/outline';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import { toast } from 'react-hot-toast';
import { appointmentsAPI } from '../services/api';
import patientService, { Patient } from '../services/patientService';
import userService from '../services/userService';
import AppointmentCheckInModal from '../components/AppointmentCheckInModal';
import SharedAppointmentForm from '../components/SharedAppointmentForm';
import api from '../services/apiService';
import StatusBadge from '../components/StatusBadge';
import Avatar from '../components/Avatar';
import { useAuth } from '../context/AuthContext';

const safeArray = <T,>(data: T[] | null | undefined): T[] => {
  return Array.isArray(data) ? data : [];
};

interface Appointment {
  id: string;
  _id?: string;
  patient?: Patient;
  doctor?: Doctor;
  patientId?: string | Patient;
  doctorId?: string | Doctor;
  patientName?: string;
  doctorName?: string;
  appointmentDateTime: string;
  durationMinutes?: number;
  duration?: number;
  reason?: string;
  type: string;
  status: string;
  notes?: string;
  cancellationReason?: string;
  selectedLabService?: {
    _id: string;
    name: string;
    price: number;
    category: string;
    description?: string;
  };
  selectedImagingService?: {
    _id: string;
    name: string;
    price: number;
    category: string;
    description?: string;
  };
}

interface Doctor {
  id: string;
  firstName: string;
  lastName: string;
}

const appointmentTypes = [
  { value: 'checkup', label: 'Check-up' },
  { value: 'consultation', label: 'Consultation' },
  { value: 'follow-up', label: 'Follow-up' },
  { value: 'emergency', label: 'Emergency' },
  { value: 'lab-test', label: 'Lab Test Request' },
  { value: 'imaging', label: 'Imaging Request' },
  { value: 'procedure', label: 'Procedure' },
];

const appointmentStatuses = ['Scheduled', 'Checked In', 'Completed', 'Cancelled', 'No Show'];

const ApptStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  return (
    <StatusBadge status={status} />
  );
};

const ApptTypeBadge: React.FC<{ type: string }> = ({ type }) => {
  const label = appointmentTypes.find(t => t.value === type)?.label || type;
  const getApptTypeStatus = (t: string) => {
    const norm = t.toLowerCase();
    if (norm.includes('checkup')) return 'success';
    if (norm.includes('consultation')) return 'info';
    if (norm.includes('follow')) return 'scheduled';
    if (norm.includes('emergency')) return 'danger';
    if (norm.includes('lab')) return 'warning';
    return 'info';
  };
  return (
    <StatusBadge status={getApptTypeStatus(type)}>
      {label}
    </StatusBadge>
  );
};

const Appointments: React.FC = () => {
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [apptToCancel, setApptToCancel] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  // Filter/search state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<'today' | 'upcoming' | 'all'>('all');

  // Edit form state
  const [editStatus, setEditStatus] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');

  const location = useLocation();
  const navigate = useNavigate();
  const passedPatientId = location.state?.patientId;

  const { user } = useAuth();
  // Nurses are front-desk/clinical support: they check patients in and complete visits,
  // but do not manage doctor consultations or cancel/edit schedules.
  const isNurse = user?.role === 'nurse';
  // Mirror backend permissions: only admin/reception may delete (super_admin bypasses all checks)
  const canDeleteAppointment = ['admin', 'super_admin', 'reception'].includes(user?.role || '');
  const canCancelAppointment = !isNurse;

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    setIsLoading(true);
    try {
      const response = await appointmentsAPI.getFast({ limit: 999 });
      let appointmentsData: Appointment[] = [];

      if (response.data && Array.isArray(response.data)) {
        appointmentsData = response.data;
      } else if (response.data?.data && Array.isArray(response.data.data)) {
        appointmentsData = response.data.data;
      } else if (response.data?.data?.appointments && Array.isArray(response.data.data.appointments)) {
        appointmentsData = response.data.data.appointments;
      } else if (response.data?.appointments && Array.isArray(response.data.appointments)) {
        appointmentsData = response.data.appointments;
      }

      setAppointments(appointmentsData);
    } catch (error: any) {
      console.error('Error fetching appointments:', error);
      toast.error('Failed to load appointments.');
      setAppointments([]);
    } finally {
      setIsLoading(false);
    }
  };

  const getPatientName = (appt: Appointment) => {
    if (appt.patientName) return appt.patientName;
    if (typeof appt.patientId === 'object' && appt.patientId) {
      return `${(appt.patientId as any).firstName || ''} ${(appt.patientId as any).lastName || ''}`.trim();
    }
    return 'Unknown Patient';
  };

  const getDoctorName = (appt: Appointment) => {
    if (appt.doctorName) return appt.doctorName;
    if (typeof appt.doctorId === 'object' && appt.doctorId) {
      return `Dr. ${(appt.doctorId as any).firstName || ''} ${(appt.doctorId as any).lastName || ''}`.trim();
    }
    return 'Unassigned';
  };

  // Filtered appointments
  const filteredAppointments = useMemo(() => {
    return appointments.filter(appt => {
      const today = new Date();
      const apptDate = new Date(appt.appointmentDateTime);

      // Nurses do not handle doctor consultations
      if (isNurse && (appt.type || '').toLowerCase() === 'consultation') return false;

      // Date filter
      if (dateFilter === 'today') {
        if (apptDate.toDateString() !== today.toDateString()) return false;
      } else if (dateFilter === 'upcoming') {
        const todayStart = new Date(today);
        todayStart.setHours(0, 0, 0, 0);
        const apptStart = new Date(apptDate);
        apptStart.setHours(0, 0, 0, 0);
        if (apptStart <= todayStart) return false;
      }

      // Status filter
      if (statusFilter !== 'all' && appt.status !== statusFilter) return false;

      // Type filter
      if (typeFilter !== 'all' && appt.type !== typeFilter) return false;

      // Search filter
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const patientName = getPatientName(appt).toLowerCase();
        const doctorName = getDoctorName(appt).toLowerCase();
        const reason = (appt.reason || '').toLowerCase();
        if (!patientName.includes(term) && !doctorName.includes(term) && !reason.includes(term)) {
          return false;
        }
      }

      return true;
    });
  }, [appointments, searchTerm, statusFilter, typeFilter, dateFilter, isNurse]);

  // Appointments a nurse is allowed to see (excludes doctor consultations)
  const visibleAppointments = useMemo(
    () => (isNurse ? appointments.filter(a => (a.type || '').toLowerCase() !== 'consultation') : appointments),
    [appointments, isNurse]
  );

  const todaysCount = visibleAppointments.filter(appt => {
    const today = new Date();
    return new Date(appt.appointmentDateTime).toDateString() === today.toDateString();
  }).length;

  const upcomingCount = visibleAppointments.filter(appt => {
    const today = new Date();
    const apptDate = new Date(appt.appointmentDateTime);
    today.setHours(0, 0, 0, 0);
    apptDate.setHours(0, 0, 0, 0);
    return apptDate > today;
  }).length;

  const completedCount = visibleAppointments.filter(a => a.status === 'Completed').length;
  const scheduledCount = visibleAppointments.filter(a => a.status === 'Scheduled').length;

  const handleDeleteAppointment = async (appointmentId: string) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;
    try {
      await appointmentsAPI.delete(appointmentId);
      toast.success('Appointment deleted successfully!');
      setAppointments(prev => prev.filter(appt => (appt._id || appt.id) !== appointmentId));
    } catch (error: any) {
      if (error?.status !== 404) {
        toast.error(`Deletion failed: ${error.message || 'Unknown error'}`);
      } else {
        setAppointments(prev => prev.filter(appt => (appt._id || appt.id) !== appointmentId));
      }
    }
  };

  const handleUpdateStatus = async (appointmentId: string, newStatus: string) => {
    setIsUpdating(true);
    try {
      await api.put(`/api/appointments/${appointmentId}`, { status: newStatus });
      toast.success(`Appointment marked as ${newStatus}`);
      setAppointments(prev =>
        prev.map(appt =>
          (appt._id || appt.id) === appointmentId ? { ...appt, status: newStatus } : appt
        )
      );
    } catch (error: any) {
      toast.error(`Failed to update status: ${error.message || 'Unknown error'}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const toLocalDateValue = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const toLocalTimeValue = (iso: string) => {
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const handleOpenEditModal = (appt: Appointment) => {
    setSelectedAppointment(appt);
    setEditStatus(appt.status);
    setEditNotes(appt.notes || '');
    setEditDate(toLocalDateValue(appt.appointmentDateTime));
    setEditTime(toLocalTimeValue(appt.appointmentDateTime));
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedAppointment) return;
    const id = selectedAppointment._id || selectedAppointment.id;

    const payload: any = { status: editStatus, notes: editNotes };
    let newIso: string | null = null;
    if (editDate && editTime) {
      const [y, mo, d] = editDate.split('-').map(Number);
      const [h, mi] = editTime.split(':').map(Number);
      const dt = new Date(y, mo - 1, d, h, mi, 0);
      if (!isNaN(dt.getTime())) {
        newIso = dt.toISOString();
        payload.appointmentDateTime = newIso;
      }
    }

    setIsUpdating(true);
    try {
      await api.put(`/api/appointments/${id}`, payload);
      toast.success('Appointment updated successfully!');
      setAppointments(prev =>
        prev.map(appt =>
          (appt._id || appt.id) === id
            ? { ...appt, status: editStatus, notes: editNotes, ...(newIso ? { appointmentDateTime: newIso } : {}) }
            : appt
        )
      );
      setIsEditModalOpen(false);
    } catch (error: any) {
      toast.error(`Failed to update: ${error.message || 'Unknown error'}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleOpenCancelModal = (appt: Appointment) => {
    setApptToCancel(appt);
    setCancelReason('');
    setIsCancelModalOpen(true);
  };

  const handleConfirmCancel = async () => {
    if (!apptToCancel) return;
    const id = apptToCancel._id || apptToCancel.id;
    const reason = cancelReason.trim();
    setIsUpdating(true);
    try {
      await api.put(`/api/appointments/${id}`, { status: 'Cancelled', cancellationReason: reason });
      toast.success('Appointment cancelled');
      setAppointments(prev =>
        prev.map(a => ((a._id || a.id) === id ? { ...a, status: 'Cancelled', cancellationReason: reason } : a))
      );
      setIsCancelModalOpen(false);
    } catch (error: any) {
      toast.error(`Failed to cancel: ${error.message || 'Unknown error'}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCheckInAppointment = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setIsCheckInModalOpen(true);
  };

  const handleViewAppointment = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setIsViewModalOpen(true);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col gap-4 sm:gap-6 p-4 sm:p-8 max-w-[1600px] mx-auto"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 dark:from-blue-950/20 dark:to-indigo-950/20 p-6 rounded-2xl border border-blue-100/50 dark:border-blue-900/50 shadow-sm backdrop-blur-sm">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-indigo-600 dark:from-blue-400 dark:to-indigo-300">
            Appointments
          </h1>
          <p className="text-muted-foreground mt-2 text-sm font-medium">Manage and track all patient appointments effortlessly</p>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button onClick={() => setIsScheduleModalOpen(true)} className="gap-2 w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md shadow-blue-500/20 border-0">
            <PlusIcon className="w-5 h-5" />
            Schedule Appointment
          </Button>
        </motion.div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {[
          { label: "Today's Schedule", count: todaysCount, icon: CalendarOutlineIcon, color: "blue", onClick: () => { setStatusFilter('all'); setTypeFilter('all'); setDateFilter('today'); } },
          { label: "Upcoming", count: upcomingCount, icon: ClockIcon, color: "purple", onClick: () => { setStatusFilter('all'); setTypeFilter('all'); setDateFilter('upcoming'); } },
          { label: "Scheduled", count: scheduledCount, icon: CalendarOutlineIcon, color: "yellow", onClick: () => { setDateFilter('all'); setTypeFilter('all'); setStatusFilter('Scheduled'); } },
          { label: "Completed", count: completedCount, icon: CheckCircleIcon, color: "green", onClick: () => { setDateFilter('all'); setTypeFilter('all'); setStatusFilter('Completed'); } },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, duration: 0.5 }}
            whileHover={{ y: -5, scale: 1.02 }}
            onClick={stat.onClick}
            className={`cursor-pointer group relative overflow-hidden rounded-2xl border bg-card p-6 shadow-sm hover:shadow-lg transition-all duration-300 border-${stat.color}-100 dark:border-${stat.color}-900/30`}
          >
            <div className={`absolute top-0 right-0 p-4 opacity-10 transition-transform duration-500 group-hover:scale-150 group-hover:rotate-12`}>
              <stat.icon className={`w-24 h-24 text-${stat.color}-600 dark:text-${stat.color}-400`} />
            </div>
            <div className="relative z-10 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">{stat.label}</p>
                <h3 className="text-4xl font-extrabold text-foreground mt-2">{stat.count}</h3>
              </div>
              <div className={`bg-${stat.color}-100 dark:bg-${stat.color}-900/30 p-4 rounded-xl shadow-inner group-hover:bg-${stat.color}-200 transition-colors`}>
                <stat.icon className={`w-8 h-8 text-${stat.color}-600 dark:text-${stat.color}-400`} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3 items-center">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search patient, doctor, reason..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* Date filter */}
            <div className="flex gap-1 bg-secondary rounded-lg p-1">
              {(['all', 'today', 'upcoming'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setDateFilter(f)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    dateFilter === f
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {f === 'all' ? 'All Dates' : f === 'today' ? 'Today' : 'Upcoming'}
                </button>
              ))}
            </div>

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            >
              <option value="all">All Statuses</option>
              {appointmentStatuses.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            {/* Type filter */}
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            >
              <option value="all">All Types</option>
              {appointmentTypes.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>

            {/* Clear filters */}
            {(searchTerm || statusFilter !== 'all' || typeFilter !== 'all' || dateFilter !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('all');
                  setTypeFilter('all');
                  setDateFilter('all');
                }}
                className="text-muted-foreground"
              >
                <XCircleIcon className="w-4 h-4 mr-1" />
                Clear
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Appointments Table */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.3, duration: 0.5 }}
      >
        <Card className="rounded-2xl shadow-md border-border/50 overflow-hidden backdrop-blur-sm bg-card/90">
          <CardHeader className="pb-4 bg-muted/20 border-b border-border/50">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">
                {dateFilter === 'today' ? "Today's Schedule" : dateFilter === 'upcoming' ? 'Upcoming Appointments' : 'All Appointments'}
              </CardTitle>
              <Badge variant="secondary" className="px-3 py-1 font-semibold rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
                {filteredAppointments.length} Appointment{filteredAppointments.length !== 1 && 's'}
              </Badge>
            </div>
          </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-b-lg overflow-x-auto">
            <Table className="min-w-[600px]">
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="font-semibold">Date & Time</TableHead>
                  <TableHead className="font-semibold">Patient</TableHead>
                  <TableHead className="font-semibold">Type</TableHead>
                  <TableHead className="font-semibold">Doctor</TableHead>
                  <TableHead className="font-semibold">Reason</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12">
                      <div className="flex items-center justify-center gap-2">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                        <span className="text-muted-foreground">Loading appointments...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredAppointments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2">
                        <CalendarOutlineIcon className="w-10 h-10 text-muted-foreground/40" />
                        <p className="text-muted-foreground font-medium">No appointments found</p>
                        <p className="text-muted-foreground text-sm">Try adjusting your filters or schedule a new appointment</p>
                      </div>
                    </TableCell>
                  </TableRow>
                  ) : (
                  <AnimatePresence>
                    {filteredAppointments
                      .sort((a, b) => new Date(b.appointmentDateTime).getTime() - new Date(a.appointmentDateTime).getTime())
                      .map((appt, i) => {
                        const apptId = appt._id || appt.id;
                        const apptDate = new Date(appt.appointmentDateTime);
                        const isToday = apptDate.toDateString() === new Date().toDateString();
                        return (
                          <motion.tr
                            key={apptId}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 10 }}
                            transition={{ delay: i * 0.05, duration: 0.3 }}
                            className="hover:bg-muted/30 transition-colors group"
                          >
                            <TableCell>
                              <div className="flex flex-col">
                                <span className={`text-sm font-semibold ${isToday ? 'text-blue-600 dark:text-blue-400' : 'text-foreground'}`}>
                                  {isToday ? 'Today' : apptDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                </span>
                                <span className="text-xs font-medium text-muted-foreground">
                                  {apptDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Avatar seed={getPatientName(appt)} fallbackInitials={getPatientName(appt).charAt(0)} size="sm" />
                                <span className="font-semibold text-sm">{getPatientName(appt)}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <ApptTypeBadge type={appt.type} />
                            </TableCell>
                            <TableCell>
                              <span className="text-sm font-medium">{getDoctorName(appt)}</span>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-muted-foreground truncate max-w-[140px] block" title={appt.reason}>
                                {appt.reason || '—'}
                              </span>
                            </TableCell>
                            <TableCell>
                              <ApptStatusBadge status={appt.status} />
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                                {/* View */}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 text-muted-foreground hover:bg-secondary/80 hover:text-foreground rounded-full transition-all"
                                  onClick={() => handleViewAppointment(appt)}
                                  title="View Details"
                                >
                                  <EyeIcon className="w-4 h-4" />
                                </Button>

                                {/* Check In */}
                                {appt.status === 'Scheduled' && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-100 rounded-full transition-all"
                                    onClick={() => handleCheckInAppointment(appt)}
                                    title="Check In"
                                  >
                                    <CheckCircleIcon className="w-4 h-4" />
                                  </Button>
                                )}

                                {/* Mark Complete */}
                                {(appt.status === 'Checked In') && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-100 rounded-full transition-all"
                                    onClick={() => handleUpdateStatus(apptId, 'Completed')}
                                    title="Mark as Completed"
                                    disabled={isUpdating}
                                  >
                                    <CheckCircleIcon className="w-4 h-4" />
                                  </Button>
                                )}

                                {/* Edit */}
                                {(appt.status === 'Scheduled' || appt.status === 'Checked In') && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-muted-foreground hover:bg-secondary/80 hover:text-foreground rounded-full transition-all"
                                    onClick={() => handleOpenEditModal(appt)}
                                    title="Edit Appointment"
                                  >
                                    <PencilIcon className="w-4 h-4" />
                                  </Button>
                                )}

                                {/* Cancel */}
                                {canCancelAppointment && appt.status === 'Scheduled' && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-orange-500 hover:text-orange-600 hover:bg-orange-100 rounded-full transition-all"
                                    onClick={() => handleOpenCancelModal(appt)}
                                    title="Cancel Appointment"
                                    disabled={isUpdating}
                                  >
                                    <XCircleIcon className="w-4 h-4" />
                                  </Button>
                                )}

                                {/* Delete */}
                                {canDeleteAppointment && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-100 rounded-full transition-all"
                                    onClick={() => handleDeleteAppointment(apptId)}
                                    title="Delete Appointment"
                                  >
                                    <TrashIcon className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </motion.tr>
                        );
                      })}
                  </AnimatePresence>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
        </Card>
      </motion.div>

      {/* Schedule Modal */}
      <SharedAppointmentForm
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        onSuccess={() => { fetchAppointments(); setIsScheduleModalOpen(false); }}
        initialPatientId={passedPatientId}
      />

      {/* Check-in Modal */}
      <AppointmentCheckInModal
        isOpen={isCheckInModalOpen}
        onClose={() => setIsCheckInModalOpen(false)}
        appointment={selectedAppointment as any}
        onCheckInSuccess={() => fetchAppointments()}
      />

      {/* View Details Modal */}
      <Dialog open={isViewModalOpen} onOpenChange={setIsViewModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Appointment Details</DialogTitle>
          </DialogHeader>
          {selectedAppointment && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Patient</Label>
                  <p className="font-medium mt-1">{getPatientName(selectedAppointment)}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Doctor</Label>
                  <p className="font-medium mt-1">{getDoctorName(selectedAppointment)}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Date & Time</Label>
                  <p className="font-medium mt-1">
                    {new Date(selectedAppointment.appointmentDateTime).toLocaleDateString('en-US', {
                      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
                    })}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(selectedAppointment.appointmentDateTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Duration</Label>
                  <p className="font-medium mt-1">{selectedAppointment.durationMinutes || selectedAppointment.duration || 30} minutes</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Type</Label>
                  <div className="mt-1"><ApptTypeBadge type={selectedAppointment.type} /></div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Status</Label>
                  <div className="mt-1"><ApptStatusBadge status={selectedAppointment.status} /></div>
                </div>
              </div>
              {selectedAppointment.reason && (
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Reason</Label>
                  <p className="mt-1 text-sm">{selectedAppointment.reason}</p>
                </div>
              )}
              {selectedAppointment.notes && (
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Notes</Label>
                  <p className="mt-1 text-sm text-muted-foreground">{selectedAppointment.notes}</p>
                </div>
              )}
              {selectedAppointment.cancellationReason && (
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Cancellation Reason</Label>
                  <p className="mt-1 text-sm text-orange-600">{selectedAppointment.cancellationReason}</p>
                </div>
              )}
              {selectedAppointment.selectedLabService && (
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Lab Service</Label>
                  <p className="mt-1 text-sm">{selectedAppointment.selectedLabService.name} — {selectedAppointment.selectedLabService.price} ETB</p>
                </div>
              )}
              {selectedAppointment.selectedImagingService && (
                <div>
                  <Label className="text-xs text-muted-foreground uppercase tracking-wide">Imaging Service</Label>
                  <p className="mt-1 text-sm">{selectedAppointment.selectedImagingService.name} — {selectedAppointment.selectedImagingService.price} ETB</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewModalOpen(false)}>Close</Button>
            {selectedAppointment && (selectedAppointment.status === 'Scheduled' || selectedAppointment.status === 'Checked In') && (
              <Button onClick={() => { setIsViewModalOpen(false); handleOpenEditModal(selectedAppointment); }}>
                <PencilIcon className="w-4 h-4 mr-2" />
                Edit
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Appointment</DialogTitle>
          </DialogHeader>
          {selectedAppointment && (
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Patient</Label>
                <p className="text-muted-foreground text-sm mt-1">{getPatientName(selectedAppointment)}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="edit-date" className="text-sm font-medium">Date</Label>
                  <Input
                    id="edit-date"
                    type="date"
                    value={editDate}
                    onChange={e => setEditDate(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="edit-time" className="text-sm font-medium">Time</Label>
                  <Input
                    id="edit-time"
                    type="time"
                    value={editTime}
                    onChange={e => setEditTime(e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground -mt-2">Change the date/time to reschedule this appointment.</p>
              <div>
                <Label htmlFor="edit-status" className="text-sm font-medium">Status</Label>
                <select
                  id="edit-status"
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value)}
                  className="mt-1 w-full h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                >
                  {appointmentStatuses
                    .filter(s => canCancelAppointment || s !== 'Cancelled')
                    .map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-notes" className="text-sm font-medium">Notes</Label>
                <textarea
                  id="edit-notes"
                  value={editNotes}
                  onChange={e => setEditNotes(e.target.value)}
                  rows={3}
                  placeholder="Add notes..."
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveEdit} disabled={isUpdating}>
              {isUpdating ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Appointment Modal */}
      <Dialog open={isCancelModalOpen} onOpenChange={setIsCancelModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel Appointment</DialogTitle>
          </DialogHeader>
          {apptToCancel && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Cancel the appointment for <span className="font-semibold text-foreground">{getPatientName(apptToCancel)}</span> on{' '}
                {new Date(apptToCancel.appointmentDateTime).toLocaleString()}?
              </p>
              <div>
                <Label htmlFor="cancel-reason" className="text-sm font-medium">Reason (optional)</Label>
                <textarea
                  id="cancel-reason"
                  value={cancelReason}
                  onChange={e => setCancelReason(e.target.value)}
                  rows={3}
                  placeholder="e.g. Patient rescheduled, doctor unavailable..."
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCancelModalOpen(false)}>Keep Appointment</Button>
            <Button
              onClick={handleConfirmCancel}
              disabled={isUpdating}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              {isUpdating ? 'Cancelling...' : 'Cancel Appointment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default Appointments;
