import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Bell, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import nurseTaskService from '../services/nurseTaskService';

const POLL_MS = 20000;
const MAX_VISIBLE = 3;

interface AlertItem {
  id: string;
  patientId: string;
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
                patientId: String(t.patientId || (t as any).patientId || ''),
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
  // Vitals alerts jump straight to the Record Vitals page, pre-selecting the patient.
  const openAlert = (a: AlertItem) => {
    setAlerts([]);
    if (a.isVitals && a.patientId) {
      navigate(`/app/ward/vitals?patientId=${encodeURIComponent(a.patientId)}`);
    } else {
      navigate('/app/nurse/tasks');
    }
  };

  return (
    <div className="fixed right-4 top-24 z-[60] flex flex-col items-end gap-2 pointer-events-none">
      {visible.map((a) => {
        const tone = a.isVitals
          ? { ring: 'ring-rose-500', halo: 'bg-rose-400', icon: 'bg-rose-100 text-rose-600', label: 'text-rose-600' }
          : { ring: 'ring-sky-500', halo: 'bg-sky-400', icon: 'bg-sky-100 text-sky-600', label: 'text-sky-600' };
        return (
          <div key={a.id} className="relative pointer-events-auto">
            {/* Blinking halo behind the pill (text stays crisp) */}
            <span className={`absolute inset-0 rounded-full ${tone.halo} opacity-40 animate-ping`} />
            <div
              role="button"
              tabIndex={0}
              onClick={() => openAlert(a)}
              onKeyDown={(e) => { if (e.key === 'Enter') openAlert(a); }}
              className={`relative flex items-center gap-2.5 rounded-full bg-white py-2 pl-2.5 pr-2 shadow-xl ring-2 ${tone.ring} cursor-pointer transition-transform hover:scale-[1.03]`}
            >
              <span className={`relative flex h-7 w-7 items-center justify-center rounded-full ${tone.icon}`}>
                {a.isVitals ? <Activity className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
              </span>
              <div className="leading-tight pr-1">
                <p className={`text-[11px] font-bold uppercase tracking-wide ${tone.label}`}>
                  {a.isVitals ? 'New vitals ordered' : 'New task'}
                </p>
                <p className="text-xs font-semibold text-slate-800 max-w-[200px] truncate">{a.patientName} — {a.description}</p>
              </div>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={(e) => { e.stopPropagation(); setAlerts((prev) => prev.filter((x) => x.id !== a.id)); }}
                className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      })}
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
