const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const mongoose = require('mongoose');
const IPDAdmission = require('../models/IPDAdmission');
const WardBed = require('../models/WardBed');
const Patient = require('../models/Patient');
const User = require('../models/User');
const NurseTask = require('../models/NurseTask');
const MedicalInvoice = require('../models/MedicalInvoice');
const Notification = require('../models/Notification');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const displayName = (user) => {
  if (!user) return 'Staff';
  if (user.firstName && user.lastName) return `${user.firstName} ${user.lastName}`;
  return user.firstName || user.email || 'Staff';
};

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const losDays = (admitDate, endDate = new Date()) => {
  if (!admitDate) return 0;
  const start = new Date(admitDate).getTime();
  const end = new Date(endDate).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 0;
  return Math.max(1, Math.ceil((end - start) / MS_PER_DAY));
};

/* ──────────────────────────────────────────────────────────────────────────
 * BED BOARD
 * ────────────────────────────────────────────────────────────────────────── */

/**
 * GET /api/ipd/beds
 * List configured beds, enriched with live occupancy from active admissions.
 */
router.get('/beds', auth, async (req, res) => {
  try {
    const beds = await WardBed.find({}).sort({ wardName: 1, roomNumber: 1, bedNumber: 1 }).lean();
    const admissions = await IPDAdmission.find({ status: 'active' })
      .populate('patientId', 'firstName lastName patientId')
      .lean();
    const occ = {};
    admissions.forEach((a) => {
      const key = `${a.wardName}|${a.roomNumber}|${a.bedNumber}`;
      occ[key] = a;
    });
    const enriched = beds.map((b) => {
      const key = `${b.wardName}|${b.roomNumber}|${b.bedNumber}`;
      const adm = occ[key];
      return {
        ...b,
        occupied: !!adm,
        admissionId: adm ? adm._id : null,
        patientName: adm ? (adm.patientName || '') : null,
        acuity: adm ? (adm.acuity || 'stable') : null,
        admitDate: adm ? adm.admitDate : null,
        admittingDoctorName: adm ? adm.admittingDoctorName : null,
        losDays: adm ? losDays(adm.admitDate) : 0
      };
    });
    return res.json({ success: true, data: enriched });
  } catch (err) {
    console.error('IPD bed board error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/ipd/beds
 * Create one or many beds. Body: bed object or { beds: [bed, ...] }.
 * Bed: { wardName, roomNumber, bedNumber, bedType?, dailyRate?, status?, notes? }
 */
router.post('/beds', auth, async (req, res) => {
  try {
    const payload = Array.isArray(req.body?.beds) ? req.body.beds : [req.body];
    const beds = payload.filter((b) => b && b.roomNumber && b.bedNumber);
    if (beds.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one bed with roomNumber and bedNumber is required' });
    }
    const clinicId = req.tenantId && req.tenantId !== '*' ? req.tenantId : (req.user?.clinicId || 'default');
    const results = [];
    for (const b of beds) {
      const doc = await WardBed.findOneAndUpdate(
        {
          clinicId,
          wardName: (b.wardName || 'General Ward').trim(),
          roomNumber: String(b.roomNumber).trim(),
          bedNumber: String(b.bedNumber).trim()
        },
        {
          $set: {
            bedType: b.bedType || 'general',
            dailyRate: Number(b.dailyRate) || 0,
            status: b.status || 'available',
            notes: b.notes || '',
            updatedAt: new Date()
          },
          $setOnInsert: { createdAt: new Date() }
        },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      ).lean();
      results.push(doc);
    }
    return res.status(201).json({ success: true, data: results });
  } catch (err) {
    console.error('IPD create beds error:', err);
    const status = err.code === 11000 ? 409 : 500;
    return res.status(status).json({ success: false, message: err.message });
  }
});

/**
 * PATCH /api/ipd/beds/:id
 * Update a bed's class, rate, availability status or notes.
 */
router.patch('/beds/:id', auth, async (req, res) => {
  try {
    const { bedType, dailyRate, status, notes, wardName, roomNumber, bedNumber } = req.body || {};
    const update = { updatedAt: new Date() };
    if (bedType !== undefined) update.bedType = bedType;
    if (dailyRate !== undefined) update.dailyRate = Number(dailyRate) || 0;
    if (status !== undefined) update.status = status;
    if (notes !== undefined) update.notes = notes;
    if (wardName !== undefined) update.wardName = wardName;
    if (roomNumber !== undefined) update.roomNumber = roomNumber;
    if (bedNumber !== undefined) update.bedNumber = bedNumber;
    const bed = await WardBed.findByIdAndUpdate(req.params.id, { $set: update }, { new: true }).lean();
    if (!bed) return res.status(404).json({ success: false, message: 'Bed not found' });
    return res.json({ success: true, data: bed });
  } catch (err) {
    console.error('IPD update bed error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * DELETE /api/ipd/beds/:id
 */
router.delete('/beds/:id', auth, async (req, res) => {
  try {
    const bed = await WardBed.findByIdAndDelete(req.params.id).lean();
    if (!bed) return res.status(404).json({ success: false, message: 'Bed not found' });
    return res.json({ success: true, data: bed });
  } catch (err) {
    console.error('IPD delete bed error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/ipd/census
 * Occupancy + flow analytics for the headboard.
 */
router.get('/census', auth, async (req, res) => {
  try {
    const [beds, admissions, activeAdmissions] = await Promise.all([
      WardBed.find({}).lean(),
      IPDAdmission.find({}).select('status admitDate dischargeDate acuity wardName').lean(),
      IPDAdmission.find({ status: 'active' }).select('admitDate acuity').lean()
    ]);
    const totalBeds = beds.length;
    const occupiedBeds = activeAdmissions.length;
    const availableBeds = beds.filter((b) => b.status === 'available').length;
    const cleaningBeds = beds.filter((b) => b.status === 'cleaning').length;
    const maintenanceBeds = beds.filter((b) => b.status === 'maintenance').length;
    const today = startOfToday();
    const admissionsToday = admissions.filter((a) => a.admitDate && new Date(a.admitDate) >= today).length;
    const dischargesToday = admissions.filter((a) => a.dischargeDate && new Date(a.dischargeDate) >= today).length;
    const discharged = admissions.filter((a) => a.status === 'discharged' && a.admitDate && a.dischargeDate);
    const losPool = discharged.length > 0 ? discharged : activeAdmissions;
    const avgLos = losPool.length > 0
      ? Math.round((losPool.reduce((sum, a) => sum + losDays(a.admitDate, a.dischargeDate || new Date()), 0) / losPool.length) * 10) / 10
      : 0;
    const criticalCount = activeAdmissions.filter((a) => a.acuity === 'critical').length;
    const watchCount = activeAdmissions.filter((a) => a.acuity === 'watch').length;
    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
    return res.json({
      success: true,
      data: {
        totalBeds,
        occupiedBeds,
        availableBeds,
        cleaningBeds,
        maintenanceBeds,
        occupancyRate,
        admissionsToday,
        dischargesToday,
        averageLengthOfStay: avgLos,
        criticalCount,
        watchCount
      }
    });
  } catch (err) {
    console.error('IPD census error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/* ──────────────────────────────────────────────────────────────────────────
 * ADMISSIONS
 * ────────────────────────────────────────────────────────────────────────── */

/**
 * GET /api/ipd/admissions
 * List IPD admissions. Query: status=active|discharged (optional)
 */
router.get('/admissions', auth, async (req, res) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status && ['active', 'discharged'].includes(status)) {
      query.status = status;
    }
    const admissions = await IPDAdmission.find(query)
      .populate('patientId', 'firstName lastName patientId dateOfBirth gender')
      .populate('admittingDoctorId', 'firstName lastName')
      .sort({ admitDate: -1 })
      .lean();
    return res.json({ success: true, data: admissions });
  } catch (err) {
    console.error('IPD admissions list error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/ipd/patients
 * List currently admitted patients (status Admitted). For nurse/doctor ward view.
 */
router.get('/patients', auth, async (req, res) => {
  try {
    const patients = await Patient.find({ status: 'Admitted', isActive: true })
      .populate('assignedDoctorId', 'firstName lastName')
      .populate('assignedNurseId', 'firstName lastName')
      .sort({ lastUpdated: -1 })
      .lean();
    const admissions = await IPDAdmission.find({ status: 'active' })
      .populate('patientId', 'firstName lastName patientId')
      .lean();
    const admissionByPatient = {};
    admissions.forEach(a => {
      if (a.patientId && a.patientId._id) {
        admissionByPatient[a.patientId._id.toString()] = a;
      }
    });
    const enriched = patients.map(p => {
      const adm = admissionByPatient[p._id.toString()];
      return {
        ...p,
        admission: adm ? {
          wardName: adm.wardName,
          roomNumber: adm.roomNumber,
          bedNumber: adm.bedNumber,
          admitDate: adm.admitDate,
          admissionId: adm._id,
          acuity: adm.acuity || 'stable',
          losDays: losDays(adm.admitDate)
        } : null
      };
    });
    return res.json({ success: true, data: enriched });
  } catch (err) {
    console.error('IPD patients list error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/ipd/admit
 * Admit a patient to IPD (ward/bed). Creates admission, sets patient status to Admitted.
 * Body: patientId (MongoDB _id or patientId string), wardName?, wardType?, roomNumber,
 *       bedNumber, bedType?, dailyBedRate?, admissionNotes?, provisionalDiagnosis?,
 *       attendingNurseId?, acuity?
 */
router.post('/admit', auth, async (req, res) => {
  try {
    const {
      patientId, wardName, wardType, roomNumber, bedNumber,
      bedType, dailyBedRate, admissionNotes, provisionalDiagnosis,
      attendingNurseId, acuity
    } = req.body;
    if (!patientId || !roomNumber || !bedNumber) {
      return res.status(400).json({
        success: false,
        message: 'patientId, roomNumber, and bedNumber are required'
      });
    }
    if (!req.user || !req.user._id) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }
    // Support both MongoDB _id and patientId string (e.g. P24650-4650)
    let patient = null;
    if (mongoose.Types.ObjectId.isValid(patientId) && String(patientId).length === 24) {
      patient = await Patient.findById(patientId);
    }
    if (!patient) {
      patient = await Patient.findOne({ patientId: String(patientId) });
    }
    if (!patient) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }
    const existingActive = await IPDAdmission.findOne({
      patientId: patient._id,
      status: 'active'
    });
    if (existingActive) {
      return res.status(400).json({
        success: false,
        message: 'Patient is already admitted. Discharge first to admit again.'
      });
    }
    const ward = wardName || 'General Ward';
    // Block admitting into a bed flagged for maintenance/cleaning.
    const configuredBed = await WardBed.findOne({
      wardName: ward.trim(),
      roomNumber: String(roomNumber).trim(),
      bedNumber: String(bedNumber).trim()
    }).lean();
    if (configuredBed && configuredBed.status && configuredBed.status !== 'available') {
      return res.status(409).json({
        success: false,
        message: `Bed is currently marked "${configuredBed.status}". Set it available before admitting.`
      });
    }
    const doctorName = displayName(req.user);
    const patientName = `${patient.firstName || ''} ${patient.lastName || ''}`.trim() || 'Unknown';
    const resolvedBedType = bedType || configuredBed?.bedType || 'general';
    const resolvedRate = (dailyBedRate !== undefined && dailyBedRate !== null && dailyBedRate !== '')
      ? Number(dailyBedRate)
      : (configuredBed?.dailyRate || 0);
    let attendingNurseName;
    if (attendingNurseId) {
      const nurse = await User.findById(attendingNurseId).select('firstName lastName').lean();
      attendingNurseName = nurse ? displayName(nurse) : undefined;
    }
    const admission = new IPDAdmission({
      patientId: patient._id,
      patientName,
      wardName: ward,
      wardType: wardType || 'General',
      roomNumber: String(roomNumber).trim(),
      bedNumber: String(bedNumber).trim(),
      bedType: resolvedBedType,
      dailyBedRate: resolvedRate || 0,
      admittingDoctorId: req.user._id,
      admittingDoctorName: doctorName,
      attendingNurseId: attendingNurseId || undefined,
      attendingNurseName,
      provisionalDiagnosis: provisionalDiagnosis || '',
      acuity: acuity || 'stable',
      status: 'active',
      admissionNotes: admissionNotes || ''
    });
    await admission.save();
    patient.status = 'Admitted';
    patient.roomNumber = admission.roomNumber;
    patient.lastUpdated = new Date();
    await patient.save();
    const populated = await IPDAdmission.findById(admission._id)
      .populate('patientId', 'firstName lastName patientId')
      .populate('admittingDoctorId', 'firstName lastName')
      .lean();
    return res.status(201).json({ success: true, data: populated });
  } catch (err) {
    console.error('IPD admit error:', err);
    const status = err.name === 'ValidationError' ? 400 : 500;
    return res.status(status).json({ success: false, message: err.message });
  }
});

/**
 * PATCH /api/ipd/admissions/:id/discharge
 * Discharge patient: set admission status to discharged, set patient status to Discharged.
 * Body: { dischargeNotes?, dischargeType? }
 */
router.patch('/admissions/:id/discharge', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { dischargeNotes, dischargeType } = req.body || {};
    const admission = await IPDAdmission.findById(id);
    if (!admission) {
      return res.status(404).json({ success: false, message: 'Admission not found' });
    }
    if (admission.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Admission is already discharged' });
    }
    admission.status = 'discharged';
    admission.dischargeDate = new Date();
    if (dischargeType) admission.dischargeType = dischargeType;
    if (dischargeNotes) admission.dischargeNotes = dischargeNotes;
    await admission.save();
    await Patient.findByIdAndUpdate(admission.patientId, {
      status: 'Discharged',
      lastUpdated: new Date()
    });
    // Free the bed for the next admission.
    await WardBed.findOneAndUpdate(
      {
        wardName: admission.wardName,
        roomNumber: admission.roomNumber,
        bedNumber: admission.bedNumber
      },
      { $set: { status: 'available', updatedAt: new Date() } }
    );
    const populated = await IPDAdmission.findById(admission._id)
      .populate('patientId', 'firstName lastName patientId')
      .lean();
    return res.json({ success: true, data: populated });
  } catch (err) {
    console.error('IPD discharge error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/ipd/admissions/:id/transfer
 * Move an admitted patient to another ward/room/bed (intra-hospital transfer).
 * Body: { wardName, roomNumber, bedNumber, reason? }
 */
router.post('/admissions/:id/transfer', auth, async (req, res) => {
  try {
    const { wardName, roomNumber, bedNumber, reason } = req.body || {};
    if (!roomNumber || !bedNumber) {
      return res.status(400).json({ success: false, message: 'roomNumber and bedNumber are required' });
    }
    const admission = await IPDAdmission.findById(req.params.id);
    if (!admission) return res.status(404).json({ success: false, message: 'Admission not found' });
    if (admission.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Only active admissions can be transferred' });
    }
    const toWard = (wardName || admission.wardName || 'General Ward').trim();
    const occupied = await IPDAdmission.findOne({
      status: 'active',
      wardName: toWard,
      roomNumber: String(roomNumber).trim(),
      bedNumber: String(bedNumber).trim(),
      _id: { $ne: admission._id }
    });
    if (occupied) {
      return res.status(409).json({ success: false, message: 'Target bed is already occupied' });
    }
    admission.transferHistory.push({
      fromWard: admission.wardName,
      fromRoom: admission.roomNumber,
      fromBed: admission.bedNumber,
      toWard,
      toRoom: String(roomNumber).trim(),
      toBed: String(bedNumber).trim(),
      reason: reason || '',
      transferredById: req.user._id,
      transferredByName: displayName(req.user),
      transferredAt: new Date()
    });
    // Adopt the destination bed's class/tariff when it is a configured bed.
    const targetBed = await WardBed.findOne({
      wardName: toWard,
      roomNumber: String(roomNumber).trim(),
      bedNumber: String(bedNumber).trim()
    }).lean();
    admission.wardName = toWard;
    admission.roomNumber = String(roomNumber).trim();
    admission.bedNumber = String(bedNumber).trim();
    if (targetBed) {
      admission.bedType = targetBed.bedType || admission.bedType;
      if (targetBed.dailyRate) admission.dailyBedRate = targetBed.dailyRate;
    }
    await admission.save();
    await Patient.findByIdAndUpdate(admission.patientId, {
      roomNumber: admission.roomNumber,
      lastUpdated: new Date()
    });
    const populated = await IPDAdmission.findById(admission._id)
      .populate('patientId', 'firstName lastName patientId')
      .lean();
    return res.json({ success: true, data: populated });
  } catch (err) {
    console.error('IPD transfer error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/ipd/admissions/:id/nursing-notes
 * Add a structured nursing note (DAR) for the current shift.
 */
router.post('/admissions/:id/nursing-notes', auth, async (req, res) => {
  try {
    const { shift, data, action, response } = req.body || {};
    if (!data && !action && !response) {
      return res.status(400).json({ success: false, message: 'At least one of data, action or response is required' });
    }
    const admission = await IPDAdmission.findById(req.params.id);
    if (!admission) return res.status(404).json({ success: false, message: 'Admission not found' });
    admission.nursingNotes.push({
      shift: shift || 'morning',
      data: data || '',
      action: action || '',
      response: response || '',
      recordedById: req.user._id,
      recordedByName: displayName(req.user),
      recordedAt: new Date()
    });
    await admission.save();
    return res.status(201).json({ success: true, data: admission.nursingNotes });
  } catch (err) {
    console.error('IPD nursing note error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/ipd/admissions/:id/doctor-notes
 * Add a doctor daily progress note (SOAP).
 */
router.post('/admissions/:id/doctor-notes', auth, async (req, res) => {
  try {
    const { subjective, objective, assessment, plan, acuity } = req.body || {};
    if (!subjective && !objective && !assessment && !plan) {
      return res.status(400).json({ success: false, message: 'At least one SOAP field is required' });
    }
    const admission = await IPDAdmission.findById(req.params.id);
    if (!admission) return res.status(404).json({ success: false, message: 'Admission not found' });
    admission.doctorNotes.push({
      subjective: subjective || '',
      objective: objective || '',
      assessment: assessment || '',
      plan: plan || '',
      recordedById: req.user._id,
      recordedByName: displayName(req.user),
      recordedAt: new Date()
    });
    if (acuity && ['stable', 'watch', 'critical'].includes(acuity)) admission.acuity = acuity;
    await admission.save();
    return res.status(201).json({ success: true, data: admission.doctorNotes });
  } catch (err) {
    console.error('IPD doctor note error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/ipd/admissions/:id/acuity
 * Persist the current acuity band (e.g. derived from NEWS2 on the client).
 * Body: { acuity: 'stable'|'watch'|'critical', news2Score? }
 */
router.post('/admissions/:id/acuity', auth, async (req, res) => {
  try {
    const { acuity } = req.body || {};
    if (!['stable', 'watch', 'critical'].includes(acuity)) {
      return res.status(400).json({ success: false, message: 'acuity must be stable, watch or critical' });
    }
    const admission = await IPDAdmission.findByIdAndUpdate(
      req.params.id,
      { $set: { acuity, updatedAt: new Date() } },
      { new: true }
    ).lean();
    if (!admission) return res.status(404).json({ success: false, message: 'Admission not found' });
    return res.json({ success: true, data: admission });
  } catch (err) {
    console.error('IPD acuity error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/ipd/admissions/:id/discharge-summary
 * Save (or update) the digital discharge summary.
 * Body: { diagnosis, hospitalCourse, conditionOnDischarge, medications, followUp, diet, activity }
 */
router.post('/admissions/:id/discharge-summary', auth, async (req, res) => {
  try {
    const { diagnosis, hospitalCourse, conditionOnDischarge, medications, followUp, diet, activity } = req.body || {};
    const admission = await IPDAdmission.findById(req.params.id);
    if (!admission) return res.status(404).json({ success: false, message: 'Admission not found' });
    admission.dischargeSummary = {
      diagnosis: diagnosis || admission.dischargeSummary?.diagnosis || '',
      hospitalCourse: hospitalCourse || admission.dischargeSummary?.hospitalCourse || '',
      conditionOnDischarge: conditionOnDischarge || admission.dischargeSummary?.conditionOnDischarge || '',
      medications: medications || admission.dischargeSummary?.medications || '',
      followUp: followUp || admission.dischargeSummary?.followUp || '',
      diet: diet || admission.dischargeSummary?.diet || '',
      activity: activity || admission.dischargeSummary?.activity || '',
      generatedById: req.user._id,
      generatedByName: displayName(req.user),
      generatedAt: new Date()
    };
    if (diagnosis) admission.finalDiagnosis = diagnosis;
    await admission.save();
    return res.json({ success: true, data: admission.dischargeSummary });
  } catch (err) {
    console.error('IPD discharge summary error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/ipd/admissions/:id/bed-charge
 * Add bed charge (per day) to the patient's invoice for this admission.
 * Body: days (number), unitPrice (optional; default from service or env), description?
 * Creates or uses admission.invoiceId.
 */
router.post('/admissions/:id/bed-charge', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { days, unitPrice, description } = req.body || {};
    const numDays = Math.max(1, parseInt(days, 10) || 1);
    const admission = await IPDAdmission.findById(id).populate('patientId');
    if (!admission) {
      return res.status(404).json({ success: false, message: 'Admission not found' });
    }
    const pricePerDay = typeof unitPrice === 'number' && unitPrice >= 0 ? unitPrice : 0;
    if (pricePerDay <= 0) {
      return res.status(400).json({
        success: false,
        message: 'unitPrice (bed charge per day) is required and must be > 0'
      });
    }
    const total = numDays * pricePerDay;
    const desc = description || `IPD Bed - ${admission.wardName} Room ${admission.roomNumber} Bed ${admission.bedNumber} (${numDays} day(s))`;
    let invoice = admission.invoiceId
      ? await MedicalInvoice.findById(admission.invoiceId)
      : null;
    if (!invoice) {
      const invoiceNumber = `IPD-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const patientName = admission.patientId.firstName && admission.patientId.lastName
        ? `${admission.patientId.firstName} ${admission.patientId.lastName}` : 'Unknown';
      invoice = new MedicalInvoice({
        patient: admission.patientId._id,
        patientId: admission.patientId.patientId || admission.patientId._id.toString(),
        patientName,
        invoiceNumber,
        items: [],
        subtotal: 0,
        total: 0,
        balance: 0,
        amountPaid: 0,
        issueDate: new Date(),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        createdBy: req.user._id,
        lastUpdatedBy: req.user._id,
        status: 'pending'
      });
      await invoice.save();
      admission.invoiceId = invoice._id;
      await admission.save();
    }
    const newItem = {
      itemType: 'service',
      category: 'service',
      description: desc,
      quantity: numDays,
      unitPrice: pricePerDay,
      totalPrice: total,
      total,
      discount: 0,
      tax: 0,
      metadata: { ipdAdmissionId: admission._id, type: 'bed' },
      addedBy: req.user._id
    };
    invoice.items.push(newItem);
    const newTotal = (invoice.total || 0) + total;
    invoice.subtotal = newTotal;
    invoice.total = newTotal;
    invoice.balance = newTotal - (invoice.amountPaid || 0);
    await invoice.save();
    return res.json({
      success: true,
      data: { invoiceId: invoice._id, item: newItem, total }
    });
  } catch (err) {
    console.error('IPD bed charge error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/ipd/admissions/:id/order-vitals
 * Create a VITAL_SIGNS nurse task for this admitted patient (nurse will see and record).
 */
router.post('/admissions/:id/order-vitals', auth, async (req, res) => {
  try {
    const admission = await IPDAdmission.findById(req.params.id).populate('patientId');
    if (!admission || admission.status !== 'active') {
      return res.status(404).json({ success: false, message: 'Active admission not found' });
    }
    const patient = admission.patientId;
    const patientName = `${patient.firstName || ''} ${patient.lastName || ''}`.trim() || 'Unknown';
    const doctorName = displayName(req.user);
    const task = new NurseTask({
      patientId: patient._id,
      patientName,
      taskType: 'VITAL_SIGNS',
      description: `Record vitals (IPD - ${admission.wardName} Rm ${admission.roomNumber}/Bed ${admission.bedNumber})`,
      status: 'PENDING',
      priority: 'MEDIUM',
      assignedBy: req.user._id,
      assignedByName: doctorName,
      dueDate: new Date(),
      admissionId: admission._id,
      metadata: { source: 'ipd', admissionId: admission._id }
    });
    await task.save();
    return res.status(201).json({ success: true, data: task });
  } catch (err) {
    console.error('IPD order vitals error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/ipd/admissions/:id
 * Get one admission with patient and invoice info.
 */
router.get('/admissions/:id', auth, async (req, res) => {
  try {
    const admission = await IPDAdmission.findById(req.params.id)
      .populate('patientId', 'firstName lastName patientId dateOfBirth gender contactNumber')
      .populate('admittingDoctorId', 'firstName lastName')
      .populate('attendingNurseId', 'firstName lastName')
      .populate('invoiceId')
      .lean();
    if (!admission) {
      return res.status(404).json({ success: false, message: 'Admission not found' });
    }
    admission.losDays = losDays(admission.admitDate, admission.dischargeDate || new Date());
    return res.json({ success: true, data: admission });
  } catch (err) {
    console.error('IPD get admission error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/ipd/admissions/:id/send-report
 * Nurse sends IPD nursing report to the admitting doctor (creates notification).
 * Body: { reportText: string }
 */
router.post('/admissions/:id/send-report', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { reportText } = req.body || {};
    if (!reportText || typeof reportText !== 'string') {
      return res.status(400).json({ success: false, message: 'reportText is required' });
    }
    const admission = await IPDAdmission.findById(id)
      .populate('patientId', 'firstName lastName patientId')
      .populate('admittingDoctorId', 'firstName lastName');
    if (!admission) {
      return res.status(404).json({ success: false, message: 'Admission not found' });
    }
    if (admission.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Admission is not active' });
    }
    const doctorId = admission.admittingDoctorId && admission.admittingDoctorId._id
      ? admission.admittingDoctorId._id
      : admission.admittingDoctorId;
    if (!doctorId) {
      return res.status(400).json({ success: false, message: 'No admitting doctor for this admission' });
    }
    const patientName = admission.patientName || (admission.patientId
      ? `${admission.patientId.firstName || ''} ${admission.patientId.lastName || ''}`.trim()
      : 'Patient') || 'Patient';
    const nurseName = displayName(req.user);
    const shortMessage = reportText.length > 200 ? reportText.slice(0, 200) + '…' : reportText;
    const notification = new Notification({
      title: `IPD nursing report: ${patientName}`,
      message: shortMessage,
      type: 'ipd_nurse_report',
      senderId: req.user._id.toString(),
      senderRole: req.user.role || 'nurse',
      recipientId: doctorId.toString(),
      recipientRole: 'doctor',
      priority: 'medium',
      category: 'patient',
      data: {
        patientId: admission.patientId && admission.patientId._id ? admission.patientId._id : admission.patientId,
        patientName,
        admissionId: admission._id,
        wardName: admission.wardName,
        roomNumber: admission.roomNumber,
        bedNumber: admission.bedNumber,
        reportText,
        nurseName
      }
    });
    await notification.save();
    return res.status(201).json({ success: true, data: { notificationId: notification._id }, message: 'Report sent to doctor.' });
  } catch (err) {
    console.error('IPD send report error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
