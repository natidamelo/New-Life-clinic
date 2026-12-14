import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/use-toast';
import nurseTaskService from '../../services/nurseTaskService';
import depoInjectionService from '../../services/depoInjectionService';
import { 
  RefreshCw, 
  Search, 
  Filter, 
  Syringe, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  User,
  Calendar,
  FileText,
  Globe,
  Wallet,
  X,
  Inbox,
  ListChecks,
  Timer
} from 'lucide-react';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';

interface InjectionTask {
  _id: string;
  id?: string;
  patientId: string;
  patientName: string;
  taskType: string;
  description: string;
  status: string;
  priority: string;
  assignedBy: string;
  assignedByName: string;
  assignedTo?: string;
  assignedToName?: string;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  notes?: string;
  serviceName?: string;
  metadata?: {
    serviceCategory?: string;
    invoiceId?: string;
    serviceId?: string;
  };
  paymentStatus?: string;
  paidAt?: Date;
  medicationDetails?: any;
}

const InjectionDashboard: React.FC = () => {
  const { user, getToken } = useAuth();
  const { toast } = useToast();
  
  const [tasks, setTasks] = useState<InjectionTask[]>([]);
  const [depoSchedules, setDepoSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');

  // Fetch injection tasks
  const fetchInjectionTasks = async () => {
    try {
      setLoading(true);
      const token = getToken();
      
      if (!token) {
        throw new Error('No authentication token available');
      }

      const [filteredTasks, depoSchedulesData] = await Promise.all([
        nurseTaskService.getInjectionTasks(token, {
          status: statusFilter === 'all' ? undefined : statusFilter
        }),
        depoInjectionService.getUpcomingInjections(30).catch(() => [])
      ]);

      setDepoSchedules(depoSchedulesData);
      
      const unpaidTasks = filteredTasks.filter(t => t.paymentStatus === 'unpaid');
      if (unpaidTasks.length > 0) {
        const uniquePatientIds = [...new Set(unpaidTasks.map(t => t.patientId).filter(Boolean))];
        const invoicesByPatient: Record<string, any[]> = {};
        
        await Promise.all(uniquePatientIds.map(async (patientId) => {
          try {
            const res = await fetch(`/api/billing/invoices?patientId=${patientId}`, {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
              const response = await res.json();
              invoicesByPatient[patientId] = response.data || response;
            }
          } catch { /* skip */ }
        }));

        await Promise.all(unpaidTasks.map(async (task) => {
          try {
            let invoice = null;
            
            if (task.metadata?.invoiceId) {
              const invoices = invoicesByPatient[task.patientId] || [];
              invoice = invoices.find(inv => inv._id === task.metadata.invoiceId);
            }
            
            if (!invoice) {
              const invoices = invoicesByPatient[task.patientId] || [];
              invoice = invoices.find(inv => 
                inv.items?.some(item => 
                  item.description?.toLowerCase().includes('injection') ||
                  item.serviceName?.toLowerCase().includes('injection')
                )
              ) || invoices.find(inv => inv.status === 'paid' || inv.amountPaid >= inv.total);
            }
            
            if (invoice && (invoice.status === 'paid' || invoice.amountPaid >= invoice.total)) {
              const updateResponse = await fetch(`/api/nurse-tasks/${task._id}`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                  paymentStatus: 'paid',
                  paidAt: new Date(),
                  paymentMethod: invoice.paymentMethod || 'cash',
                  'metadata.invoiceId': invoice._id
                })
              });
              
              if (updateResponse.ok) {
                task.paymentStatus = 'paid';
                task.paidAt = new Date();
              }
            }
          } catch { /* skip */ }
        }));
      }
      
      // Sort by priority and creation date
      const sortedTasks = filteredTasks.sort((a, b) => {
        const priorityOrder = { 'URGENT': 4, 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
        const aPriority = priorityOrder[a.priority as keyof typeof priorityOrder] || 0;
        const bPriority = priorityOrder[b.priority as keyof typeof priorityOrder] || 0;
        
        if (aPriority !== bPriority) {
          return bPriority - aPriority; // Higher priority first
        }
        
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(); // Newer first
      });
      
      setTasks(sortedTasks as InjectionTask[]);
    } catch (error: any) {
      console.error('❌ Error fetching injection tasks:', error);
      toast({
        title: "Error",
        description: "Failed to fetch injection tasks",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInjectionTasks();
  }, [statusFilter]);

  // Filter tasks based on search term + status + priority + payment
  const PAID_STATES = ['paid', 'fully_paid', 'complete'];
  const PARTIAL_STATES = ['partial', 'partially_paid'];
  const filteredTasks = tasks.filter(task => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      !term ||
      task.patientName?.toLowerCase().includes(term) ||
      task.description?.toLowerCase().includes(term) ||
      task.serviceName?.toLowerCase().includes(term);

    const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;

    const pay = (task.paymentStatus || '').toLowerCase();
    const matchesPayment =
      paymentFilter === 'all' ||
      (paymentFilter === 'paid' && PAID_STATES.includes(pay)) ||
      (paymentFilter === 'partial' && PARTIAL_STATES.includes(pay)) ||
      (paymentFilter === 'unpaid' && !PAID_STATES.includes(pay) && !PARTIAL_STATES.includes(pay));

    return matchesSearch && matchesPriority && matchesPayment;
  });

  const isPaidStatus = (s?: string) => PAID_STATES.includes((s || '').toLowerCase());
  const isPartialStatus = (s?: string) => PARTIAL_STATES.includes((s || '').toLowerCase());

  const hasActiveFilters =
    searchTerm !== '' || statusFilter !== 'all' || priorityFilter !== 'all' || paymentFilter !== 'all';

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setPaymentFilter('all');
  };

  // Clicking a stat card applies that filter
  const applyStatFilter = (key: string) => {
    setSearchTerm('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setPaymentFilter('all');
    if (['PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].includes(key)) {
      setStatusFilter(key);
    } else if (key === 'URGENT') {
      setPriorityFilter('URGENT');
    } else if (key === 'PAID') {
      setPaymentFilter('paid');
    } else if (key === 'UNPAID') {
      setPaymentFilter('unpaid');
    }
  };

  // Calculate statistics
  const stats = {
    total: tasks.length,
    pending: tasks.filter(t => t.status === 'PENDING').length,
    inProgress: tasks.filter(t => t.status === 'IN_PROGRESS').length,
    completed: tasks.filter(t => t.status === 'COMPLETED').length,
    urgent: tasks.filter(t => t.priority === 'URGENT' && t.status !== 'COMPLETED').length,
    paid: tasks.filter(t => t.paymentStatus === 'paid' || t.paymentStatus === 'fully_paid' || t.paymentStatus === 'complete').length,
    unpaid: tasks.filter(t => t.paymentStatus !== 'paid' && t.paymentStatus !== 'fully_paid' && t.paymentStatus !== 'complete' && t.paymentStatus !== 'partial' && t.paymentStatus !== 'partially_paid').length
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT': return 'bg-red-600 text-white border-red-700';
      case 'HIGH': return 'bg-orange-500 text-white border-orange-600';
      case 'MEDIUM': return 'bg-amber-400 text-amber-950 border-amber-500';
      case 'LOW': return 'bg-blue-100 text-blue-800 border-blue-300';
      default: return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'COMPLETED': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'CANCELLED': return 'bg-slate-200 text-slate-700 border-slate-300';
      default: return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  const getPaymentStatusColor = (paymentStatus?: string) => {
    switch ((paymentStatus || '').toLowerCase()) {
      case 'paid':
      case 'fully_paid':
      case 'complete': return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case 'partial':
      case 'partially_paid': return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'unpaid':
      case 'pending':
      case 'payment_required': return 'bg-red-100 text-red-800 border-red-300';
      default: return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No authentication token available');
      }
      
      // Use the medication administration endpoint for proper inventory deduction
      const response = await fetch('/api/medication-administration/administer-dose', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          taskId: taskId,
          day: 1,
          timeSlot: '09:00',
          notes: 'Injection administered successfully'
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to administer injection');
      }

      const result = await response.json();
      
      // Show success message with inventory details
      let successMessage = "Injection administered successfully!";
      if (result.data?.inventoryDeducted && result.data?.inventoryDetails) {
        const { itemsDeducted, warning: inventoryWarning } = result.data.inventoryDetails;
        if (inventoryWarning) {
          successMessage += `\n⚠️ ${inventoryWarning}`;
        } else if (itemsDeducted && itemsDeducted.length > 0) {
          const deductionSummary = itemsDeducted.map((item: any) => 
            `${item.name}: ${item.quantityDeducted} unit (${item.previousQuantity} → ${item.newQuantity})`
          ).join(', ');
          successMessage += `\n📦 Inventory deducted: ${deductionSummary}`;
        }
      } else {
        successMessage += `\n⚠️ No inventory deduction recorded`;
      }

      // Check if this was a Depo injection and provide additional feedback
      const task = tasks.find(t => t._id === taskId);
      if (task && task.description.toLowerCase().includes('depo')) {
        const nextInjectionDate = new Date(new Date().getTime() + (84 * 24 * 60 * 60 * 1000));
        successMessage += `\n💉 Depo injection schedule updated automatically!`;
        successMessage += `\n📅 Next injection scheduled for: ${nextInjectionDate.toLocaleDateString()}`;
        successMessage += `\n📅 (12 weeks from today)`;
      }
      
      toast({
        title: "Success",
        description: successMessage,
      });
      
      fetchInjectionTasks(); // Refresh the list
    } catch (error: any) {
      console.error('Error administering injection:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to administer injection",
        variant: "destructive"
      });
    }
  };

  // Function to sync all payment statuses
  const handleSyncAllPayments = async () => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No authentication token available');
      }
      let updatedCount = 0;
      
      for (const task of tasks) {
        if (task.paymentStatus === 'unpaid') {
          try {
            let invoice = null;
            
            // Method 1: Use metadata.invoiceId if available
            if (task.metadata?.invoiceId) {
              const invoiceResponse = await fetch(`/api/billing/invoices/${task.metadata.invoiceId}`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              if (invoiceResponse.ok) {
                invoice = await invoiceResponse.json();
              }
            }
            
            // Method 2: Find invoice by patient if metadata method failed
            if (!invoice) {
              const invoicesResponse = await fetch(`/api/billing/invoices?patientId=${task.patientId}`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              if (invoicesResponse.ok) {
                const response = await invoicesResponse.json();
                const invoices = response.data || response;
                
                // Find invoice with injection service or any paid invoice
                invoice = invoices.find(inv => 
                  (inv.items && inv.items.some(item => 
                    (item.description && item.description.toLowerCase().includes('injection')) ||
                    (item.serviceName && item.serviceName.toLowerCase().includes('injection'))
                  )) ||
                  (inv.status === 'paid' || inv.amountPaid >= inv.total)
                );
              }
            }
            
            if (invoice && (invoice.status === 'paid' || invoice.amountPaid >= invoice.total)) {
              const updateResponse = await fetch(`/api/nurse-tasks/${task._id}`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                  paymentStatus: 'paid',
                  paidAt: new Date(),
                  paymentMethod: invoice.paymentMethod || 'cash',
                  'metadata.invoiceId': invoice._id
                })
              });
              
              if (updateResponse.ok) {
                updatedCount++;
              }
            }
          } catch (error) {
            console.log(`⚠️ Could not sync payment for task ${task._id}:`, error);
          }
        }
      }
      
      if (updatedCount > 0) {
        toast({
          title: "Success",
          description: `Updated payment status for ${updatedCount} tasks`,
        });
        
        // Refresh tasks
        fetchInjectionTasks();
      } else {
        toast({
          title: "Info",
          description: "No payment status updates needed",
        });
      }
      
    } catch (error: any) {
      console.error('Error syncing all payments:', error);
      toast({
        title: "Error",
        description: "Failed to sync payment statuses",
        variant: "destructive"
      });
    }
  };

  // Function to manually sync payment status for a task
  const handleSyncPaymentStatus = async (task: InjectionTask) => {
    try {
      const token = getToken();
      if (!token) {
        throw new Error('No authentication token available');
      }
      
      let invoice = null;
      
      // Method 1: Use metadata.invoiceId if available
      if (task.metadata?.invoiceId) {
        const invoiceResponse = await fetch(`/api/billing/invoices/${task.metadata.invoiceId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (invoiceResponse.ok) {
          invoice = await invoiceResponse.json();
        }
      }
      
      // Method 2: Find invoice by patient if metadata method failed
      if (!invoice) {
        const invoicesResponse = await fetch(`/api/billing/invoices?patientId=${task.patientId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (invoicesResponse.ok) {
          const response = await invoicesResponse.json();
          const invoices = response.data || response;
          
          // Find invoice with injection service or any paid invoice
          invoice = invoices.find(inv => 
            (inv.items && inv.items.some(item => 
              (item.description && item.description.toLowerCase().includes('injection')) ||
              (item.serviceName && item.serviceName.toLowerCase().includes('injection'))
            )) ||
            (inv.status === 'paid' || inv.amountPaid >= inv.total)
          );
        }
      }
      
      if (!invoice) {
        toast({
          title: "Error",
          description: "No invoice found for this task",
          variant: "destructive"
        });
        return;
      }
      
      // Determine correct payment status
      let correctPaymentStatus = 'unpaid';
      if (invoice.status === 'paid' || (invoice.amountPaid && invoice.amountPaid >= invoice.total)) {
        correctPaymentStatus = 'paid';
      } else if (invoice.amountPaid && invoice.amountPaid > 0) {
        correctPaymentStatus = 'partial';
      }

      // Update task payment status
      const updateResponse = await fetch(`/api/nurse-tasks/${task._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          paymentStatus: correctPaymentStatus,
          paidAt: correctPaymentStatus === 'paid' ? new Date() : null,
          paymentMethod: invoice.paymentMethod || 'cash',
          'metadata.invoiceId': invoice._id
        })
      });

      if (updateResponse.ok) {
        toast({
          title: "Success",
          description: `Payment status updated to ${correctPaymentStatus}`,
        });
        
        // Refresh tasks
        fetchInjectionTasks();
      } else {
        throw new Error('Failed to update payment status');
      }

    } catch (error: any) {
      console.error('Error syncing payment status:', error);
      toast({
        title: "Error",
        description: "Failed to sync payment status",
        variant: "destructive"
      });
    }
  };

  // Left accent border per priority for quick scanning
  const priorityBorder = (p: string) =>
    p === 'URGENT' ? 'border-l-red-500' :
    p === 'HIGH' ? 'border-l-orange-400' :
    p === 'MEDIUM' ? 'border-l-amber-400' :
    p === 'LOW' ? 'border-l-blue-400' : 'border-l-slate-300';

  // Stat card definitions (click a card to filter the list below)
  const statCards: { key: string; label: string; value: number; icon: any; tone: string; ring: string }[] = [
    { key: 'all', label: 'Total Tasks', value: stats.total, icon: Syringe, tone: 'bg-slate-100 text-slate-700', ring: 'ring-slate-400' },
    { key: 'PENDING', label: 'Pending', value: stats.pending, icon: Clock, tone: 'bg-amber-100 text-amber-700', ring: 'ring-amber-400' },
    { key: 'IN_PROGRESS', label: 'In Progress', value: stats.inProgress, icon: Timer, tone: 'bg-blue-100 text-blue-700', ring: 'ring-blue-400' },
    { key: 'COMPLETED', label: 'Completed', value: stats.completed, icon: CheckCircle2, tone: 'bg-emerald-100 text-emerald-700', ring: 'ring-emerald-400' },
    { key: 'URGENT', label: 'Urgent', value: stats.urgent, icon: AlertTriangle, tone: 'bg-red-100 text-red-700', ring: 'ring-red-400' },
    { key: 'PAID', label: 'Paid', value: stats.paid, icon: Wallet, tone: 'bg-teal-100 text-teal-700', ring: 'ring-teal-400' },
    { key: 'UNPAID', label: 'Unpaid', value: stats.unpaid, icon: AlertTriangle, tone: 'bg-rose-100 text-rose-700', ring: 'ring-rose-400' },
  ];

  const isCardActive = (key: string) =>
    (key === 'all' && !hasActiveFilters) ||
    key === statusFilter ||
    (key === 'URGENT' && priorityFilter === 'URGENT') ||
    (key === 'PAID' && paymentFilter === 'paid') ||
    (key === 'UNPAID' && paymentFilter === 'unpaid');

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-start gap-4">
        <div className="p-3 bg-primary/10 border border-primary/20 rounded-xl">
          <Syringe className="h-8 w-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Service Injection Administration</h1>
          <p className="text-sm font-medium text-muted-foreground mt-1">Manage and administer service-sent injection medications for patients</p>
        </div>
      </div>

      {/* Statistics Cards — click a card to filter */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          const active = isCardActive(stat.key);
          return (
            <Card
              key={stat.key}
              onClick={() => applyStatFilter(stat.key)}
              className={`p-4 cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5 ring-1 ${active ? `ring-2 ${stat.ring}` : 'ring-transparent'}`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${stat.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-3xl font-bold text-foreground leading-none">{stat.value}</p>
                  <p className="text-xs font-semibold text-muted-foreground mt-1 truncate">{stat.label}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Depo Injection Schedules Section */}
      {depoSchedules.length > 0 && (
        <Card className="mb-6 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Globe className="h-6 w-6 text-primary" />
            </div>
            <h2 className="text-xl font-semibold text-foreground">Depo Injection Schedules</h2>
            <Badge className="bg-primary/10 text-primary border border-primary/20">
              {depoSchedules.length} Active
            </Badge>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {depoSchedules.slice(0, 6).map((schedule) => {
              const st = schedule.injectionStatus.status;
              const badgeClass =
                st === 'overdue' ? 'bg-red-100 text-red-700 border border-red-300' :
                st === 'due' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                st === 'due_soon' ? 'bg-yellow-100 text-yellow-800 border border-yellow-300' :
                'bg-emerald-100 text-emerald-700 border border-emerald-300';
              return (
              <div key={schedule._id} className="border border-border/50 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3 gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-foreground truncate">{schedule.patientName}</h3>
                    <p className="text-sm text-muted-foreground">ID: {schedule.patientId}</p>
                  </div>
                  <Badge className={badgeClass}>
                    {st === 'overdue' ? 'Overdue' :
                     st === 'due' ? 'Due' :
                     st === 'due_soon' ? 'Due Soon' :
                     'Upcoming'}
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary shrink-0" />
                    <div className="text-sm">
                      <p className="font-semibold text-foreground">
                        {schedule.nextInjectionEthiopianDate.formatted}
                      </p>
                      <p className="text-muted-foreground">Ethiopian Calendar</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="text-sm">
                      <p className="font-semibold text-foreground">
                        {new Date(schedule.nextInjectionDate).toLocaleDateString('en-US', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </p>
                      <p className="text-muted-foreground">Gregorian Calendar</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                    <p className="text-sm text-muted-foreground">
                      {schedule.injectionStatus.message}
                    </p>
                  </div>
                </div>
                
                <div className="mt-3 pt-3 border-t border-border/40">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      Total injections: <span className="text-foreground font-semibold">{schedule.totalInjections}</span>
                    </span>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => window.open(`/app/depo-injections`, '_blank')}
                      className="text-xs"
                    >
                      View Details
                    </Button>
                  </div>
                </div>
              </div>
            );
            })}
          </div>
          
          {depoSchedules.length > 6 && (
            <div className="mt-4 text-center">
              <Button 
                variant="outline" 
                onClick={() => window.open(`/app/depo-injections`, '_blank')}
              >
                View All {depoSchedules.length} Depo Schedules
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Search and Filters */}
      <Card className="p-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Filter className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Search &amp; Filter</span>
        </div>
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search patients or injection types..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm font-medium text-foreground bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 text-sm font-medium text-foreground bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Priorities</option>
              <option value="URGENT">Urgent</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-3 py-2 text-sm font-medium text-foreground bg-background border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="all">All Payments</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="unpaid">Unpaid</option>
            </select>

            <Button onClick={() => fetchInjectionTasks()} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>

            <Button onClick={handleSyncAllPayments} variant="outline" size="sm" className="text-primary border-primary/30 hover:bg-primary/10">
              <RefreshCw className="h-4 w-4 mr-2" />
              Sync Payments
            </Button>

            {hasActiveFilters && (
              <Button onClick={clearFilters} variant="ghost" size="sm">
                <X className="h-4 w-4 mr-2" />
                Clear
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Results header */}
      <div className="flex items-center gap-2 mb-3">
        <ListChecks className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">Injection Tasks</h2>
        <Badge className="bg-muted text-foreground border border-border">{filteredTasks.length}</Badge>
      </div>

      {/* Tasks List */}
      <div className="space-y-4">
        {loading ? (
          <Card className="p-10 text-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-sm font-medium text-muted-foreground">Loading injection tasks...</p>
          </Card>
        ) : filteredTasks.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Inbox className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">No Injection Tasks Found</h3>
            <p className="text-sm text-muted-foreground">
              {hasActiveFilters ? 'No tasks match your current filters.' : 'No injection tasks are currently assigned.'}
            </p>
            {hasActiveFilters && (
              <Button onClick={clearFilters} variant="outline" size="sm" className="mt-4">
                <X className="h-4 w-4 mr-2" />
                Clear filters
              </Button>
            )}
          </Card>
        ) : (
          filteredTasks.map((task) => (
            <Card key={task._id} className={`p-5 border-l-4 ${priorityBorder(task.priority)}`}>
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-3">
                    <h3 className="text-lg font-semibold text-foreground">
                      {task.serviceName || 'Injection Service'}
                    </h3>
                    <Badge className={getPriorityColor(task.priority)}>
                      {task.priority}
                    </Badge>
                    <Badge className={getStatusColor(task.status)}>
                      {task.status.replace('_', ' ')}
                    </Badge>
                    {task.paymentStatus && (
                      <Badge className={getPaymentStatusColor(task.paymentStatus)}>
                        {isPaidStatus(task.paymentStatus) ? 'PAID' : isPartialStatus(task.paymentStatus) ? 'PARTIAL' : 'UNPAID'}
                      </Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
                    <div className="flex items-center gap-2 text-sm">
                      <User className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-muted-foreground">Patient:</span>
                      <span className="font-semibold text-foreground truncate">{task.patientName}</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm flex-wrap">
                      <Calendar className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-muted-foreground">Due:</span>
                      <span className="font-semibold text-foreground">{new Date(task.dueDate).toLocaleDateString()}</span>
                      {task.description?.toLowerCase().includes('depo') && (
                        <span className="ml-1 text-xs bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded">
                          💉 Depo · next {(() => {
                            const nextDate = new Date(new Date(task.dueDate).getTime() + (84 * 24 * 60 * 60 * 1000));
                            return nextDate.toLocaleDateString();
                          })()}
                        </span>
                      )}
                    </div>

                    <div className="flex items-start gap-2 text-sm md:col-span-2">
                      <FileText className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">Description:</span>
                      <span className="font-medium text-foreground">{task.description}</span>
                    </div>

                    {task.assignedToName && (
                      <div className="flex items-center gap-2 text-sm">
                        <User className="h-4 w-4 text-primary shrink-0" />
                        <span className="text-muted-foreground">Assigned to:</span>
                        <span className="font-semibold text-foreground">{task.assignedToName}</span>
                      </div>
                    )}
                  </div>

                  {task.paidAt && (
                    <div className="text-sm font-medium text-emerald-700 mt-3 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      Payment completed on {new Date(task.paidAt).toLocaleDateString()}
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  {(() => {
                    const isPaid = isPaidStatus(task.paymentStatus);
                    const isPartial = isPartialStatus(task.paymentStatus);
                    const isReady = task.status === 'PENDING' || task.status === 'READY';
                    
                    if (isReady && (isPaid || isPartial)) {
                      return (
                        <Button
                          onClick={() => handleCompleteTask(task._id)}
                          className="bg-primary hover:bg-primary/90"
                        >
                          <Syringe className="h-4 w-4 mr-2" />
                          Administer
                        </Button>
                      );
                    }
                    
                    if (isReady && !isPaid && !isPartial) {
                      return (
                        <Button variant="outline" disabled>
                          <Clock className="h-4 w-4 mr-2" />
                          Awaiting Payment
                        </Button>
                      );
                    }
                    
                    return null;
                  })()}

                  {task.status === 'COMPLETED' && (
                    <Button variant="outline" disabled>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Completed
                    </Button>
                  )}

                  {/* Sync Payment button for tasks that might have payment sync issues */}
                  {!isPaidStatus(task.paymentStatus) && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleSyncPaymentStatus(task)}
                      className="text-primary border-primary/30 hover:bg-primary/10"
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Sync Payment
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default InjectionDashboard;


