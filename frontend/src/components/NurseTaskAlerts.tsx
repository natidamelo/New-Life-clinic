import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Bell, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import nurseTaskService from '../services/nurseTaskService';

const POLL_MS = 20000;
const MAX_VISIBLE = 3;

interface AlertItem {
  id: string;
  patientName: string;
  description: string;
  isVitals: boolean;
}

// Two short beeps via the Web Audio API (no audio asset needed).
function playAlertSound() {
  try {
    const Ctx: typeof AudioContext =
      (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const beep = (start: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.22);
    };
    const now = ctx.currentTime;
    beep(now);
    beep(now + 0.28);
    setTimeout(() => { ctx.close().catch(() => undefined); }, 800);
  } catch {
    /* audio unavailable */
  }
}

/**
 * Watches for newly-assigned nurse tasks (e.g. a doctor ordering vitals) and
 * alerts the nurse with a sound + blinking oval badge docked on the right side.
 */
export default function NurseTaskAlerts() {
  const { user, getToken } = useAuth();
  const navigate = useNavigate();
  const enabled = (user?.role || '').toLowerCase() === 'nurse';
  const seenRef = useRef<Set<string>>(new Set());
  const readyRef = useRef(false);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    const check = async () => {
      try {
        const token = getToken() || localStorage.getItem('token') || '';
        const tasks = await nurseTaskService.getNurseTasks({ status: 'PENDING', limit: 50 }, token);
        if (cancelled) return;
        const pending = (tasks || []).filter((t) => (t.status || '').toUpperCase() === 'PENDING');

        // First run only records the baseline so existing tasks don't alert.
        if (!readyRef.current) {
          pending.forEach((t) => seenRef.current.add(t._id || t.id || ''));
          readyRef.current = true;
          return;
        }

        const fresh = pending.filter((t) => {
          const id = t._id || t.id || '';
          return id && !seenRef.current.has(id);
        });
        if (fresh.length === 0) return;

        fresh.forEach((t) => seenRef.current.add(t._id || t.id || ''));
        playAlertSound();
        setAlerts((prev) => {
          const next = [...prev];
          fresh.forEach((t) => {
            const id = t._id || t.id || '';
            if (!next.some((a) => a.id === id)) {
              next.push({
                id,
                patientName: t.patientName || 'Patient',
                description: t.description || 'New task',
                isVitals: (t.taskType || '').toUpperCase() === 'VITAL_SIGNS',
              });
            }
          });
          return next;
        });
      } catch {
        /* ignore transient fetch errors */
      }
    };

    check();
    const interval = setInterval(check, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [enabled, getToken]);

  if (!enabled || alerts.length === 0) return null;

  const visible = alerts.slice(0, MAX_VISIBLE);
  const hiddenCount = alerts.length - visible.length;
  const openTasks = () => { setAlerts([]); navigate('/app/nurse/tasks'); };

  return (
    <div className="fixed right-4 top-24 z-[60] flex flex-col items-end gap-2 pointer-events-none">
      {visible.map((a) => (
        <div
          key={a.id}
          role="button"
          tabIndex={0}
          onClick={openTasks}
          onKeyDown={(e) => { if (e.key === 'Enter') openTasks(); }}
          className={`pointer-events-auto flex items-center gap-2.5 rounded-full py-2 pl-2.5 pr-2 shadow-lg ring-1 animate-pulse cursor-pointer transition-transform hover:scale-[1.03] ${
            a.isVitals ? 'bg-rose-600 ring-rose-300 text-white' : 'bg-sky-600 ring-sky-300 text-white'
          }`}
        >
          <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white/25">
            {a.isVitals ? <Activity className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-white animate-ping" />
          </span>
          <div className="leading-tight pr-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-white/85">
              {a.isVitals ? 'New vitals ordered' : 'New task'}
            </p>
            <p className="text-xs font-medium max-w-[190px] truncate">{a.patientName} — {a.description}</p>
          </div>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={(e) => { e.stopPropagation(); setAlerts((prev) => prev.filter((x) => x.id !== a.id)); }}
            className="flex h-6 w-6 items-center justify-center rounded-full text-white/80 hover:bg-white/20 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      {hiddenCount > 0 && (
        <button
          onClick={openTasks}
          className="pointer-events-auto rounded-full bg-slate-900/90 px-3 py-1 text-xs font-medium text-white shadow-lg hover:bg-slate-900"
        >
          +{hiddenCount} more task{hiddenCount > 1 ? 's' : ''}
        </button>
      )}
    </div>
  );
}
