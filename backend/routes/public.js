const express = require('express');
const router = express.Router();
const Service = require('../models/Service');
const HealthPackage = require('../models/HealthPackage');
const Patient = require('../models/Patient');
const PatientCard = require('../models/PatientCard');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const CardType = require('../models/CardType');
const { checkDoctorAvailability, parseClinicDateTime, CLINIC_TIMEZONE } = require('../utils/appointmentValidation');

function getEffectiveClinic(req, fallback = 'new-life') {
  const c = req.body?.clinicId || req.query?.clinicId || req.query?.clinic || req.headers['x-clinic-id'] || req.tenantId;
  if (c && typeof c === 'string' && c.trim() && c !== 'default' && c !== '*' && c !== 'all') {
    return c.trim();
  }
  return fallback;
}

// GET /api/public/doctors - Get active staff for booking (doctors, nurses, lab, imaging)
router.get('/doctors', async (req, res) => {
  try {
    const staff = await User.find({ 
      role: { $in: ['doctor', 'nurse', 'lab', 'imaging'] }, 
      isActive: true 
    })
      .select('firstName lastName role specialization')
      .sort({ firstName: 1 })
      .lean();

    const formatted = staff.map(member => ({
      id: member._id,
      firstName: member.firstName || '',
      lastName: member.lastName || '',
      role: member.role || 'doctor',
      specialization: member.specialization || (member.role === 'nurse' ? 'Nurse' : member.role === 'lab' ? 'Lab Technician' : member.role === 'imaging' ? 'Imaging Specialist' : 'General Practitioner'),
    }));

    res.json({ success: true, count: formatted.length, data: formatted });
  } catch (error) {
    console.error('Error fetching public staff:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch staff', error: error.message });
  }
});

// GET /api/public/services - Get all active services
router.get('/services', async (req, res) => {
  try {
    const services = await Service.find({ isActive: true }).sort({ name: 1 }).lean();
    res.json({ success: true, count: services.length, data: services });
  } catch (error) {
    console.error('Error fetching public services:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch services', error: error.message });
  }
});

// GET /api/public/packages - Get all active health packages
router.get('/packages', async (req, res) => {
  try {
    const packages = await HealthPackage.find({ is_active: true }).sort({ name: 1 }).lean();
    res.json({ success: true, count: packages.length, data: packages });
  } catch (error) {
    console.error('Error fetching public health packages:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch health packages', error: error.message });
  }
});

// GET /api/public/card-types - Get all active card types
router.get('/card-types', async (req, res) => {
  try {
    const cardTypes = await CardType.find({ isActive: true }).sort({ price: 1 }).lean();
    res.json({ success: true, count: cardTypes.length, data: cardTypes });
  } catch (error) {
    console.error('Error fetching public card types:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch card types', error: error.message });
  }
});

// POST /api/public/find-patient - Check if patient exists (flexible lookup by ID and/or phone)
router.post('/find-patient', async (req, res) => {
  try {
    const { patientId, contactNumber } = req.body;
    const pidClean = (patientId || '').trim();
    const phoneClean = (contactNumber || '').replace(/\D/g, '');
    const phoneLast9 = phoneClean.slice(-9);

    if (!pidClean && !phoneLast9) {
      return res.status(400).json({ success: false, message: 'Please provide either Patient ID or Contact Number.' });
    }

    let patient = null;

    // 1. If both are provided, try exact/flexible match first
    if (pidClean && phoneLast9) {
      patient = await Patient.findOne({
        patientId: new RegExp('^' + pidClean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i'),
        contactNumber: new RegExp(phoneLast9 + '$')
      }).lean();

      // If not found together, lookup by unique patientId directly
      if (!patient) {
        patient = await Patient.findOne({
          patientId: new RegExp('^' + pidClean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i')
        }).lean();
      }

      // If still not found, lookup by phone directly
      if (!patient && phoneLast9.length >= 7) {
        patient = await Patient.findOne({
          contactNumber: new RegExp(phoneLast9 + '$')
        }).lean();
      }
    } else if (pidClean) {
      // 2. Lookup by Patient ID only
      patient = await Patient.findOne({
        patientId: new RegExp('^' + pidClean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i')
      }).lean();
    } else if (phoneLast9 && phoneLast9.length >= 7) {
      // 3. Lookup by phone number only
      patient = await Patient.findOne({
        contactNumber: new RegExp(phoneLast9 + '$')
      }).lean();
    }

    if (!patient) {
      return res.status(404).json({ success: false, message: 'No patient matches the provided ID or Contact Number.' });
    }

    // Find any existing upcoming or recent scheduled appointment
    const activeAppointment = await Appointment.findOne({
      patientId: patient._id,
      status: 'Scheduled'
    }).populate('doctorId', 'firstName lastName specialization').sort({ appointmentDateTime: -1 }).lean();

    res.json({ success: true, data: { ...patient, activeAppointment } });
  } catch (error) {
    console.error('Error finding patient:', error);
    res.status(500).json({ success: false, message: 'Error checking patient profile', error: error.message });
  }
});

// POST /api/public/register-patient - Register new patient and generate card
router.post('/register-patient', async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      gender,
      age,
      dateOfBirth,
      contactNumber,
      email,
      bloodType,
      allergies,
      cardType
    } = req.body;

    if (!firstName || !lastName || !gender || !contactNumber) {
      return res.status(400).json({ success: false, message: 'First name, last name, gender, and contact number are required.' });
    }

    // Check if patient already exists with same name & phone number or same email to prevent duplicates
    const duplicateConditions = [];
    if (firstName && lastName && contactNumber) {
      duplicateConditions.push({
        firstName: new RegExp('^' + firstName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i'),
        lastName: new RegExp('^' + lastName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i'),
        contactNumber: contactNumber.trim()
      });
    }
    if (email && email.trim()) {
      duplicateConditions.push({ email: email.trim().toLowerCase() });
    }

    if (duplicateConditions.length > 0) {
      const existing = await Patient.findOne({
        $or: duplicateConditions
      }).lean();

      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'A patient with the same name and contact number (or email) is already registered.'
        });
      }
    }

    // 1. Create Patient
    const parsedAllergies = allergies
      ? String(allergies).split(',').map(a => ({ allergen: a.trim(), severity: 'mild' }))
      : [];

    const patient = new Patient({
      clinicId: getEffectiveClinic(req),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      gender,
      age: age ? Number(age) : undefined,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      contactNumber: contactNumber.trim(),
      email: email ? email.trim() : undefined,
      bloodType: bloodType || undefined,
      allergies: parsedAllergies,
      status: 'Outpatient'
    });

    await patient.save();

    // 2. Create Patient Card
    const cardCount = await PatientCard.countDocuments();
    const cardNumber = `CARD${String(cardCount + 1).padStart(6, '0')}`;
    const now = new Date();
    const expiryDate = new Date(now);
    expiryDate.setFullYear(expiryDate.getFullYear() + 1);

    // Lookup card type in database
    const cardTypeDoc = await CardType.findOne({
      isActive: true,
      $or: [
        { name: cardType },
        { value: cardType ? cardType.toLowerCase() : '' }
      ]
    }).lean();

    let amountPaid = 0;
    let benefits = { discountPercentage: 0, freeConsultations: 0, priorityAppointments: false, freeLabTests: 0 };

    if (cardTypeDoc) {
      amountPaid = cardTypeDoc.price;
      benefits = {
        discountPercentage: cardTypeDoc.discounts?.service || 0,
        freeConsultations: cardTypeDoc.freeConsultations || 0,
        priorityAppointments: cardTypeDoc.priorityAppointments || false,
        freeLabTests: cardTypeDoc.freeLabTests || 0
      };
    } else {
      // Fallback to legacy hardcoded values
      if (cardType === 'Basic') {
        amountPaid = 500;
        benefits = { discountPercentage: 5, freeConsultations: 1, priorityAppointments: false, freeLabTests: 0 };
      } else if (cardType === 'Premium') {
        amountPaid = 1200;
        benefits = { discountPercentage: 15, freeConsultations: 3, priorityAppointments: true, freeLabTests: 0 };
      } else if (cardType === 'VIP') {
        amountPaid = 2500;
        benefits = { discountPercentage: 25, freeConsultations: 999, priorityAppointments: true, freeLabTests: 5 };
      } else if (cardType === 'Family') {
        amountPaid = 4000;
        benefits = { discountPercentage: 20, freeConsultations: 5, priorityAppointments: true, freeLabTests: 2 };
      }
    }

    const patientCard = new PatientCard({
      patient: patient._id,
      cardNumber,
      type: cardType || 'Basic',
      status: 'Active',
      issuedDate: now,
      expiryDate,
      lastPaymentDate: now,
      amountPaid,
      benefits
    });

    await patientCard.save();

    res.status(201).json({
      success: true,
      message: 'Patient registered and card generated successfully.',
      data: {
        patient,
        patientCard
      }
    });
  } catch (error) {
    console.error('Error registering public patient:', error);
    res.status(500).json({ success: false, message: 'Patient registration failed', error: error.message });
  }
});

// POST /api/public/book-appointment - Schedule appointment (registers patient if new)
router.post('/book-appointment', async (req, res) => {
  try {
    const { isNewPatient, patientData, appointmentData } = req.body;

    if (isNewPatient && (!patientData || !patientData.firstName || !patientData.lastName || !patientData.contactNumber)) {
      return res.status(400).json({ success: false, message: 'New patient details (first name, last name, and contact) are required.' });
    }
    if (!appointmentData || !appointmentData.appointmentDateTime || !appointmentData.type) {
      return res.status(400).json({ success: false, message: 'Appointment details (date/time, type) are required.' });
    }
    if (!appointmentData.doctorId) {
      return res.status(400).json({ success: false, message: 'Please select a doctor or staff member for your appointment.' });
    }

    const parsedAppointmentDateTime = parseClinicDateTime(appointmentData.appointmentDateTime);
    if (isNaN(parsedAppointmentDateTime.getTime())) {
      return res.status(400).json({ success: false, message: 'Invalid appointment date and time.' });
    }

    // Verify Doctor Availability & Schedule Slots
    const availability = await checkDoctorAvailability(
      appointmentData.doctorId,
      parsedAppointmentDateTime,
      appointmentData.durationMinutes || 30,
      appointmentData.rescheduleAppointmentId || null
    );

    if (!availability.available) {
      return res.status(409).json({
        success: false,
        message: availability.message || 'The selected doctor is not available at this time.'
      });
    }

    let patientId;
    let patientDoc;

    if (isNewPatient) {
      // Check if patient already exists to prevent duplicate creation
      const existingPatient = await Patient.findOne({
        firstName: new RegExp('^' + patientData.firstName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i'),
        lastName: new RegExp('^' + patientData.lastName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i'),
        contactNumber: patientData.contactNumber.trim()
      });

      if (existingPatient) {
        patientDoc = existingPatient;
        patientId = existingPatient._id;
      } else {
        patientDoc = new Patient({
          clinicId: getEffectiveClinic(req),
          firstName: patientData.firstName.trim(),
          lastName: patientData.lastName.trim(),
          gender: patientData.gender || 'other',
          age: patientData.age ? Number(patientData.age) : undefined,
          dateOfBirth: patientData.dateOfBirth ? new Date(patientData.dateOfBirth) : undefined,
          contactNumber: patientData.contactNumber.trim(),
          email: patientData.email ? patientData.email.trim() : undefined,
          status: 'Outpatient'
        });
        await patientDoc.save();
        patientId = patientDoc._id;
      }
    } else {
      patientId = appointmentData.patientId;
      patientDoc = await Patient.findById(patientId);
      if (!patientDoc) {
        return res.status(404).json({ success: false, message: 'Patient profile not found.' });
      }
    }

    // Subscribe patient to health package and create invoice if packageId is supplied
    let patientPackageDoc;
    let medicalInvoiceDoc;

    if (appointmentData.packageId) {
      try {
        const HealthPackage = require('../models/HealthPackage');
        const PatientPackage = require('../models/PatientPackage');
        const MedicalInvoice = require('../models/MedicalInvoice');

        const healthPackage = await HealthPackage.findById(appointmentData.packageId);
        if (healthPackage) {
          const now = new Date();
          const startDate = now;
          const expiryDate = new Date(startDate);
          expiryDate.setDate(expiryDate.getDate() + healthPackage.validity_days);

          // Create PatientPackage subscription
          patientPackageDoc = new PatientPackage({
            clinicId: getEffectiveClinic(req, patientDoc.clinicId || 'new-life'),
            patient_id: patientId,
            package_id: healthPackage._id,
            purchased_date: startDate,
            expiry_date: expiryDate,
            total_visits: healthPackage.total_visits,
            visits_used: 0,
            visits_remaining: healthPackage.total_visits,
            status: 'active',
            payment_status: 'pending',
            amount_paid: 0,
            balance_due: healthPackage.price
          });
          await patientPackageDoc.save();

          // Create MedicalInvoice for the package subscription
          const invoiceNumber = await MedicalInvoice.generateInvoiceNumber();
          medicalInvoiceDoc = new MedicalInvoice({
            clinicId: getEffectiveClinic(req, patientDoc.clinicId || 'new-life'),
            invoiceNumber,
            patient: patientId,
            patientId: patientDoc.patientId || `PAT${String(Date.now()).slice(-6)}`,
            patientName: `${patientDoc.firstName} ${patientDoc.lastName}`.trim(),
            issueDate: startDate,
            dueDate: expiryDate,
            items: [{
              itemType: 'service',
              category: 'service',
              description: `Health Package Subscription: ${healthPackage.name}`,
              quantity: 1,
              unitPrice: healthPackage.price,
              total: healthPackage.price,
              notes: `Predefined package containing ${healthPackage.total_visits} visits, valid for ${healthPackage.validity_days} days.`
            }],
            subtotal: healthPackage.price,
            total: healthPackage.price,
            amountPaid: 0,
            balance: healthPackage.price,
            status: 'pending',
            paymentStatus: {
              current: 'unpaid',
              percentage: 0,
              history: []
            },
            source: 'reception',
            notes: `Public self-booking package subscription: ${healthPackage.name}`
          });
          await medicalInvoiceDoc.save();
          console.log(`✅ [PUBLIC BOOKING] Created PatientPackage and MedicalInvoice for package: ${healthPackage.name}`);
        } else {
          console.warn(`⚠️ [PUBLIC BOOKING] Health package template not found for ID: ${appointmentData.packageId}`);
        }
      } catch (err) {
        console.error('❌ [PUBLIC BOOKING] Failed to assign health package or generate invoice:', err);
        // Do not crash the booking process; proceed with creating the appointment
      }
    }

    // Book or Reschedule appointment
    let appointment;
    let isRescheduled = false;

    if (appointmentData.rescheduleAppointmentId) {
      appointment = await Appointment.findById(appointmentData.rescheduleAppointmentId);
      if (appointment) {
        const originalTime = appointment.appointmentDateTime;
        appointment.appointmentDateTime = parsedAppointmentDateTime;
        if (appointmentData.doctorId) appointment.doctorId = appointmentData.doctorId;
        if (appointmentData.type) appointment.type = appointmentData.type;
        if (appointmentData.reason) appointment.reason = appointmentData.reason.trim();
        appointment.status = 'Scheduled';
        appointment.notes = (appointment.notes || '') + ` | Rescheduled from ${new Date(originalTime).toLocaleString('en-US', { timeZone: CLINIC_TIMEZONE })} on ${new Date().toLocaleString('en-US', { timeZone: CLINIC_TIMEZONE })}`;
        await appointment.save();
        isRescheduled = true;
      }
    }

    if (!appointment) {
      appointment = new Appointment({
        clinicId: getEffectiveClinic(req, patientDoc.clinicId || 'new-life'),
        patientId,
        doctorId: appointmentData.doctorId || undefined,
        appointmentDateTime: parsedAppointmentDateTime,
        durationMinutes: appointmentData.durationMinutes ? Number(appointmentData.durationMinutes) : 30,
        reason: appointmentData.reason ? appointmentData.reason.trim() : 'Self-scheduled visit',
        type: appointmentData.type,
        status: 'Scheduled',
        notes: 'Self-booked via online portal'
      });
      await appointment.save();
    }

    res.status(isRescheduled ? 200 : 201).json({
      success: true,
      message: isRescheduled ? 'Appointment rescheduled successfully.' : 'Appointment scheduled successfully.',
      data: {
        appointment,
        isRescheduled,
        patient: {
          _id: patientDoc._id,
          patientId: patientDoc.patientId,
          firstName: patientDoc.firstName,
          lastName: patientDoc.lastName,
          contactNumber: patientDoc.contactNumber
        }
      }
    });
  } catch (error) {
    console.error('Error booking public appointment:', error);
    res.status(500).json({ success: false, message: 'Failed to schedule appointment', error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// Public Verified Lab Report Endpoints (for QR Code scanning & verification)
// ─────────────────────────────────────────────────────────────────────────────
const VerifiedLabReport = require('../models/VerifiedLabReport');
const os = require('os');

// Helper to get local network IP for mobile scanning compatibility
function getNetworkIp() {
  const networkInterfaces = os.networkInterfaces();
  const preferredPatterns = [
    /^10\./,
    /^192\.168\./,
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./
  ];

  for (const pattern of preferredPatterns) {
    for (const name in networkInterfaces) {
      for (const iface of networkInterfaces[name] || []) {
        if (iface.family === 'IPv4' && !iface.internal && pattern.test(iface.address)) {
          return iface.address;
        }
      }
    }
  }

  for (const name in networkInterfaces) {
    for (const iface of networkInterfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal && !iface.address.startsWith('169.254.')) {
        return iface.address;
      }
    }
  }

  return 'localhost';
}

// GET /api/public/server-info - Get server network IP for mobile QR codes
router.get('/server-info', (req, res) => {
  const ip = getNetworkIp();
  res.json({
    success: true,
    serverIp: ip,
    port: process.env.PORT || 5002
  });
});

// POST /api/public/lab-reports - Store or update a verified lab report snapshot
router.post('/lab-reports', async (req, res) => {
  try {
    const reportData = req.body;
    if (!reportData || !reportData.verificationCode) {
      return res.status(400).json({ success: false, message: 'verificationCode is required' });
    }

    const report = await VerifiedLabReport.findOneAndUpdate(
      { verificationCode: reportData.verificationCode.trim() },
      { ...reportData, verificationCode: reportData.verificationCode.trim() },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.json({
      success: true,
      message: 'Verified lab report registered successfully',
      data: report
    });
  } catch (error) {
    console.error('Error saving verified lab report:', error);
    res.status(500).json({ success: false, message: 'Failed to save verified lab report', error: error.message });
  }
});

// GET /api/public/lab-reports/:code - Public verification endpoint to fetch report
router.get('/lab-reports/:code', async (req, res) => {
  try {
    const { code } = req.params;
    if (!code) {
      return res.status(400).json({ success: false, message: 'Report code required' });
    }

    const cleanCode = code.trim();
    const report = await VerifiedLabReport.findOne({ 
      $or: [
        { verificationCode: { $regex: new RegExp(`^${cleanCode}$`, 'i') } },
        { verificationCode: { $regex: new RegExp(`${cleanCode}$`, 'i') } },
        { reportId: { $regex: new RegExp(`^${cleanCode}$`, 'i') } }
      ]
    });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'No verified laboratory report found with this verification code.'
      });
    }

    // Increment access stats
    report.accessCount = (report.accessCount || 0) + 1;
    report.lastAccessedAt = new Date();
    await report.save();

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error('Error retrieving verified lab report:', error);
    res.status(500).json({ success: false, message: 'Error retrieving verified lab report', error: error.message });
  }
});

module.exports = router;
