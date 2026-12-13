import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Activity, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import nurseTaskService from '../services/nurseTaskService';

const POLL_MS = 20000;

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
 * alerts the nurse with a sound + clickable pop-up, on any page.
 */
export default function NurseTaskAlerts() {
  const { user, getToken } = useAuth();
  const navigate = useNavigate();
  const enabled = (user?.role || '').toLowerCase() === 'nurse';
  const seenRef = useRef<Set<string>>(new Set());
  const readyRef = useRef(false);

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

        pending
          .filter((t) => {
            const id = t._id || t.id || '';
            return id && !seenRef.current.has(id);
          })
          .forEach((t) => {
            const id = t._id || t.id || '';
            seenRef.current.add(id);
            const isVitals = (t.taskType || '').toUpperCase() === 'VITAL_SIGNS';
            playAlertSound();
            toast(
              (toastItem) => (
                <div className="flex items-start gap-3 max-w-sm">
                  <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${isVitals ? 'bg-rose-100 text-rose-600' : 'bg-sky-100 text-sky-600'}`}>
                    {isVitals ? <Activity className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                  </span>
                  <div className="text-sm">
                    <p className="font-semibold text-slate-800">
                      {isVitals ? 'New vitals ordered' : 'New task'}
                    </p>
                    <p className="text-slate-600">{t.patientName} — {t.description}</p>
                    <button
                      className="mt-2 rounded-md bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-700"
                      onClick={() => { toast.dismiss(toastItem.id); navigate('/app/nurse/tasks'); }}
                    >
                      View task
                    </button>
                  </div>
                </div>
              ),
              { id: `nt-${id}`, duration: 10000 }
            );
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
  }, [enabled, getToken, navigate]);

  return null;
}
