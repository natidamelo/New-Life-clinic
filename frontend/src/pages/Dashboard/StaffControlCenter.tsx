import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  User, 
  UserCog, 
  Users, 
  Stethoscope, 
  Activity, 
  HeartPulse, 
  TestTube, 
  ClipboardList, 
  Clock, 
  Bell,
  Search,
  MoreHorizontal,
  Filter,
  Calendar,
  BarChart3,
  Building2,
  Download,
  Printer,
  CheckCircle,
  XCircle,
  AlertTriangle,
  TrendingUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '../../components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { useToast } from '../../components/ui/use-toast';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import attendanceService, { AttendanceData, AttendanceSummary } from '../../services/attendanceService';
import staffService, { StaffMember, DepartmentStats, StaffOverview } from '../../services/staffService';
import apiService from '../../services/apiService';
import EthiopianTimeDisplay from '../../components/EthiopianTimeDisplay';
import { gregorianToEthiopian, ethiopianToGregorian, ETHIOPIAN_MONTHS } from '../../utils/ethiopianCalendar';

// Lazy load heavy components for better initial performance
const TimesheetDashboard = lazy(() => import('../../components/Timesheet/TimesheetDashboard'));
const AttendanceTracker = lazy(() => import('../../components/Timesheet/AttendanceTracker'));
const MergedAttendanceView = lazy(() => import('../../components/Timesheet/MergedAttendanceView'));
const PatientAssignmentInterface = lazy(() => import('../../components/PatientAssignmentInterface'));
const LeaveManagement = lazy(() => import('../../components/LeaveManagement'));

// Loading component for suspense fallbacks
const ComponentLoader = () => (
  <div className="flex items-center justify-center p-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
  </div>
);

// Memoized Staff Card component for better performance
const MemoizedStaffCard = React.memo(({ member }: { member: StaffMember }) => (
  <Card className="group hover:shadow-lg transition-shadow duration-200">
    <CardHeader className="pb-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-primary/20">
              {member.name.split(' ').map(n => n[0]).join('')}
            </AvatarFallback>
          </Avatar>
          <div>
            <CardTitle className="text-sm font-medium">{member.name}</CardTitle>
            <CardDescription className="text-xs">
              {member.role} {member.specialization && `• ${member.specialization}`}
            </CardDescription>
          </div>
        </div>
        <Badge 
          variant={
            member.status === 'online' ? 'default' :
            member.status === 'busy' ? 'secondary' :
            member.status === 'away' ? 'outline' :
            'destructive'
          }
          className="text-xs"
        >
          {member.status}
        </Badge>
      </div>
    </CardHeader>
    <CardContent className="pt-0">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Patients: {member.assignedPatients || 0}</span>
        <span className="text-muted-foreground text-xs">{member.lastActive || 'Never'}</span>
      </div>
    </CardContent>
    <CardFooter className="pt-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem>View Details</DropdownMenuItem>
          <DropdownMenuItem>Assign Patients</DropdownMenuItem>
          <DropdownMenuItem>Contact</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </CardFooter>
  </Card>
));


const StaffControlCenter: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const { clinic } = useClinic();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [departments, setDepartments] = useState<DepartmentStats[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Automatic attendance status
  const [attendanceStatus, setAttendanceStatus] = useState<'present' | 'absent' | 'offline' | 'loading'>('loading');
  const [lastActivity, setLastActivity] = useState<string>('');
  const [attendanceData, setAttendanceData] = useState<AttendanceData[]>([]);
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummary | null>(null);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  
  // State for month navigation
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Calendar-style month/year picker
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [pickerYear, setPickerYear] = useState(new Date().getFullYear());
  const [pickerMonth, setPickerMonth] = useState(new Date().getMonth());
  const [pickerDay, setPickerDay] = useState<number | null>(null);
  const [pickerView, setPickerView] = useState<'days' | 'months' | 'years'>('days');
  const monthPickerRef = useRef<HTMLDivElement>(null);

  // Close the month picker when clicking outside of it
  useEffect(() => {
    if (!showMonthPicker) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (monthPickerRef.current && !monthPickerRef.current.contains(event.target as Node)) {
        setShowMonthPicker(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMonthPicker]);

  // Calendar used for the printable monthly attendance report
  const [printCalendar, setPrintCalendar] = useState<'greg' | 'eth'>('greg');
  
  // State for monthly attendance data cache
  const [monthlyAttendanceCache, setMonthlyAttendanceCache] = useState<{
    [key: string]: { staff: AttendanceData[], summary: AttendanceSummary }
  }>({});
  
  // State for loading monthly data
  const [isLoadingMonthlyData, setIsLoadingMonthlyData] = useState(false);
  
  // State for leave notification count
  const [leaveNotificationCount, setLeaveNotificationCount] = useState(0);
  
  // State for attendance department filter
  const [attendanceDeptFilter, setAttendanceDeptFilter] = useState<string>('all');

  // Memoized filtered staff members for better performance
  const filteredStaffMembers = useMemo(() => {
    let filtered = Array.isArray(staffMembers) ? staffMembers : [];

    // Apply search query filter
    if (searchQuery) {
      filtered = filtered.filter(member =>
        (member.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (member.role || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (member.specialization || '').toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply role filter
    if (activeFilter && activeFilter !== 'all') {
      filtered = filtered.filter(member => member.role === activeFilter);
    }

    return filtered;
  }, [staffMembers, searchQuery, activeFilter]);

  // Memoized department stats for better performance
  const departmentSummary = useMemo(() => {
    if (!departments || departments.length === 0) {
      return {
        totalDepartments: 0,
        totalStaff: 0,
        activeStaff: 0,
        totalPatients: 0
      };
    }
    
    return {
      totalDepartments: departments.length,
      totalStaff: departments.reduce((sum, dept) => sum + (dept.staffCount || 0), 0),
      activeStaff: departments.reduce((sum, dept) => sum + (dept.activeCount || 0), 0),
      totalPatients: departments.reduce((sum, dept) => sum + (dept.patientCount || 0), 0)
    };
  }, [departments]);

  // Memoized handlers to prevent unnecessary re-renders
  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

  const handleFilterChange = useCallback((filter: string) => {
    setActiveFilter(filter === activeFilter ? null : filter);
  }, [activeFilter]);

  // Load real data from API - OPTIMIZED with parallel loading
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);
        
        // Load data in parallel for better performance
        const [overview, staff] = await Promise.all([
          staffService.getStaffOverview(),
          staffService.getStaffMembersWithAssignments()
        ]);
        
        // Update state with loaded data
        setDepartments(overview.departmentStats || []);
        setRecentActivity(overview.recentActivity || []);
        setStaffMembers(Array.isArray(staff) ? staff : []);
        
        // Fetch leave notification count
        try {
          const response = await apiService.get('/api/leave/notifications/count');
          setLeaveNotificationCount(response.data.count);
        } catch (error) {
          console.error('Error fetching leave notification count:', error);
        }
        
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading staff data:', error);
        toast({
          title: "Error",
          description: "Failed to load staff data. Please try again.",
          variant: "destructive",
        });
        setIsLoading(false);
      }
    };

    loadData();
  }, [toast]);

  // Automatic attendance tracking
  useEffect(() => {
    const loadAttendanceStatus = async () => {
      try {
        const status = await attendanceService.getMyAttendanceStatus();
        setAttendanceStatus(status?.status || 'absent');
        setLastActivity(status?.lastActivity || '');
      } catch (error) {
        console.error('Error loading attendance status:', error);
        setAttendanceStatus('absent');
      }
    };

    const refreshMonthlyData = () => {
      fetchMonthlyAttendance(currentMonth.getFullYear(), currentMonth.getMonth(), true);
    };

    loadAttendanceStatus();
    fetchMonthlyAttendance(currentMonth.getFullYear(), currentMonth.getMonth());
    
    // Start automatic activity tracking
    attendanceService.startActivityTracking();

    const interval = setInterval(refreshMonthlyData, 60000);

    return () => {
      clearInterval(interval);
      attendanceService.stopActivityTracking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentMonth]);

  // Filter staff based on search query and active filter
  const filteredStaff = (Array.isArray(staffMembers) ? staffMembers : []).filter(staff => {
    // Apply search filter
    const matchesSearch = (staff.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                         (staff.role || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                         (staff.department && staff.department.toLowerCase().includes(searchQuery.toLowerCase()));
    
    // Apply role filter
    const matchesFilter = !activeFilter || staff.role === activeFilter;
    
    return matchesSearch && matchesFilter;
  });

  const getRoleColor = (role: string): string => {
    switch (role) {
      case 'doctor': return 'bg-primary/20 text-primary';
      case 'nurse': return 'bg-primary/20 text-primary';
      case 'lab': return 'bg-secondary/20 text-secondary-foreground';
      case 'reception': return 'bg-accent/20 text-accent-foreground';
      case 'admin': return 'bg-muted/20 text-muted-foreground';
      default: return 'bg-muted/20 text-muted-foreground';
    }
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'online': return 'bg-primary';
      case 'busy': return 'bg-destructive';
      case 'away': return 'bg-accent';
      case 'offline': return 'bg-muted/50';
      default: return 'bg-muted/50';
    }
  };

  const handleViewDepartment = (department: string) => {
    // Navigate to appropriate department dashboard
    switch (department.toLowerCase()) {
      case 'doctors/opd':
        navigate('/app/doctor');
        break;
      case 'nurses/ward':
        navigate('/nurse');
        break;
      case 'laboratory':
        navigate('/lab');
        break;
      case 'reception':
        navigate('/reception');
        break;
      default:
        navigate('/patient-services');
    }
  };

  const handleManageStaff = () => {
    navigate('/staff-management');
  };

  const handleViewStaffDetails = (staffId: string) => {
    toast({
      title: "Staff Profile",
      description: `Viewing profile for staff ID: ${staffId}`,
    });
    // In a real app, navigate to staff profile
    // navigate(`/staff/${staffId}`);
  };

  const handleAssignPatients = (staffId: string) => {
    toast({
      title: "Assign Patients",
      description: `Opening assignment interface for staff ID: ${staffId}`,
    });
    // In a real app, open assignment modal or navigate to assignment page
  };

  // Compute today's live attendance stats from the data
  const todayStats = useMemo(() => {
    const todayKey = new Date().toISOString().split('T')[0];
    let present = 0, absent = 0, late = 0, overtime = 0, totalHours = 0;
    const total = attendanceData?.length || 0;
    
    (attendanceData || []).forEach(staff => {
      const dayData = (staff as any).dailyAttendance?.[todayKey];
      if (dayData) {
        const s = dayData.status;
        if (s === 'present' || s === 'partial') present++;
        else if (s === 'late' || s === 'early-clock-out') { present++; late++; }
        else if (s === 'overtime-checkin' || s === 'overtime-complete') { overtime++; present++; }
        else if (s === 'absent') absent++;
        totalHours += dayData.workHours || 0;
      } else {
        // Check if today is a working day
        const today = new Date();
        if (today.getDay() !== 0) absent++;
      }
    });
    
    return { present, absent, late, overtime, total, avgHours: total > 0 ? totalHours / total : 0 };
  }, [attendanceData]);

  // Export attendance data as CSV
  const handleExportAttendanceCSV = () => {
    if (!attendanceData || attendanceData.length === 0) {
      toast({ title: "No Data", description: "No attendance data available to export.", variant: "destructive" });
      return;
    }
    
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    let csv = 'Staff Name,Role,Department';
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      csv += `,${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    }
    csv += ',Present Days,Total Days,Attendance %\n';
    
    attendanceData.forEach(staff => {
      const monthAtt = calculateMonthAttendance(staff);
      csv += `"${staff.userName}",${staff.userRole},"${staff.department}"`;
      
      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month, d);
        const status = getAttendanceStatus(staff, date);
        const isWeekend = date.getDay() === 0;
        const isFuture = date > new Date();
        
        if (isFuture) csv += ',-';
        else if (isWeekend) csv += ',W';
        else if (status === 'present') csv += ',P';
        else if (status === 'late') csv += ',L';
        else if (status === 'overtime-complete' || status === 'overtime-checkin') csv += ',OT';
        else if (status === 'absent') csv += ',A';
        else csv += ',N';
      }
      
      const pct = monthAtt.total > 0 ? Math.round((monthAtt.present / monthAtt.total) * 100) : 0;
      csv += `,${monthAtt.present},${monthAtt.total},${pct}%\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).replace(' ', '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast({ title: "Export Complete", description: "Attendance data exported as CSV successfully." });
  };

  // Print attendance — full month (all days + detailed daily codes & summary) on ONE landscape page
  const handlePrintAttendance = () => {
    const filtered = (attendanceData || []).filter(
      staff => attendanceDeptFilter === 'all' || staff.department === attendanceDeptFilter
    );

    if (!filtered.length) {
      toast({ title: "No Data", description: "No attendance data available to print.", variant: "destructive" });
      return;
    }

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthLabel = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const clinicName = clinic?.fullName || clinic?.name || 'New Life Medium Clinic PLC';
    const deptLabel = attendanceDeptFilter === 'all' ? 'All Departments' : attendanceDeptFilter;
    const now = new Date();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const esc = (v: any) => String(v ?? '').replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c]);

    const showEth = printCalendar === 'eth';

    // Day columns.
    //   Gregorian mode -> 1..N of the selected Gregorian month.
    //   Habesha mode   -> 1..30 of the Ethiopian month that covers most of the selected Gregorian month.
    type DayCol = { date: Date; wd: string; main: string; sub: string; sun: boolean };
    const columns: DayCol[] = [];
    let ethYear = 0;
    let ethMonth = 1;

    if (showEth) {
      const coverage: Record<string, number> = {};
      for (let d = 1; d <= daysInMonth; d++) {
        const e = gregorianToEthiopian(new Date(year, month, d));
        const key = `${e.year}-${e.month}`;
        coverage[key] = (coverage[key] || 0) + 1;
      }
      const best = Object.keys(coverage).sort((a, b) => coverage[b] - coverage[a])[0];
      ethYear = Number(best.split('-')[0]);
      ethMonth = Number(best.split('-')[1]);
      const gy = ethYear + 7;
      const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
      const ethMonthLen = ethMonth === 13 ? (leap ? 6 : 5) : 30;
      for (let d = 1; d <= ethMonthLen; d++) {
        const date = ethiopianToGregorian(ethYear, ethMonth, d);
        columns.push({
          date,
          wd: date.toLocaleDateString('en-US', { weekday: 'narrow' }),
          main: String(d),
          sub: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          sun: date.getDay() === 0,
        });
      }
    } else {
      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month, d);
        columns.push({
          date,
          wd: date.toLocaleDateString('en-US', { weekday: 'narrow' }),
          main: String(d),
          sub: '',
          sun: date.getDay() === 0,
        });
      }
    }

    const buildDayHead = () => columns.map(c =>
      `<th class="day ${c.sun ? 'sun' : ''}"><span class="wd">${c.wd}</span><span class="dn">${c.main}</span>${c.sub ? `<span class="en">${c.sub}</span>` : ''}</th>`
    ).join('');

    const groupLabel = showEth ? `${ETHIOPIAN_MONTHS[ethMonth - 1]} ${ethYear} ዓ.ም.` : monthLabel;
    const gregSpan = showEth
      ? `${columns[0].date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${columns[columns.length - 1].date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
      : monthLabel;

    let rows = '';
    filtered.forEach((staff, idx) => {
      let late = 0, overtime = 0, presentCells = 0, absentCells = 0, workingCols = 0;
      let cells = '';

      columns.forEach((c) => {
        const date = c.date;
        const isSunday = c.sun;
        const isFuture = date > today;
        const status = getAttendanceStatus(staff, date);

        let code = '', cls = '';
        if (isSunday) { code = '–'; cls = 'sun'; }
        else if (isFuture) { code = ''; cls = 'future'; }
        else if (status === 'present') { code = 'P'; cls = 'present'; presentCells++; }
        else if (status === 'late') { code = 'L'; cls = 'late'; late++; }
        else if (status === 'overtime-complete' || status === 'overtime-checkin') { code = 'OT'; cls = 'ot'; overtime++; presentCells++; }
        else if (status === 'absent') { code = 'A'; cls = 'absent'; absentCells++; }
        else { code = '·'; cls = 'nodata'; }

        if (!isSunday && !isFuture) workingCols++;
        cells += `<td class="day ${cls}">${code}</td>`;
      });

      // Gregorian mode keeps the existing monthly calculation; Habesha mode counts its own Ethiopian-day columns.
      const monthAtt = calculateMonthAttendance(staff);
      const present = showEth ? presentCells : monthAtt.present;
      const absent = showEth ? absentCells : monthAtt.absent;
      const rateDenom = showEth ? workingCols : monthAtt.total;
      const rate = rateDenom > 0 ? Math.round((present / rateDenom) * 100) : 0;

      rows += `<tr>
        <td class="idx">${idx + 1}</td>
        <td class="name">${esc(staff.userName)}</td>
        <td class="role">${esc(staff.userRole)}</td>
        <td class="dept">${esc(staff.department || 'General')}</td>
        ${cells}
        <td class="num">${present}</td>
        <td class="num">${absent}</td>
        <td class="num">${late}</td>
        <td class="num">${overtime}</td>
        <td class="num rate ${rate >= 85 ? 'good' : rate >= 70 ? 'warn' : 'bad'}">${rate}%</td>
      </tr>`;
    });

    const totalStaff = filtered.length;

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>Attendance_${monthLabel.replace(' ', '_')}</title>
<style>
  @page { size: A4 landscape; margin: 6mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; }
  body { font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; font-size: 7.5px; }
  .head { display: flex; align-items: flex-end; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 3px; margin-bottom: 4px; }
  .head .clinic { font-size: 13px; font-weight: 800; letter-spacing: .2px; }
  .head .sub { font-size: 8px; color: #475569; margin-top: 1px; }
  .head .title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .6px; color: #1d4ed8; }
  .head .meta { text-align: right; font-size: 7.5px; color: #475569; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th, td { border: .5px solid #94a3b8; text-align: center; padding: 1px 1px; height: 15px; line-height: 1; overflow: hidden; }
  thead th { background: #e2e8f0; font-size: 6.5px; font-weight: 700; color: #334155; }
  thead th.day { padding: 0; }
  thead th .wd { display: block; font-size: 5.5px; color: #64748b; font-weight: 600; }
  thead th .dn { display: block; font-size: 8px; font-weight: 800; color: #0f172a; }
  thead th .en { display: block; font-size: 5px; font-weight: 700; color: #1d4ed8; line-height: 1.1; white-space: nowrap; }
  thead th.sun { background: #eef2f6; }
  thead th.sun .dn { color: #94a3b8; }
  tbody td { font-size: 7px; font-weight: 700; }
  td.name { text-align: left; padding-left: 3px; font-weight: 600; white-space: nowrap; }
  td.role, td.dept { text-transform: capitalize; font-weight: 500; font-size: 6.5px; white-space: nowrap; }
  td.idx { color: #64748b; font-weight: 500; font-size: 6.5px; }
  td.day.sun { background: #f1f5f9; color: #b6c2cf; font-weight: 400; }
  td.day.future { background: #fafafa; }
  td.day.present { background: #dcfce7; color: #15803d; }
  td.day.late { background: #fef3c7; color: #b45309; }
  td.day.ot { background: #ede9fe; color: #6d28d9; font-size: 6px; }
  td.day.absent { background: #fee2e2; color: #dc2626; }
  td.day.nodata { background: #f8fafc; color: #cbd5e1; font-weight: 400; }
  td.num { font-weight: 700; }
  td.rate.good { color: #15803d; } td.rate.warn { color: #b45309; } td.rate.bad { color: #dc2626; }
  tfoot td { background: #f1f5f9; font-weight: 800; font-size: 7px; }
  .legend { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 4px; font-size: 7px; color: #334155; align-items: center; }
  .legend span.box { display: inline-block; width: 11px; height: 11px; border: .5px solid #94a3b8; margin-right: 3px; vertical-align: -1px; text-align: center; font-size: 6.5px; font-weight: 700; line-height: 11px; }
  .foot { margin-top: 4px; border-top: .5px solid #cbd5e1; padding-top: 2px; display: flex; justify-content: space-between; font-size: 6.5px; color: #64748b; }





  thead th.grp { background: #dbeafe; color: #1e3a8a; font-size: 8px; font-weight: 800; letter-spacing: .3px; }
  thead th.sun .en { color: #94a3b8; }
</style>
</head>
<body>
  <div class="head">
    <div>
      <div class="clinic">${esc(clinicName)}</div>
      <div class="sub">Staff Attendance Report &nbsp;·&nbsp; ${esc(deptLabel)}</div>
    </div>
    <div class="meta">
      <div class="title">Monthly Attendance — ${esc(groupLabel)}${showEth ? ' &nbsp;·&nbsp; ' + esc(gregSpan) : ''}</div>
      <div>Staff: ${totalStaff} &nbsp;·&nbsp; Generated: ${now.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} ${now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
    </div>
  </div>

  <table>
    <colgroup>
      <col style="width:16px" />
      <col style="width:118px" />
      <col style="width:56px" />
      <col style="width:62px" />
      ${columns.map(() => '<col />').join('')}
      <col style="width:26px" /><col style="width:26px" /><col style="width:24px" /><col style="width:24px" /><col style="width:34px" />
    </colgroup>
    <thead>
      <tr>
        <th rowspan="2">#</th>
        <th rowspan="2" style="text-align:left;padding-left:3px">Staff Name</th>
        <th rowspan="2">Role</th>
        <th rowspan="2">Department</th>
        <th colspan="${columns.length}" class="grp">${groupLabel}</th>
        <th rowspan="2">P</th><th rowspan="2">A</th><th rowspan="2">L</th><th rowspan="2">OT</th><th rowspan="2">Rate</th>
      </tr>
      <tr>
        ${buildDayHead()}
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>

  <div class="legend">
    <span><span class="box" style="background:#dcfce7;color:#15803d">P</span>Present</span>
    <span><span class="box" style="background:#fee2e2;color:#dc2626">A</span>Absent</span>
    <span><span class="box" style="background:#fef3c7;color:#b45309">L</span>Late</span>
    <span><span class="box" style="background:#ede9fe;color:#6d28d9">OT</span>Overtime</span>
    <span><span class="box" style="background:#f1f5f9;color:#94a3b8">–</span>Sunday</span>
    <span><span class="box" style="background:#f8fafc;color:#cbd5e1">·</span>No Data</span>
    <span style="color:#94a3b8">Blank cell = future date</span>
    ${showEth ? '<span style="color:#1d4ed8;font-weight:700">Day numbers = Ethiopian (Habesha) day · blue = Gregorian date</span>' : ''}
  </div>

  <div class="foot">
    <span>P = Present days · A = Absent days · L = Late days · OT = Overtime days · Rate = Attendance % (Present ÷ working days with data)</span>
    <span>${esc(clinicName)} — Confidential</span>
  </div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=1200,height=850');
    if (!win) {
      toast({ title: "Popup Blocked", description: "Please allow popups to print the attendance report.", variant: "destructive" });
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); }, 400);
  };

  // Handle department filter change for attendance
  const handleDeptFilterChange = (dept: string) => {
    setAttendanceDeptFilter(dept);
    fetchMonthlyAttendance(currentMonth.getFullYear(), currentMonth.getMonth());
  };

  // Helper function to calculate month attendance for a staff member
  const calculateMonthAttendance = (staff: any) => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    let present = 0;
    let total = 0;
    let noData = 0;
    
    // If we have daily attendance data from the monthly API, use it
    if (staff.dailyAttendance) {
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const isWeekend = date.getDay() === 0;
        const isFuture = date > new Date();
        
        if (!isWeekend && !isFuture) {
          total++;
          const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
          const dayData = staff.dailyAttendance[dateKey];
          
          if (dayData) {
            if (dayData.status === 'present' || dayData.status === 'overtime-checkin' || dayData.status === 'overtime-complete') {
              present++;
            } else if (dayData.status === 'absent') {
              // Absent is actual data, not no-data
            }
          } else {
            noData++;
          }
        }
      }
    } else {
      // Fallback to the old method if no daily attendance data
      for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const isWeekend = date.getDay() === 0 || date.getDay() === 6;
        const isFuture = date > new Date();
        
        if (!isWeekend && !isFuture) {
          total++;
          const status = getAttendanceStatus(staff, date);
          if (status === 'present') {
            present++;
          } else if (status === 'no-data') {
            noData++;
          }
        }
      }
    }
    
    // Count all days that are not no-data (including absent days) for percentage calculation
    const daysWithData = total - noData;

    return {
      present,
      total: daysWithData > 0 ? daysWithData : total,
      noData,
      absent: total - noData - present  // Calculate absent days
    };
  };

  // Helper function to get attendance status for a specific date
  const getAttendanceStatus = (staff: any, date: Date) => {
    const isWeekend = date.getDay() === 0; // Saturday is working day, so only Sunday is weekend
    
    // Always mark weekends as weekend
    if (isWeekend) {
      return 'weekend';
    }
    
    // Check if we have real data from the monthly API
    if (staff.dailyAttendance) {
      const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const dayData = staff.dailyAttendance[dateKey];
      
      if (dayData) {
        // Map the status from the monthly API to the expected format
        switch (dayData.status) {
          case 'present':
            return 'present';
          case 'absent':
            return 'absent';
          case 'overtime-checkin':
            return 'overtime-checkin';
          case 'overtime-complete':
            return 'overtime-complete';
          case 'late':
            return 'late';
          case 'offline':
            return 'offline';
          case 'future':
            return 'future';
          case 'weekend':
            return 'weekend';
          case 'no-data':
            return 'no-data';
          default:
            // Handle any other status values by returning them as-is
            return dayData.status || 'no-data';
        }
      }
    }
    
    // If no data available for this date, show as no-data
    return 'no-data';
  };

  // Function to fetch monthly attendance data
  const fetchMonthlyAttendance = async (year: number, month: number, forceRefresh = false) => {
    const cacheKey = `${year}-${month}`;
    
    // Check if data is already cached
    if (!forceRefresh && monthlyAttendanceCache[cacheKey]) {
      const cachedData = monthlyAttendanceCache[cacheKey];
      setAttendanceData(Array.isArray(cachedData.monthlyAttendanceData) ? cachedData.monthlyAttendanceData : []);
      setAttendanceSummary(cachedData.summary || null);
      return;
    }
    
    setIsLoadingMonthlyData(true);
    
    try {
      // Use the new monthly attendance endpoint
      const data = await staffService.getMonthlyAttendanceData(year, month + 1, 'all');
      if (data && data.success) {
        // Cache the data
        setMonthlyAttendanceCache(prev => ({
          ...prev,
          [cacheKey]: data
        }));
        
        // Update current display with safety checks
        setAttendanceData(Array.isArray(data.monthlyAttendanceData) ? data.monthlyAttendanceData : []);
        setAttendanceSummary(data.summary || null);

      } else {
        // Set empty data with proper error indication
        setAttendanceData([]);
        setAttendanceSummary(null);
        toast({
          title: "No Data Available",
          description: `No attendance data found for ${new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`,
          variant: "default"
        });
      }
    } catch (error) {
      console.error(`Error fetching monthly attendance for ${year}-${month}:`, error);
      // Set empty data on error with user notification
      setAttendanceData([]);
      setAttendanceSummary(null);

      toast({
        title: "Error Loading Data",
        description: `Failed to load attendance data for ${new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}. Please try again.`,
        variant: "destructive"
      });
    } finally {
      setIsLoadingMonthlyData(false);
    }
  };

  // Function to handle month navigation
  const handleMonthChange = (direction: 'prev' | 'next') => {
    const newMonth = new Date(currentMonth);
    if (direction === 'prev') {
      newMonth.setMonth(newMonth.getMonth() - 1);
    } else {
      newMonth.setMonth(newMonth.getMonth() + 1);
    }
    
    setCurrentMonth(newMonth);
    
    // Fetch data for the new month
    fetchMonthlyAttendance(newMonth.getFullYear(), newMonth.getMonth());
  };

  // Jump directly to a specific month/year from the calendar picker
  const jumpToMonth = (year: number, month: number) => {
    const newMonth = new Date(year, month, 1);
    setCurrentMonth(newMonth);
    setPickerYear(year);
    setPickerMonth(month);
    setPickerView('days');
    setShowMonthPicker(false);
    setPickerDay(null);
    fetchMonthlyAttendance(year, month);
  };

  // Step the picker one month back/forward
  const stepPickerMonth = (delta: number) => {
    const d = new Date(pickerYear, pickerMonth + delta, 1);
    setPickerYear(d.getFullYear());
    setPickerMonth(d.getMonth());
    setPickerDay(null);
  };

  // Gregorian day cells (leading blanks align the 1st to its weekday)
  const gregorianMonthCells = useMemo(() => {
    const startWeekday = new Date(pickerYear, pickerMonth, 1).getDay();
    const daysInMonth = new Date(pickerYear, pickerMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [pickerYear, pickerMonth]);

  // Ethiopian (Habesha) day cells for the Ethiopian month covering the selected Gregorian month
  const ethiopianMonthInfo = useMemo(() => {
    const eth = gregorianToEthiopian(new Date(pickerYear, pickerMonth, 15));
    const firstGreg = ethiopianToGregorian(eth.year, eth.month, 1);
    const startWeekday = firstGreg.getDay();
    const gy = eth.year + 7;
    const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
    const daysInMonth = eth.month === 13 ? (leap ? 6 : 5) : 30;
    const cells: (number | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return { cells, year: eth.year, month: eth.month, monthName: ETHIOPIAN_MONTHS[eth.month - 1] };
  }, [pickerYear, pickerMonth]);

  // Habesha mode drives the picker (month names, year numbering, day cells)
  const isEthPicker = printCalendar === 'eth';
  const pickerMonthLabel = isEthPicker
    ? ethiopianMonthInfo.monthName
    : new Date(pickerYear, pickerMonth, 1).toLocaleDateString('en-US', { month: 'long' });
  const pickerYearLabel = isEthPicker ? `${ethiopianMonthInfo.year} ዓ.ም.` : String(pickerYear);

  // Year list shown in the year view (Gregorian or Ethiopian depending on mode)
  const pickerYearList = useMemo(() => {
    const base = isEthPicker ? ethiopianMonthInfo.year : pickerYear;
    return Array.from({ length: 21 }, (_, i) => base - 10 + i);
  }, [isEthPicker, pickerYear, ethiopianMonthInfo.year]);

  const handlePickYear = (year: number) => {
    if (isEthPicker) {
      const g = ethiopianToGregorian(year, 1, 1);
      setPickerYear(g.getFullYear());
      setPickerMonth(g.getMonth());
    } else {
      setPickerYear(year);
    }
    setPickerView('months');
  };

  const handlePickMonth = (monthIndex: number) => {
    if (isEthPicker) {
      const g = ethiopianToGregorian(ethiopianMonthInfo.year, monthIndex + 1, 1);
      jumpToMonth(g.getFullYear(), g.getMonth());
    } else {
      jumpToMonth(pickerYear, monthIndex);
    }
  };

  const handlePickGregorianDay = (day: number) => {
    setPickerDay(day);
    jumpToMonth(pickerYear, pickerMonth);
  };

  const handlePickEthiopianDay = (day: number) => {
    const g = ethiopianToGregorian(ethiopianMonthInfo.year, ethiopianMonthInfo.month, day);
    setPickerDay(day);
    jumpToMonth(g.getFullYear(), g.getMonth());
  };

  const renderDepartmentCards = () => {
    return departments.map((dept) => {
      const presenceRatio = dept.staffCount > 0 ? (dept.activeCount / dept.staffCount) * 100 : 0;
      
      return (
        <Card key={dept.name} className="overflow-hidden border border-border/40 hover:border-primary/30 shadow-sm hover:shadow-md transition-all duration-300 group">
          <CardHeader className="bg-gradient-to-r from-muted/30 to-muted/10 pb-3 border-b border-border/20">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold group-hover:text-primary transition-colors">{dept.name}</CardTitle>
                <CardDescription className="text-xs">
                  {dept.staffCount} staff member{dept.staffCount !== 1 ? 's' : ''}
                </CardDescription>
              </div>
              <div className="rounded-lg bg-primary/10 p-1.5 group-hover:bg-primary/20 transition-all">
                <Building2 className="h-4 w-4 text-primary" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {/* Presence Progress Bar */}
            <div className="mb-4 space-y-1">
              <div className="flex justify-between text-xs font-medium text-muted-foreground">
                <span>Presence Ratio</span>
                <span className="font-semibold text-primary">{Math.round(presenceRatio)}%</span>
              </div>
              <div className="w-full bg-muted/50 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-primary h-full rounded-full transition-all duration-500"
                  style={{ width: `${presenceRatio}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-2">
              <div className="p-1.5 rounded-lg bg-blue-500/5 hover:bg-blue-500/10 transition-colors">
                <div className="text-xl font-bold text-blue-600 dark:text-blue-400">{dept.activeCount}</div>
                <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Active</div>
              </div>
              <div className="p-1.5 rounded-lg bg-amber-500/5 hover:bg-amber-500/10 transition-colors">
                <div className="text-xl font-bold text-amber-600 dark:text-amber-400">{dept.patientCount}</div>
                <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Patients</div>
              </div>
              <div className="p-1.5 rounded-lg bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors">
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{dept.pendingTasks}</div>
                <div className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Tasks</div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="bg-muted/5 flex justify-between border-t border-border/10 py-3">
            <Button variant="outline" size="sm" onClick={() => handleViewDepartment(dept.name)} className="h-8 text-xs font-medium">
              View Dashboard
            </Button>
            <Button variant="ghost" size="sm" className="h-8 text-xs font-medium text-primary hover:text-primary/80">
              Live Status
            </Button>
          </CardFooter>
        </Card>
      );
    });
  };

  const renderStaffList = () => {
    if (filteredStaff.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          No staff members found matching your criteria
        </div>
      );
    }

    return filteredStaff.map((staff) => (
      <div key={staff.id} className="flex items-center justify-between p-4 border-b last:border-0 hover:bg-muted/10">
        <div className="flex items-center">
          <div className="relative">
            <Avatar className="h-10 w-10">
              <AvatarImage src={staff.avatar} alt={staff.name} />
              <AvatarFallback>{staff.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <span className={`absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ring-2 ring-white ${getStatusColor(staff.status)}`}>
              {staff.status === 'online' && (
                <span className="absolute inset-0 rounded-full animate-ping bg-green-400 opacity-75"></span>
              )}
            </span>
          </div>
          <div className="ml-4">
            <div className="font-medium">{staff.name}</div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Badge variant="outline" className={`${getRoleColor(staff.role)} capitalize`}>
                {staff.role}
              </Badge>
              {staff.department && <span>{staff.department}</span>}
              {staff.specialization && <span>• {staff.specialization}</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">
            {staff.assignedPatients || 0} patient{(staff.assignedPatients || 0) !== 1 ? 's' : ''}
          </Badge>
          <span className="text-sm text-muted-foreground">{staff.lastActive}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Actions</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleViewStaffDetails(staff.id)}>
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleAssignPatients(staff.id)}>
                Assign Patients
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate(`/${staff.role}`)}>
                Go to Dashboard
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    ));
  };

  return (
    <div className="container mx-auto py-6 max-w-7xl">
      <div className="flex flex-col md:flex-row justify-between items-start mb-8">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 p-2.5">
              <UserCog className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">Staff Control Center</h1>
          </div>
          <p className="text-muted-foreground mt-1 ml-14">Monitor and manage staff across departments</p>
          <div className="ml-14 mt-1">
            <EthiopianTimeDisplay className="" />
          </div>
        </div>
        <div className="mt-4 md:mt-0 flex space-x-2">
          <Button variant="outline" onClick={handleManageStaff} className="shadow-sm">
            <UserCog className="mr-2 h-4 w-4" />
            Manage Staff
          </Button>
          <Button className="shadow-sm bg-gradient-to-r from-primary to-primary/80">
            <Users className="mr-2 h-4 w-4" />
            Assign Tasks
          </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="staff">Staff Members</TabsTrigger>
          <TabsTrigger value="timesheets">Timesheets</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="clock-in-out">Clock In/Out</TabsTrigger>
          <TabsTrigger value="assignments">Patient Assignments</TabsTrigger>
          <TabsTrigger value="leave-management" className="relative">
            Leave Management
            {leaveNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-destructive text-primary-foreground text-xs rounded-full flex items-center justify-center">
                {leaveNotificationCount > 9 ? '9+' : leaveNotificationCount}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {/* Quick Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-emerald-500/10 to-emerald-600/5">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Total Staff</p>
                    <p className="text-2xl font-bold mt-1">{departmentSummary.totalStaff}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-500/10 p-2.5">
                    <Users className="h-5 w-5 text-emerald-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-blue-500/10 to-blue-600/5">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Active Now</p>
                    <p className="text-2xl font-bold mt-1">{departmentSummary.activeStaff}</p>
                  </div>
                  <div className="rounded-xl bg-blue-500/10 p-2.5">
                    <Activity className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-violet-500/10 to-violet-600/5">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Departments</p>
                    <p className="text-2xl font-bold mt-1">{departmentSummary.totalDepartments}</p>
                  </div>
                  <div className="rounded-xl bg-violet-500/10 p-2.5">
                    <BarChart3 className="h-5 w-5 text-violet-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-amber-500/10 to-amber-600/5">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Patients</p>
                    <p className="text-2xl font-bold mt-1">{departmentSummary.activeStaff > 0 ? departmentSummary.totalPatients : 0}</p>
                  </div>
                  <div className="rounded-xl bg-amber-500/10 p-2.5">
                    <Stethoscope className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {isLoading ? (
              Array(4).fill(0).map((_, index) => (
                <Card key={index} className="h-[180px] animate-pulse bg-muted/20">
                  <div className="p-4">
                    <div className="animate-pulse space-y-2">
                      <div className="h-4 bg-muted/40 rounded w-3/4"></div>
                      <div className="h-3 bg-muted/40 rounded w-1/2"></div>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              renderDepartmentCards()
            )}
          </div>
          
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Recent Activity</CardTitle>
                  <CardDescription>Live staff activity across all departments</CardDescription>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                  </span>
                  <span className="text-xs text-muted-foreground">Live</span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentActivity.length > 0 ? (
                  recentActivity.slice(0, 8).map((activity: any, index: number) => (
                    <div key={activity.id || index} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/30 transition-colors group">
                      <div className={`rounded-full p-2 ${
                        activity.action === 'Clocked Out' ? 'bg-orange-500/10' : 'bg-green-500/10'
                      }`}>
                        {activity.action === 'Clocked Out' ? (
                          <Clock className="h-3.5 w-3.5 text-orange-500" />
                        ) : (
                          <Activity className="h-3.5 w-3.5 text-green-500" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{activity.name}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 capitalize">{activity.role || 'staff'}</Badge>
                          <span className="text-xs text-muted-foreground">
                            {activity.action} at {(() => {
                              try {
                                const d = new Date(activity.time);
                                return isNaN(d.getTime()) ? activity.time : d.toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: true
                                });
                              } catch (e) {
                                return activity.time;
                              }
                            })()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    <Activity className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No recent activity recorded today</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="staff" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <CardTitle>Staff Directory</CardTitle>
                <div className="flex items-center space-x-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 gap-1">
                        <Filter className="h-3.5 w-3.5" />
                        {activeFilter ? `Filter: ${activeFilter}` : 'Filter'}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setActiveFilter(null)}>
                        All Staff
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveFilter('doctor')}>
                        Doctors
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveFilter('nurse')}>
                        Nurses
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveFilter('lab')}>
                        Lab Staff
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setActiveFilter('reception')}>
                        Reception
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="search"
                      placeholder="Search staff..."
                      className="w-[200px] pl-8 h-8"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex items-center justify-center p-8">
                  <div className="animate-spin mr-2">
                    <Clock className="h-5 w-5 text-muted-foreground/50" />
                  </div>
                  <span>Loading staff directory...</span>
                </div>
              ) : (
                renderStaffList()
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timesheets" className="space-y-4">
          <Suspense fallback={<ComponentLoader />}>
            <TimesheetDashboard />
          </Suspense>
        </TabsContent>

        <TabsContent value="clock-in-out" className="space-y-4">
          <Suspense fallback={<ComponentLoader />}>
            <MergedAttendanceView />
          </Suspense>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-6">
          
          {/* Today's Live Attendance Stats */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-emerald-500/15 to-emerald-600/5 hover:shadow-md transition-all duration-300 group">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Present</p>
                    <p className="text-3xl font-black mt-0.5 text-emerald-700 dark:text-emerald-300">{todayStats.present}</p>
                  </div>
                  <div className="rounded-xl bg-emerald-500/15 p-2 group-hover:bg-emerald-500/25 transition-colors">
                    <CheckCircle className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                </div>
                {todayStats.total > 0 && (
                  <div className="mt-2">
                    <div className="w-full bg-emerald-200/30 dark:bg-emerald-900/30 rounded-full h-1">
                      <div className="bg-emerald-500 h-full rounded-full transition-all duration-700 ease-out" style={{ width: `${Math.min(100, (todayStats.present / todayStats.total) * 100)}%` }} />
                    </div>
                    <p className="text-[10px] text-emerald-600/70 mt-1">{todayStats.total > 0 ? Math.round((todayStats.present / todayStats.total) * 100) : 0}% of staff</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-rose-500/15 to-rose-600/5 hover:shadow-md transition-all duration-300 group">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Absent</p>
                    <p className="text-3xl font-black mt-0.5 text-rose-700 dark:text-rose-300">{todayStats.absent}</p>
                  </div>
                  <div className="rounded-xl bg-rose-500/15 p-2 group-hover:bg-rose-500/25 transition-colors">
                    <XCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-amber-500/15 to-amber-600/5 hover:shadow-md transition-all duration-300 group">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Late</p>
                    <p className="text-3xl font-black mt-0.5 text-amber-700 dark:text-amber-300">{todayStats.late}</p>
                  </div>
                  <div className="rounded-xl bg-amber-500/15 p-2 group-hover:bg-amber-500/25 transition-colors">
                    <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-violet-500/15 to-violet-600/5 hover:shadow-md transition-all duration-300 group">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold text-violet-600 dark:text-violet-400 uppercase tracking-wider">Overtime</p>
                    <p className="text-3xl font-black mt-0.5 text-violet-700 dark:text-violet-300">{todayStats.overtime}</p>
                  </div>
                  <div className="rounded-xl bg-violet-500/15 p-2 group-hover:bg-violet-500/25 transition-colors">
                    <TrendingUp className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-blue-500/15 to-blue-600/5 hover:shadow-md transition-all duration-300 group">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Total Staff</p>
                    <p className="text-3xl font-black mt-0.5 text-blue-700 dark:text-blue-300">{todayStats.total}</p>
                  </div>
                  <div className="rounded-xl bg-blue-500/15 p-2 group-hover:bg-blue-500/25 transition-colors">
                    <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-slate-500/15 to-slate-600/5 hover:shadow-md transition-all duration-300 group">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Avg Hours</p>
                    <p className="text-3xl font-black mt-0.5 text-slate-700 dark:text-slate-300">{todayStats.avgHours.toFixed(1)}<span className="text-base font-medium text-slate-500">h</span></p>
                  </div>
                  <div className="rounded-xl bg-slate-500/15 p-2 group-hover:bg-slate-500/25 transition-colors">
                    <Clock className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Attendance Calendar Card */}
          <Card className="overflow-hidden border border-border/40 shadow-sm">
            <CardHeader className="bg-gradient-to-r from-muted/40 to-transparent pb-4 border-b border-border/20">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-primary/10 p-2.5">
                    <Calendar className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-semibold">Staff Attendance Matrix</CardTitle>
                    <CardDescription className="text-xs mt-0.5">Full month view — Row: Staff | Columns: Dates</CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Department Filter */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs">
                        <Filter className="h-3 w-3" />
                        {attendanceDeptFilter === 'all' ? 'All Depts' : attendanceDeptFilter}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleDeptFilterChange('all')}>All Departments</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDeptFilterChange('General')}>General</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDeptFilterChange('Laboratory')}>Laboratory</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDeptFilterChange('Nursing')}>Nursing</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDeptFilterChange('Reception')}>Reception</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  {/* Print Monthly Report (full month on one page) */}
                  <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={handlePrintAttendance}>
                    <Printer className="h-3 w-3" />
                    Print Monthly
                  </Button>
                  {/* Export CSV Button */}
                  <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={handleExportAttendanceCSV}>
                    <Download className="h-3 w-3" />
                    Export CSV
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 md:p-6">
              {/* Month Navigation */}
              <div className="flex items-center justify-between mb-5">
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="h-9 px-4 text-sm font-medium hover:bg-muted/50"
                  onClick={() => handleMonthChange('prev')}
                  disabled={isLoadingMonthlyData}
                >
                  ← Previous
                </Button>
                <div className="flex flex-col items-center gap-2">
                  <div className="relative flex items-center gap-2" ref={monthPickerRef}>
                    <button
                      type="button"
                      onClick={() => {
                        setPickerYear(currentMonth.getFullYear());
                        setPickerMonth(currentMonth.getMonth());
                        setPickerDay(null);
                        setPickerView('days');
                        setShowMonthPicker((v) => !v);
                      }}
                      className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-lg font-semibold transition-colors hover:bg-muted/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      aria-haspopup="dialog"
                      aria-expanded={showMonthPicker}
                    >
                      <Calendar className="h-4 w-4 text-primary" />
                      <span>{currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
                      <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${showMonthPicker ? 'rotate-180' : ''}`} />
                    </button>
                    {isLoadingMonthlyData && (
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
                    )}

                    {/* Calendar-style date picker */}
                    {showMonthPicker && (
                      <div className="absolute left-1/2 top-full z-50 mt-2 w-80 -translate-x-1/2 rounded-xl border border-border/60 bg-popover p-3 shadow-xl">
                        {/* Header */}
                        <div className="mb-3 flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => stepPickerMonth(-1)}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                            aria-label="Previous month"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setPickerView((v) => (v === 'months' ? 'days' : 'months'))}
                              className={`rounded-md px-2.5 py-1 text-sm font-semibold transition-colors hover:bg-muted ${
                                pickerView === 'months' ? 'bg-muted' : ''
                              }`}
                            >
                              {pickerMonthLabel}
                            </button>
                            <button
                              type="button"
                              onClick={() => setPickerView((v) => (v === 'years' ? 'days' : 'years'))}
                              className={`rounded-md px-2.5 py-1 text-sm font-semibold transition-colors hover:bg-muted ${
                                pickerView === 'years' ? 'bg-muted' : ''
                              }`}
                            >
                              {pickerYearLabel}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => stepPickerMonth(1)}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                            aria-label="Next month"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>

                        {pickerView === 'days' && (
                          <>
                            {/* Weekday header */}
                            <div className="grid grid-cols-7 gap-1 pb-1">
                              {(isEthPicker
                                ? ['እሁ', 'ሰኞ', 'ማክ', 'ረቡ', 'ሐሙ', 'ዓር', 'ቅዳ']
                                : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
                              ).map((w) => (
                                <div key={w} className="text-center text-[10px] font-semibold uppercase text-muted-foreground">
                                  {w}
                                </div>
                              ))}
                            </div>
                            {/* Day cells */}
                            <div className="grid grid-cols-7 gap-1">
                              {(isEthPicker ? ethiopianMonthInfo.cells : gregorianMonthCells).map((day, idx) => {
                                if (day === null) return <div key={`blank-${idx}`} className="h-8" />;
                                const isSelectedDay = pickerDay === day;
                                const isToday = isEthPicker
                                  ? ethiopianToGregorian(ethiopianMonthInfo.year, ethiopianMonthInfo.month, day).toDateString() ===
                                    new Date().toDateString()
                                  : pickerYear === new Date().getFullYear() &&
                                    pickerMonth === new Date().getMonth() &&
                                    day === new Date().getDate();
                                return (
                                  <button
                                    key={day}
                                    type="button"
                                    onClick={() => (isEthPicker ? handlePickEthiopianDay(day) : handlePickGregorianDay(day))}
                                    className={`h-8 rounded-md text-sm font-medium transition-colors ${
                                      isSelectedDay
                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                        : isToday
                                        ? 'bg-accent text-accent-foreground'
                                        : 'text-foreground hover:bg-muted'
                                    }`}
                                  >
                                    {day}
                                  </button>
                                );
                              })}
                            </div>
                          </>
                        )}

                        {pickerView === 'months' && (
                          <div className="grid grid-cols-3 gap-1.5">
                            {(isEthPicker ? ETHIOPIAN_MONTHS : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']).map(
                              (m, idx) => {
                                const isSelected = isEthPicker
                                  ? idx === ethiopianMonthInfo.month - 1
                                  : pickerYear === currentMonth.getFullYear() && idx === currentMonth.getMonth();
                                const isThisMonth = isEthPicker
                                  ? ethiopianMonthInfo.year === gregorianToEthiopian(new Date()).year &&
                                    idx === gregorianToEthiopian(new Date()).month - 1
                                  : pickerYear === new Date().getFullYear() && idx === new Date().getMonth();
                                return (
                                  <button
                                    key={`${m}-${idx}`}
                                    type="button"
                                    onClick={() => handlePickMonth(idx)}
                                    className={`rounded-md py-2 text-sm font-medium transition-colors ${
                                      isSelected
                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                        : isThisMonth
                                        ? 'bg-accent text-accent-foreground'
                                        : 'text-foreground hover:bg-muted'
                                    }`}
                                  >
                                    {m}
                                  </button>
                                );
                              }
                            )}
                          </div>
                        )}

                        {pickerView === 'years' && (
                          <div className="grid max-h-56 grid-cols-3 gap-1.5 overflow-y-auto">
                            {pickerYearList.map((y) => {
                              const isSelected = isEthPicker ? y === ethiopianMonthInfo.year : y === pickerYear;
                              return (
                                <button
                                  key={y}
                                  type="button"
                                  onClick={() => handlePickYear(y)}
                                  className={`rounded-md py-2 text-sm font-medium transition-colors ${
                                    isSelected
                                      ? 'bg-primary text-primary-foreground shadow-sm'
                                      : 'text-foreground hover:bg-muted'
                                  }`}
                                >
                                  {y}
                                  {isEthPicker ? ' ዓ.ም.' : ''}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="mt-3 flex justify-between border-t border-border/50 pt-2">
                          <button
                            type="button"
                            onClick={() => jumpToMonth(new Date().getFullYear(), new Date().getMonth())}
                            className="rounded-md px-2 py-1 text-xs font-medium text-primary hover:bg-primary/10"
                          >
                            Today
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowMonthPicker(false)}
                            className="rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  {/* Calendar toggle for the printable monthly report */}
                  <div className="inline-flex items-center gap-1 rounded-lg border border-border/60 bg-muted/30 p-0.5">
                    <span className="px-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Print</span>
                    <button
                      type="button"
                      onClick={() => setPrintCalendar('greg')}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                        printCalendar === 'greg' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Gregorian
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintCalendar('eth')}
                      className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                        printCalendar === 'eth' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      ዓ.ም. Habesha
                    </button>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="h-9 px-4 text-sm font-medium hover:bg-muted/50"
                  onClick={() => handleMonthChange('next')}
                  disabled={isLoadingMonthlyData}
                >
                  Next →
                </Button>
              </div>

              {/* Data Source Info - Collapsible */}
              <details className="mb-4 group">
                <summary className="cursor-pointer text-xs font-medium text-primary/70 hover:text-primary flex items-center gap-1.5 py-1">
                  <svg className="w-3.5 h-3.5 transition-transform group-open:rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                  Data Source Information
                </summary>
                <div className="mt-2 bg-primary/5 border border-primary/20 rounded-lg p-3 text-xs text-primary/80 space-y-1">
                  <p>• <strong>Today:</strong> Real-time data from current session</p>
                  <p>• <strong>Past dates:</strong> Historical data from monthly API (shows "N" if no data)</p>
                  <p>• <strong>Future dates:</strong> Marked as "-" (not yet occurred)</p>
                  <p>• <strong>Sundays:</strong> Automatically marked as non-working days (W)</p>
                </div>
              </details>

              {/* Attendance Matrix Table */}
              <div className="overflow-x-auto rounded-lg border border-border/30">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-muted/30">
                      <th className="border-r border-b border-border/20 px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground sticky left-0 z-20 bg-muted/30 min-w-[180px]">
                        Staff Member
                      </th>
                      <th className="border-r border-b border-border/20 px-2 py-2.5 text-center text-xs font-semibold text-muted-foreground sticky left-[180px] z-20 bg-muted/30 min-w-[80px]">
                        Role
                      </th>
                      {/* Date columns */}
                      {(() => {
                        const year = currentMonth.getFullYear();
                        const month = currentMonth.getMonth();
                        const daysInMonth = new Date(year, month + 1, 0).getDate();
                        
                        return Array.from({ length: daysInMonth }, (_, i) => {
                          const date = new Date(year, month, i + 1);
                          const isToday = date.toDateString() === new Date().toDateString();
                          const isWeekend = date.getDay() === 0;
                          
                          return (
                            <th key={i} className={`border-r border-b border-border/20 px-0 py-1.5 text-center min-w-[36px] ${
                              isToday ? 'bg-primary/15' : 
                              isWeekend ? 'bg-slate-100 dark:bg-slate-800/50' : 
                              'bg-muted/30'
                            }`}>
                              <div className="flex flex-col items-center leading-tight">
                                <span className={`text-[9px] font-medium ${isWeekend ? 'text-muted-foreground/50' : 'text-muted-foreground/70'}`}>
                                  {date.toLocaleDateString('en-US', { weekday: 'narrow' })}
                                </span>
                                <span className={`text-xs font-bold ${isToday ? 'text-primary' : isWeekend ? 'text-muted-foreground/40' : 'text-muted-foreground'}`}>
                                  {date.getDate()}
                                </span>
                              </div>
                            </th>
                          );
                        });
                      })()}
                      <th className="border-b border-border/20 px-3 py-2.5 text-center text-xs font-semibold text-muted-foreground bg-muted/40 min-w-[110px]">
                        Rate
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingMonthlyData ? (
                      <tr>
                        <td colSpan={35} className="px-4 py-12 text-center">
                          <div className="flex flex-col items-center gap-3">
                            <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
                            <span className="text-sm text-muted-foreground">Loading attendance data...</span>
                          </div>
                        </td>
                      </tr>
                    ) : (attendanceData && attendanceData.length > 0) ? (
                      attendanceData
                        .filter(staff => attendanceDeptFilter === 'all' || staff.department === attendanceDeptFilter)
                        .map((staff) => {
                        const monthAttendance = calculateMonthAttendance(staff);
                        const attendanceRate = monthAttendance.total > 0 ? Math.round((monthAttendance.present / monthAttendance.total) * 100) : 0;
                        
                        return (
                          <tr key={staff.userId} className="hover:bg-muted/5 transition-colors">
                            {/* Staff Name */}
                            <td className="border-r border-b border-border/10 px-3 py-2 sticky left-0 z-10 bg-background">
                              <div className="flex items-center gap-2.5">
                                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                                  staff.status === 'present' ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50' :
                                  staff.status === 'offline' ? 'bg-slate-400' :
                                  'bg-rose-500'
                                }`} />
                                <span className="font-medium text-sm truncate max-w-[140px]">{staff.userName}</span>
                              </div>
                            </td>
                            
                            {/* Role */}
                            <td className="border-r border-b border-border/10 px-2 py-2 text-center sticky left-[180px] z-10 bg-background">
                              <Badge variant="outline" className="capitalize text-[10px] px-1.5 py-0">
                                {staff.userRole}
                              </Badge>
                            </td>
                            
                            {/* Date cells */}
                            {(() => {
                              const year = currentMonth.getFullYear();
                              const month = currentMonth.getMonth();
                              const daysInMonth = new Date(year, month + 1, 0).getDate();
                              
                              return Array.from({ length: daysInMonth }, (_, i) => {
                                const date = new Date(year, month, i + 1);
                                const isToday = date.toDateString() === new Date().toDateString();
                                const isWeekend = date.getDay() === 0;
                                const isFuture = date > new Date() && !isToday;
                                
                                const attendanceStatus = getAttendanceStatus(staff, date);
                                const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                                const dayData = (staff as any).dailyAttendance ? (staff as any).dailyAttendance[dateKey] : null;

                                let tooltipText = '';
                                if (dayData && dayData.status !== 'weekend' && dayData.status !== 'future' && dayData.status !== 'absent') {
                                  tooltipText = `${dayData.status?.toUpperCase() || 'N/A'}\nIn: ${dayData.clockInTime || '-'}\nOut: ${dayData.clockOutTime || '-'}\nHours: ${dayData.workHours ? dayData.workHours.toFixed(1) : '0'}h`;
                                  if (dayData.overtimeHours > 0) tooltipText += `\nOT: ${dayData.overtimeHours.toFixed(1)}h`;
                                } else if (isWeekend) {
                                  tooltipText = 'Sunday — Non-working day';
                                } else if (isFuture) {
                                  tooltipText = 'Future date';
                                } else if (attendanceStatus === 'absent') {
                                  tooltipText = 'Absent — No check-in recorded';
                                } else {
                                  tooltipText = 'No data available';
                                }
                                
                                // Cell content and styling
                                let cellContent = '';
                                let cellClass = '';
                                
                                if (isFuture) {
                                  cellContent = '—';
                                  cellClass = 'text-muted-foreground/20';
                                } else if (isWeekend) {
                                  cellContent = '•';
                                  cellClass = 'bg-slate-50 dark:bg-slate-800/30 text-slate-300 dark:text-slate-600';
                                } else if (attendanceStatus === 'present') {
                                  cellContent = '✓';
                                  cellClass = 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 font-bold';
                                } else if (attendanceStatus === 'overtime-complete' || attendanceStatus === 'overtime-checkin') {
                                  cellContent = 'OT';
                                  cellClass = 'bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400 font-bold text-[10px]';
                                } else if (attendanceStatus === 'late') {
                                  cellContent = 'L';
                                  cellClass = 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 font-bold';
                                } else if (attendanceStatus === 'absent') {
                                  cellContent = '✗';
                                  cellClass = 'bg-rose-50 dark:bg-rose-950/30 text-rose-500 dark:text-rose-400 font-bold';
                                } else {
                                  cellContent = '·';
                                  cellClass = 'bg-slate-50 dark:bg-slate-800/20 text-muted-foreground/40';
                                }
                                
                                return (
                                  <td 
                                    key={i} 
                                    title={tooltipText}
                                    className={`border-r border-b border-border/10 p-0 text-center text-xs cursor-default transition-colors hover:opacity-80 ${cellClass} ${
                                      isToday ? 'ring-1 ring-primary/40 ring-inset' : ''
                                    }`}
                                    style={{ width: '36px', height: '32px' }}
                                  >
                                    {cellContent}
                                  </td>
                                );
                              });
                            })()}
                            
                            {/* Attendance Rate */}
                            <td className="border-b border-border/10 px-2 py-2 bg-muted/5">
                              <div className="flex flex-col gap-1">
                                <div className="flex justify-between items-baseline">
                                  <span className="text-xs font-semibold">{monthAttendance.present}/{monthAttendance.total}</span>
                                  <span className={`text-xs font-bold ${
                                    attendanceRate >= 85 ? 'text-emerald-600 dark:text-emerald-400' :
                                    attendanceRate >= 70 ? 'text-amber-600 dark:text-amber-400' :
                                    'text-rose-600 dark:text-rose-400'
                                  }`}>{attendanceRate}%</span>
                                </div>
                                <div className="w-full bg-muted/50 rounded-full h-1 overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full transition-all duration-500 ${
                                      attendanceRate >= 85 ? 'bg-emerald-500' :
                                      attendanceRate >= 70 ? 'bg-amber-500' :
                                      'bg-rose-500'
                                    }`}
                                    style={{ width: `${Math.min(100, attendanceRate)}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={35} className="px-4 py-12 text-center">
                          <div className="flex flex-col items-center gap-2">
                            <Calendar className="h-10 w-10 text-muted-foreground/30" />
                            <p className="text-sm text-muted-foreground">No attendance data available for this month</p>
                            <p className="text-xs text-muted-foreground/50">Try selecting a different month or check if clock-in records exist</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                  
                  {/* Footer Summary Row */}
                  {!isLoadingMonthlyData && attendanceData && attendanceData.length > 0 && (
                    <tfoot>
                      <tr className="bg-muted/20 border-t-2 border-border/30">
                        <td colSpan={2} className="px-3 py-2.5 text-xs font-bold text-muted-foreground sticky left-0 z-10 bg-muted/20">
                          Daily Totals
                        </td>
                        {(() => {
                          const year = currentMonth.getFullYear();
                          const month = currentMonth.getMonth();
                          const daysInMonth = new Date(year, month + 1, 0).getDate();
                          const filteredData = attendanceData.filter(s => attendanceDeptFilter === 'all' || s.department === attendanceDeptFilter);
                          
                          return Array.from({ length: daysInMonth }, (_, i) => {
                            const date = new Date(year, month, i + 1);
                            const isWeekend = date.getDay() === 0;
                            const isFuture = date > new Date();
                            
                            if (isFuture) return <td key={i} className="border-r border-border/10 px-0 py-2.5 text-center text-[10px] text-muted-foreground/30">—</td>;
                            if (isWeekend) return <td key={i} className="border-r border-border/10 px-0 py-2.5 text-center text-[10px] text-muted-foreground/30 bg-slate-50 dark:bg-slate-800/30">•</td>;
                            
                            let presentCount = 0;
                            filteredData.forEach(staff => {
                              const status = getAttendanceStatus(staff, date);
                              if (status === 'present' || status === 'late' || status === 'overtime-complete' || status === 'overtime-checkin' || status === 'partial' || status === 'early-clock-out') {
                                presentCount++;
                              }
                            });
                            
                            return (
                              <td key={i} className="border-r border-border/10 px-0 py-2.5 text-center">
                                <span className={`text-xs font-bold ${
                                  presentCount >= filteredData.length * 0.8 ? 'text-emerald-600 dark:text-emerald-400' :
                                  presentCount >= filteredData.length * 0.5 ? 'text-amber-600 dark:text-amber-400' :
                                  'text-rose-600 dark:text-rose-400'
                                }`}>
                                  {presentCount}
                                </span>
                              </td>
                            );
                          });
                        })()}
                        <td className="px-3 py-2.5 text-center bg-muted/30">
                          <span className="text-xs font-bold text-primary">
                            {(() => {
                              let totalPresent = 0, totalPossible = 0;
                              const filteredData = attendanceData.filter(s => attendanceDeptFilter === 'all' || s.department === attendanceDeptFilter);
                              filteredData.forEach(staff => {
                                const m = calculateMonthAttendance(staff);
                                totalPresent += m.present;
                                totalPossible += m.total;
                              });
                              return totalPossible > 0 ? `${Math.round((totalPresent / totalPossible) * 100)}%` : '0%';
                            })()}
                          </span>
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-center gap-4 mt-5 pt-4 border-t border-border/20">
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-5 rounded bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">✓</div>
                  <span className="text-xs text-muted-foreground">Present</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-5 rounded bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-500 dark:text-rose-400 text-[10px] font-bold">✗</div>
                  <span className="text-xs text-muted-foreground">Absent</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-5 rounded bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 text-[10px] font-bold">L</div>
                  <span className="text-xs text-muted-foreground">Late</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-5 rounded bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 flex items-center justify-center text-violet-600 dark:text-violet-400 text-[9px] font-bold">OT</div>
                  <span className="text-xs text-muted-foreground">Overtime</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-5 rounded bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-300 dark:text-slate-600 text-[10px]">•</div>
                  <span className="text-xs text-muted-foreground">Sunday</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-5 rounded bg-slate-50 dark:bg-slate-800/20 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-muted-foreground/40 text-[10px]">·</div>
                  <span className="text-xs text-muted-foreground">No Data</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="assignments" className="space-y-4">
          <Suspense fallback={<ComponentLoader />}>
            <PatientAssignmentInterface />
          </Suspense>
        </TabsContent>

        <TabsContent value="leave-management" className="space-y-4">
          <Suspense fallback={<ComponentLoader />}>
            <LeaveManagement />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default StaffControlCenter; 
