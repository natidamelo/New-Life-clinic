const User = require('../models/User');
const Appointment = require('../models/Appointment');

const CLINIC_TIMEZONE = process.env.CLINIC_TIMEZONE || 'Africa/Addis_Ababa';
const CLINIC_TZ_OFFSET = process.env.CLINIC_TZ_OFFSET || '+03:00';

/**
 * Parses an appointment date/time input. If a naive string without timezone
 * offset is provided (e.g. "2026-12-01T09:30"), interprets it in the clinic's
 * timezone (Africa/Addis_Ababa, UTC+3) rather than server-local UTC.
 * @param {Date|string} input
 * @returns {Date}
 */
function parseClinicDateTime(input) {
  if (input instanceof Date) {
    return new Date(input.getTime());
  }
  if (typeof input !== 'string') {
    return new Date(input);
  }
  const trimmed = input.trim();
  if (!trimmed) return new Date(NaN);

  // If timezone is already specified (Z or +/-HH:MM), parse directly
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    return new Date(trimmed);
  }

  // Match "YYYY-MM-DDTHH:mm[:ss]" or "YYYY-MM-DD HH:mm[:ss] [AM|PM]"
  const match = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*(AM|PM))?$/i
  );
  if (match) {
    const [, y, m, d, hRaw, min, secRaw, ampmRaw] = match;
    let hours = parseInt(hRaw, 10);
    if (ampmRaw) {
      const ampm = ampmRaw.toUpperCase();
      if (ampm === 'PM' && hours < 12) hours += 12;
      if (ampm === 'AM' && hours === 12) hours = 0;
    }
    const hh = String(hours).padStart(2, '0');
    const ss = secRaw ? String(secRaw).padStart(2, '0') : '00';
    return new Date(`${y}-${m}-${d}T${hh}:${min}:${ss}${CLINIC_TZ_OFFSET}`);
  }

  return new Date(trimmed);
}

/**
 * Extracts calendar and clock parts in the clinic's configured timezone.
 * @param {Date} date
 */
function getClinicDateParts(date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: CLINIC_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);

  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const hour = parseInt(map.hour, 10) % 24;
  const minute = parseInt(map.minute, 10);
  return {
    dateKey: `${map.year}-${map.month}-${map.day}`,
    weekday: map.weekday,
    minutesSinceMidnight: hour * 60 + minute
  };
}

/**
 * Checks if a doctor is available at the given date, time, and duration
 * @param {string} doctorId - User ID of the doctor
 * @param {Date|string} appointmentDateTime - Proposed appointment start date & time
 * @param {number} durationMinutes - Proposed duration of appointment
 * @param {string} [excludeAppointmentId] - Existing appointment ID to exclude (during edit)
 * @returns {Promise<{available: boolean, message?: string}>}
 */
async function checkDoctorAvailability(doctorId, appointmentDateTime, durationMinutes = 30, excludeAppointmentId = null) {
  if (!doctorId) {
    return { available: true }; // No doctor assigned initially
  }

  const newStart = parseClinicDateTime(appointmentDateTime);
  if (isNaN(newStart.getTime())) {
    return { available: false, message: 'Invalid appointment date and time.' };
  }

  const now = new Date();
  if (newStart < now) {
    return { available: false, message: 'Appointment date and time must be in the future.' };
  }

  const duration = Number(durationMinutes) || 30;
  const newEnd = new Date(newStart.getTime() + duration * 60000);

  // 1. Fetch Doctor details
  const doctor = await User.findById(doctorId).lean();
  if (!doctor) {
    return { available: false, message: 'Selected doctor/staff member not found.' };
  }

  // 2. Check date-specific overrides ALWAYS (blocked days apply regardless of enabled toggle)
  if (doctor.workingHours) {
    const startParts = getClinicDateParts(newStart);
    const endParts = getClinicDateParts(newEnd);
    const dateKey = startParts.dateKey;

    const specialDates = doctor.workingHours.specialDates || [];
    const override = specialDates.find(o => o.date === dateKey);

    const getMinutesFromStr = (str) => {
      const [h, m] = str.split(':').map(Number);
      return h * 60 + m;
    };

    const newStartMinutes = startParts.minutesSinceMidnight;
    const newEndMinutes = endParts.dateKey === dateKey
      ? endParts.minutesSinceMidnight
      : endParts.minutesSinceMidnight + 24 * 60;

    if (override) {
      // If day is specifically marked as blocked/holiday – ALWAYS enforce
      if (!override.enabled) {
        return {
          available: false,
          message: `${doctor.firstName} ${doctor.lastName} is unavailable (Off/Holiday) on ${dateKey}.`
        };
      }

      // If day has custom overridden hours – ALWAYS enforce
      const startHourStr = override.startTime || '09:00';
      const endHourStr = override.endTime || '17:00';

      const workingStartMinutes = getMinutesFromStr(startHourStr);
      const workingEndMinutes = getMinutesFromStr(endHourStr);

      if (newStartMinutes < workingStartMinutes || newEndMinutes > workingEndMinutes) {
        return {
          available: false,
          message: `${doctor.firstName} ${doctor.lastName} is only available between ${startHourStr} and ${endHourStr} on ${dateKey}.`
        };
      }
    } else if (doctor.workingHours.enabled) {
      // Fallback to default weekly schedule rules (only when enabled toggle is ON)
      const weekdayName = startParts.weekday;

      const allowedDays = doctor.workingHours.days || [];
      if (!allowedDays.includes(weekdayName)) {
        return {
          available: false,
          message: `${doctor.firstName} ${doctor.lastName} is not scheduled to work on ${weekdayName}s.`
        };
      }

      const startHourStr = doctor.workingHours.startTime || '09:00';
      const endHourStr = doctor.workingHours.endTime || '17:00';

      const workingStartMinutes = getMinutesFromStr(startHourStr);
      const workingEndMinutes = getMinutesFromStr(endHourStr);

      if (newStartMinutes < workingStartMinutes || newEndMinutes > workingEndMinutes) {
        return {
          available: false,
          message: `${doctor.firstName} ${doctor.lastName} is only available between ${startHourStr} and ${endHourStr}.`
        };
      }
    }
  }

  // 3. Check for overlapping appointments (query +-24h window so clinic day boundaries are covered regardless of server TZ)
  const windowStart = new Date(newStart.getTime() - 24 * 60 * 60 * 1000);
  const windowEnd = new Date(newEnd.getTime() + 24 * 60 * 60 * 1000);

  const dayAppointments = await Appointment.find({
    doctorId,
    status: { $nin: ['Cancelled', 'No Show'] },
    appointmentDateTime: { $gte: windowStart, $lte: windowEnd }
  }).lean();

  for (const appt of dayAppointments) {
    if (excludeAppointmentId && appt._id.toString() === excludeAppointmentId.toString()) {
      continue;
    }

    const apptStart = new Date(appt.appointmentDateTime);
    const apptDuration = Number(appt.durationMinutes) || 30;
    const apptEnd = new Date(apptStart.getTime() + apptDuration * 60000);

    // Overlap condition
    if (newStart < apptEnd && newEnd > apptStart) {
      const timeFormatter = (d) => d.toLocaleTimeString('en-US', {
        timeZone: CLINIC_TIMEZONE,
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
      return {
        available: false,
        message: `Doctor is already booked from ${timeFormatter(apptStart)} to ${timeFormatter(apptEnd)}.`
      };
    }
  }

  return { available: true };
}

/**
 * Computes a staff member's availability for a whole calendar day (in the clinic
 * timezone). Used to display availability proactively (before a booking is
 * attempted) while staying consistent with checkDoctorAvailability().
 * @param {object} doctor - lean User doc containing `workingHours`
 * @param {string} dateKey - 'YYYY-MM-DD'
 * @returns {{status:'work'|'custom'|'off'|'open', startTime:string|null, endTime:string|null, reason?:string}}
 */
function getDoctorDayAvailability(doctor, dateKey) {
  const wh = doctor && doctor.workingHours ? doctor.workingHours : null;
  if (!wh) {
    return { status: 'open', startTime: null, endTime: null };
  }

  const parsed = parseClinicDateTime(`${dateKey}T12:00:00`);
  const weekday = isNaN(parsed.getTime()) ? null : getClinicDateParts(parsed).weekday;

  // Date-specific overrides always win
  const override = (wh.specialDates || []).find((o) => o && o.date === dateKey);
  if (override) {
    if (!override.enabled) {
      return { status: 'off', reason: 'override', startTime: null, endTime: null };
    }
    return {
      status: 'custom',
      startTime: override.startTime || wh.startTime || null,
      endTime: override.endTime || wh.endTime || null
    };
  }

  // Weekly defaults only apply when restrictions are enabled
  if (wh.enabled) {
    const days = wh.days || [];
    if (!weekday || !days.includes(weekday)) {
      return { status: 'off', reason: 'not-scheduled', startTime: null, endTime: null };
    }
    return { status: 'work', startTime: wh.startTime || null, endTime: wh.endTime || null };
  }

  // No restrictions configured → unrestricted
  return { status: 'open', startTime: null, endTime: null };
}

module.exports = { checkDoctorAvailability, getDoctorDayAvailability, parseClinicDateTime, getClinicDateParts, CLINIC_TIMEZONE };
