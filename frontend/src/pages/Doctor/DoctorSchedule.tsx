import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import api from '../../services/apiService';
import { useAuth } from '../../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import {
  CalendarClock,
  Clock,
  Save,
  CheckCircle2,
  CalendarOff,
  Timer,
  CalendarDays,
  X,
  Sparkles,
  RotateCcw,
  Sun,
  Moon,
} from 'lucide-react';

interface SpecialDateOverride {
  date: string;
  enabled: boolean;
  startTime?: string;
  endTime?: string;
}

interface WorkingHoursShape {
  enabled?: boolean;
  days?: string[];
  startTime?: string;
  endTime?: string;
  specialDates?: SpecialDateOverride[];
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// Map JS getDay() index -> full weekday name
const JS_DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DEFAULT_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const SHIFT_PRESETS: { label: string; start: string; end: string; icon: React.ElementType }[] = [
  { label: 'Morning', start: '08:00', end: '13:00', icon: Sun },
  { label: 'Afternoon', start: '13:00', end: '18:00', icon: Sun },
  { label: 'Full Day', start: '09:00', end: '17:00', icon: Clock },
  { label: 'Night', start: '20:00', end: '00:00', icon: Moon },
];

function parseToMinutes(value: string): number {
  if (!value || !value.includes(':')) return 0;
  const [h, m] = value.split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

function to12Hour(value: string): string {
  if (!value) return '';
  const [hStr, mStr] = value.split(':');
  let h = parseInt(hStr, 10);
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mStr} ${suffix}`;
}

function daySeconds(start: string, end: string): number {
  let diff = parseToMinutes(end) - parseToMinutes(start);
  if (diff < 0) diff += 24 * 60; // overnight shift
  return diff;
}

function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function todayKey(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

const DoctorSchedule: React.FC = () => {
  const { user, updateUser } = useAuth();

  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduleDays, setScheduleDays] = useState<string[]>(DEFAULT_DAYS);
  const [scheduleStart, setScheduleStart] = useState('09:00');
  const [scheduleEnd, setScheduleEnd] = useState('17:00');
  const [scheduleSpecialDates, setScheduleSpecialDates] = useState<SpecialDateOverride[]>([]);
  const [scheduleSaving, setScheduleSaving] = useState(false);

  // Calendar navigation + override modal state
  const [currentCalendarMonth, setCurrentCalendarMonth] = useState<Date>(new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string | null>(null);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideEnabled, setOverrideEnabled] = useState(false);
  const [overrideStart, setOverrideStart] = useState('09:00');
  const [overrideEnd, setOverrideEnd] = useState('17:00');

  // Snapshot of the last persisted config (for unsaved-changes detection)
  const [savedSnapshot, setSavedSnapshot] = useState<string>('');

  const serialize = (enabled: boolean, days: string[], start: string, end: string, special: SpecialDateOverride[]) =>
    JSON.stringify({ enabled, days: [...days].sort(), start, end, special: [...special].sort((a, b) => a.date.localeCompare(b.date)) });

  // Hydrate from the logged-in doctor's profile
  useEffect(() => {
    const wh = ((user as any)?.workingHours || null) as WorkingHoursShape | null;
    if (wh) {
      const enabled = !!wh.enabled;
      const days = wh.days?.length ? wh.days : DEFAULT_DAYS;
      const start = wh.startTime || '09:00';
      const end = wh.endTime || '17:00';
      const special = wh.specialDates || [];
      setScheduleEnabled(enabled);
      setScheduleDays(days);
      setScheduleStart(start);
      setScheduleEnd(end);
      setScheduleSpecialDates(special);
      setSavedSnapshot(serialize(enabled, days, start, end, special));
    } else {
      setSavedSnapshot(serialize(false, DEFAULT_DAYS, '09:00', '17:00', []));
    }
  }, [user]);

  const isDirty = useMemo(
    () => serialize(scheduleEnabled, scheduleDays, scheduleStart, scheduleEnd, scheduleSpecialDates) !== savedSnapshot,
    [savedSnapshot, scheduleEnabled, scheduleDays, scheduleStart, scheduleEnd, scheduleSpecialDates]
  );

  // ── Derived stats ──────────────────────────────────────────────────────────
  const dailyMinutes = daySeconds(scheduleStart, scheduleEnd);
  const weeklyMinutes = dailyMinutes * scheduleDays.length;

  const upcomingOverrides = useMemo(() => {
    const key = todayKey();
    return scheduleSpecialDates
      .filter((o) => o.date >= key)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [scheduleSpecialDates]);

  const todayStatus = useMemo(() => {
    const key = todayKey();
    const override = scheduleSpecialDates.find((o) => o.date === key);
    if (override && !override.enabled) return { label: 'Off / Blocked', tone: 'off' as const };
    if (override && override.enabled) {
      return { label: `Custom ${to12Hour(override.startTime || scheduleStart)}–${to12Hour(override.endTime || scheduleEnd)}`, tone: 'custom' as const };
    }
    const weekday = JS_DAY_NAMES[new Date().getDay()];
    if (scheduleDays.includes(weekday)) return { label: `Working ${to12Hour(scheduleStart)}–${to12Hour(scheduleEnd)}`, tone: 'work' as const };
    return { label: 'Default Off', tone: 'off' as const };
  }, [scheduleDays, scheduleStart, scheduleEnd, scheduleSpecialDates]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const toggleDay = (day: string) => {
    setScheduleDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const applyPreset = (start: string, end: string) => {
    setScheduleStart(start);
    setScheduleEnd(end);
  };

  const selectAllWeekdays = () => setScheduleDays(WEEKDAYS.slice(0, 5));
  const selectFullWeek = () => setScheduleDays([...WEEKDAYS]);
  const clearDays = () => setScheduleDays([]);

  const handleReset = () => {
    const enabled = false;
    const days = DEFAULT_DAYS;
    const start = '09:00';
    const end = '17:00';
    const special: SpecialDateOverride[] = [];
    setScheduleEnabled(enabled);
    setScheduleDays(days);
    setScheduleStart(start);
    setScheduleEnd(end);
    setScheduleSpecialDates(special);
    toast.success('Reset to clinic defaults. Remember to save.');
  };

  const removeOverride = (date: string) => {
    setScheduleSpecialDates((prev) => prev.filter((o) => o.date !== date));
    toast.success(`Removed override for ${date}`);
  };

  const openOverrideModal = (dateStr: string) => {
    const existing = scheduleSpecialDates.find((o) => o.date === dateStr);
    const weekday = JS_DAY_NAMES[new Date(dateStr + 'T00:00:00').getDay()];
    const isDefaultActive = scheduleDays.includes(weekday);
    if (existing) {
      setOverrideEnabled(existing.enabled);
      setOverrideStart(existing.startTime || scheduleStart);
      setOverrideEnd(existing.endTime || scheduleEnd);
    } else {
      setOverrideEnabled(!isDefaultActive);
      setOverrideStart(scheduleStart);
      setOverrideEnd(scheduleEnd);
    }
    setSelectedCalendarDate(dateStr);
    setShowOverrideModal(true);
  };

  const handleSaveSchedule = async () => {
    if (scheduleEnabled && scheduleDays.length === 0) {
      toast.error('Select at least one working day, or turn off booking restrictions.');
      return;
    }
    setScheduleSaving(true);
    const payload = {
      workingHours: {
        enabled: scheduleEnabled,
        days: scheduleDays,
        startTime: scheduleStart,
        endTime: scheduleEnd,
        specialDates: scheduleSpecialDates,
      },
    };
    try {
      const response = await api.put('/api/settings/profile', payload);
      if (response.data?.success) {
        updateUser({ ...(user as any), ...payload } as any);
        setSavedSnapshot(serialize(scheduleEnabled, scheduleDays, scheduleStart, scheduleEnd, scheduleSpecialDates));
        toast.success('Schedule saved successfully!');
      } else {
        toast.error(response.data?.message || 'Failed to save schedule.');
      }
    } catch (err: any) {
      console.error('Error saving schedule:', err);
      toast.error(err.response?.data?.message || 'Failed to save schedule settings.');
    } finally {
      setScheduleSaving(false);
    }
  };

  const getDaysInMonth = (monthDate: Date) => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const days: (Date | null)[] = [];
    for (let i = 0; i < firstDayIndex; i++) days.push(null);
    for (let d = 1; d <= totalDays; d++) days.push(new Date(year, month, d));
    return days;
  };

  const statCards = [
    { label: 'Working Days / Week', value: String(scheduleDays.length), hint: scheduleEnabled ? 'Active weekly schedule' : 'Restrictions off', icon: CalendarDays, tone: 'amber' },
    { label: 'Weekly Hours', value: formatMinutes(weeklyMinutes), hint: `${formatMinutes(dailyMinutes)} per working day`, icon: Timer, tone: 'blue' },
    { label: 'Upcoming Exceptions', value: String(upcomingOverrides.length), hint: 'Custom days / holidays', icon: CalendarOff, tone: 'rose' },
    { label: "Today's Status", value: todayStatus.label, hint: 'Current availability', icon: CheckCircle2, tone: todayStatus.tone === 'off' ? 'rose' : 'emerald' },
  ];

  const toneStyles: Record<string, string> = {
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-background">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        {/* ── Page Header ── */}
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-border dark:bg-card sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-sm shadow-amber-500/30">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-800 dark:text-white">My Schedule &amp; Working Hours</h1>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Control your weekly shift, slot times and date exceptions. These rules power the patient self-booking portal.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isDirty && (
              <span className="flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                Unsaved changes
              </span>
            )}
            <button
              type="button"
              onClick={handleSaveSchedule}
              disabled={scheduleSaving || !isDirty}
              className="flex h-10 items-center gap-2 rounded-xl bg-amber-500 px-5 text-xs font-extrabold text-white shadow-md shadow-amber-500/20 transition-all hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-950 dark:hover:bg-amber-400"
            >
              {scheduleSaving ? (
                <>
                  <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white dark:border-slate-950/30 dark:border-t-slate-950" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Schedule
                </>
              )}
            </button>
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card) => (
            <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-border dark:bg-card">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{card.label}</span>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${toneStyles[card.tone]}`}>
                  <card.icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 text-xl font-extrabold text-slate-800 dark:text-white">{card.value}</div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">{card.hint}</div>
            </div>
          ))}
        </div>

        {/* ── Booking rule toggle ── */}
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-500/20 bg-gradient-to-r from-amber-50/60 to-white p-5 dark:from-amber-950/10 dark:to-card sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">Enforce Schedule on Booking Portal</h4>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                When enabled, patients can only self-book within your working days, hours and exceptions below.
              </p>
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-3">
            <span className={`text-xs font-bold ${scheduleEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
              {scheduleEnabled ? 'Enabled' : 'Disabled'}
            </span>
            <input
              type="checkbox"
              id="schedule-enabled-toggle"
              checked={scheduleEnabled}
              onChange={(e) => setScheduleEnabled(e.target.checked)}
              className="relative h-6 w-11 cursor-pointer appearance-none rounded-full bg-slate-200 transition-colors duration-200 before:absolute before:left-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-white before:transition-transform before:duration-200 before:content-[''] checked:bg-emerald-500 checked:before:translate-x-5 dark:bg-slate-700"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* ── Left: weekly defaults ── */}
          <Card className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm lg:col-span-1 dark:border-border">
            <CardHeader className="border-b border-slate-100 pb-4 dark:border-border">
              <CardTitle className="flex items-center gap-2 text-base font-bold">
                <Clock className="h-4 w-4 text-amber-500" /> Weekly Defaults
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              {/* Working days */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Working Days</label>
                  <div className="flex items-center gap-2 text-[10px] font-bold">
                    <button type="button" onClick={selectFullWeek} className="text-amber-600 hover:underline dark:text-amber-400">All</button>
                    <span className="text-slate-300">|</span>
                    <button type="button" onClick={selectAllWeekdays} className="text-amber-600 hover:underline dark:text-amber-400">Weekdays</button>
                    <span className="text-slate-300">|</span>
                    <button type="button" onClick={clearDays} className="text-slate-400 hover:underline">None</button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map((day) => {
                    const isSelected = scheduleDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-sm transition-all duration-200 ${
                          isSelected
                            ? 'scale-[1.02] border-amber-500 bg-amber-500 font-extrabold text-white dark:text-slate-950'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-amber-500/50 dark:border-border dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {isSelected ? '✓' : '+'} {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Time inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Start</label>
                  <input
                    type="time"
                    value={scheduleStart}
                    onChange={(e) => setScheduleStart(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium outline-none transition-colors focus:border-amber-500 dark:border-border dark:bg-slate-900"
                  />
                  <span className="block text-[10px] text-muted-foreground">{to12Hour(scheduleStart)}</span>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400">End</label>
                  <input
                    type="time"
                    value={scheduleEnd}
                    onChange={(e) => setScheduleEnd(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium outline-none transition-colors focus:border-amber-500 dark:border-border dark:bg-slate-900"
                  />
                  <span className="block text-[10px] text-muted-foreground">{to12Hour(scheduleEnd)}</span>
                </div>
              </div>

              {/* Shift presets */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Quick Shift Presets</label>
                <div className="grid grid-cols-2 gap-2">
                  {SHIFT_PRESETS.map((preset) => {
                    const active = scheduleStart === preset.start && scheduleEnd === preset.end;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applyPreset(preset.start, preset.end)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-[11px] font-bold transition-all ${
                          active
                            ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-amber-500/50 dark:border-border dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        <preset.icon className="h-3.5 w-3.5" />
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-[11px] font-bold text-slate-500 transition-colors hover:bg-slate-50 dark:border-border dark:hover:bg-slate-900"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset to Defaults
              </button>
            </CardContent>
          </Card>

          {/* ── Right: calendar roster + exceptions ── */}
          <Card className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm lg:col-span-2 dark:border-border">
            <CardHeader className="border-b border-slate-100 pb-4 dark:border-border">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base font-bold">
                    <CalendarDays className="h-4 w-4 text-amber-500" /> Interactive Calendar Roster
                  </CardTitle>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Click any future day to set a holiday, block it, or assign custom hours.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-border dark:bg-slate-900">
                  {(() => {
                    const now = new Date();
                    const isCurrentMonth =
                      currentCalendarMonth.getFullYear() === now.getFullYear() &&
                      currentCalendarMonth.getMonth() === now.getMonth();
                    return (
                      <button
                        type="button"
                        disabled={isCurrentMonth}
                        onClick={() => {
                          const prev = new Date(currentCalendarMonth);
                          prev.setMonth(prev.getMonth() - 1);
                          setCurrentCalendarMonth(prev);
                        }}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold transition-all ${
                          isCurrentMonth
                            ? 'cursor-not-allowed text-slate-300 dark:text-slate-700'
                            : 'text-slate-600 hover:bg-amber-500/10 hover:text-amber-600 active:scale-95 dark:text-slate-300'
                        }`}
                      >
                        ‹
                      </button>
                    );
                  })()}
                  <button
                    type="button"
                    onClick={() => setCurrentCalendarMonth(new Date())}
                    className="h-8 min-w-[130px] rounded-lg px-3 text-center text-[11px] font-extrabold text-slate-700 transition-all hover:bg-amber-500/10 hover:text-amber-600 dark:text-slate-200"
                  >
                    {currentCalendarMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = new Date(currentCalendarMonth);
                      next.setMonth(next.getMonth() + 1);
                      setCurrentCalendarMonth(next);
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-slate-600 transition-all hover:bg-amber-500/10 hover:text-amber-600 active:scale-95 dark:text-slate-300"
                  >
                    ›
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              {/* Legend */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1">
                {[
                  { color: 'bg-amber-500', label: 'Workday' },
                  { color: 'bg-blue-500', label: 'Custom Shift' },
                  { color: 'bg-red-500', label: 'Blocked / Off' },
                  { color: 'bg-slate-300 dark:bg-slate-600', label: 'Default Off' },
                  { color: 'bg-slate-200 dark:bg-slate-700', label: 'Past (locked)' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-1.5">
                    <div className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">{item.label}</span>
                  </div>
                ))}
              </div>

              {/* Grid */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm dark:border-border">
                <div className="grid grid-cols-7 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-amber-50/20 to-slate-50 dark:border-border dark:from-muted/50 dark:via-amber-900/5 dark:to-muted/50">
                  {WEEKDAYS_SHORT.map((day) => (
                    <div key={day} className="py-2.5 text-center text-[10px] font-extrabold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                      {day}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-[1px] bg-slate-100 dark:bg-border/50">
                  {getDaysInMonth(currentCalendarMonth).map((day, idx) => {
                    if (!day) return <div key={`empty-${idx}`} className="min-h-[78px] bg-white dark:bg-slate-900/80" />;

                    const yyyy = day.getFullYear();
                    const mm = String(day.getMonth() + 1).padStart(2, '0');
                    const dd = String(day.getDate()).padStart(2, '0');
                    const dateStr = `${yyyy}-${mm}-${dd}`;

                    const todayRef = new Date();
                    todayRef.setHours(0, 0, 0, 0);
                    const dayStart = new Date(day);
                    dayStart.setHours(0, 0, 0, 0);
                    const isPast = dayStart < todayRef;
                    const isToday = dayStart.getTime() === todayRef.getTime();

                    const override = scheduleSpecialDates.find((o) => o.date === dateStr);
                    const weekdayName = JS_DAY_NAMES[day.getDay()];
                    const isDefaultActive = scheduleDays.includes(weekdayName);

                    let cellBg = 'bg-white dark:bg-slate-900/80';
                    let badgeText = '';
                    let badgeColor = '';
                    let timeStr = '';
                    let leftBorder = '';

                    if (isPast) {
                      cellBg = 'bg-slate-50 dark:bg-slate-950/50';
                    } else if (override) {
                      if (!override.enabled) {
                        cellBg = 'bg-red-50/80 dark:bg-red-950/20';
                        leftBorder = 'border-l-[3px] border-l-red-400';
                        badgeText = 'Off';
                        badgeColor = 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400';
                      } else {
                        cellBg = 'bg-blue-50/80 dark:bg-blue-950/20';
                        leftBorder = 'border-l-[3px] border-l-blue-400';
                        badgeText = 'Custom';
                        badgeColor = 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400';
                        timeStr = `${to12Hour(override.startTime || '09:00')} – ${to12Hour(override.endTime || '17:00')}`;
                      }
                    } else if (isDefaultActive) {
                      cellBg = 'bg-amber-50/50 dark:bg-amber-950/10';
                      leftBorder = 'border-l-[3px] border-l-amber-400';
                      badgeText = 'Work';
                      badgeColor = 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
                      timeStr = `${to12Hour(scheduleStart)} – ${to12Hour(scheduleEnd)}`;
                    }

                    return (
                      <div
                        key={dateStr}
                        onClick={() => {
                          if (isPast) return;
                          openOverrideModal(dateStr);
                        }}
                        className={`relative flex min-h-[78px] flex-col justify-between p-2 transition-all duration-200 ${leftBorder} ${cellBg} ${
                          isPast
                            ? 'cursor-not-allowed opacity-40'
                            : 'cursor-pointer hover:z-10 hover:scale-[1.02] hover:shadow-md hover:ring-1 hover:ring-amber-400/40 active:scale-100'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span
                            className={`text-xs font-bold leading-none ${
                              isToday
                                ? 'flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-sm shadow-amber-500/30'
                                : isPast
                                  ? 'text-slate-300 dark:text-slate-600'
                                  : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {day.getDate()}
                          </span>
                          {badgeText && !isPast && (
                            <span className={`rounded-full px-1.5 py-0.5 text-[7px] font-extrabold uppercase tracking-wider ${badgeColor}`}>
                              {badgeText}
                            </span>
                          )}
                        </div>

                        {!isPast && (
                          <div className="mt-auto">
                            {timeStr ? (
                              <span className="text-[9px] font-semibold tracking-tight text-slate-500 dark:text-slate-400">{timeStr}</span>
                            ) : (
                              <span className="text-[9px] font-medium text-slate-300 dark:text-slate-700">—</span>
                            )}
                          </div>
                        )}

                        {isToday && <div className="absolute right-1.5 top-1.5 h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Upcoming exceptions list */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center gap-2">
                  <CalendarOff className="h-3.5 w-3.5 text-slate-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Upcoming Exceptions</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {upcomingOverrides.length}
                  </span>
                </div>
                {upcomingOverrides.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 px-4 py-3 text-[11px] text-muted-foreground dark:border-border">
                    No custom days set. Your weekly roster applies every day.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {upcomingOverrides.map((o) => (
                      <div
                        key={o.date}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-border dark:bg-slate-900"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`rounded-lg px-2 py-1 text-[10px] font-extrabold uppercase ${
                              o.enabled
                                ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                                : 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                            }`}
                          >
                            {o.enabled ? 'Custom' : 'Off'}
                          </span>
                          <div>
                            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                              {new Date(o.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              {o.enabled ? `${to12Hour(o.startTime || scheduleStart)} – ${to12Hour(o.endTime || scheduleEnd)}` : 'Unavailable for booking'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openOverrideModal(o.date)}
                            className="rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => removeOverride(o.date)}
                            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30"
                            aria-label={`Remove override for ${o.date}`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Override modal ── */}
      {showOverrideModal && selectedCalendarDate && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md animate-in overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl duration-200 fade-in zoom-in-95 dark:border-border dark:bg-card">
            <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-50 to-amber-50/10 px-5 py-4 dark:border-border dark:from-muted/40">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-800 dark:text-white">
                📅 Configure Override: {selectedCalendarDate}
              </h3>
              <button
                type="button"
                onClick={() => setShowOverrideModal(false)}
                className="p-1 text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Date Status Override</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setScheduleSpecialDates((prev) => prev.filter((o) => o.date !== selectedCalendarDate));
                      setShowOverrideModal(false);
                      toast.success(`Reverted ${selectedCalendarDate} to default`);
                    }}
                    className="flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-3 text-center text-[11px] font-bold text-slate-600 transition-all hover:border-amber-500/50 dark:border-border dark:bg-slate-900 dark:text-slate-300"
                  >
                    <span className="text-base">↺</span> Revert
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setScheduleSpecialDates((prev) => [...prev.filter((o) => o.date !== selectedCalendarDate), { date: selectedCalendarDate, enabled: false }]);
                      setShowOverrideModal(false);
                      toast.success(`Marked ${selectedCalendarDate} as blocked`);
                    }}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-3 text-center text-[11px] font-bold transition-all ${
                      scheduleSpecialDates.find((o) => o.date === selectedCalendarDate && !o.enabled)
                        ? 'border-red-500 bg-red-500 font-extrabold text-white dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-red-500/50 dark:border-border dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <span className="text-base">🚫</span> Block / Off
                  </button>

                  <button
                    type="button"
                    onClick={() => setOverrideEnabled(true)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-3 text-center text-[11px] font-bold transition-all ${
                      overrideEnabled && scheduleSpecialDates.find((o) => o.date === selectedCalendarDate && o.enabled)
                        ? 'border-blue-500 bg-blue-500 font-extrabold text-white dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-blue-500/50 dark:border-border dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <span className="text-base">⏱</span> Custom
                  </button>
                </div>
              </div>

              {overrideEnabled && (
                <div className="space-y-4 rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-border dark:bg-slate-950">
                  <h4 className="flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-300">⏱ Configure Shift Times</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Start Time</label>
                      <input
                        type="time"
                        value={overrideStart}
                        onChange={(e) => setOverrideStart(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium outline-none transition-colors focus:border-amber-500 dark:border-border dark:bg-slate-900"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">End Time</label>
                      <input
                        type="time"
                        value={overrideEnd}
                        onChange={(e) => setOverrideEnd(e.target.value)}
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium outline-none transition-colors focus:border-amber-500 dark:border-border dark:bg-slate-900"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-2 dark:border-border">
                <button
                  type="button"
                  onClick={() => setShowOverrideModal(false)}
                  className="h-10 rounded-lg px-4 text-xs font-bold text-slate-500 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScheduleSpecialDates((prev) => [
                      ...prev.filter((o) => o.date !== selectedCalendarDate),
                      { date: selectedCalendarDate, enabled: overrideEnabled, startTime: overrideStart, endTime: overrideEnd },
                    ]);
                    setShowOverrideModal(false);
                    toast.success(`Saved custom override for ${selectedCalendarDate}`);
                  }}
                  className="h-10 rounded-lg bg-amber-500 px-4 text-xs font-bold text-white shadow-md shadow-amber-500/10 transition-all hover:bg-amber-600 dark:text-slate-950 dark:hover:bg-amber-400"
                >
                  Apply Override
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorSchedule;
