const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { auth } = require('../middleware/auth');

const HealthPackage = require('../models/HealthPackage');
const PatientPackage = require('../models/PatientPackage');
const PackageVisit = require('../models/PackageVisit');
const Patient = require('../models/Patient');
const NurseTask = require('../models/NurseTask');
const LabOrder = require('../models/LabOrder');
const MedicalInvoice = require('../models/MedicalInvoice');

// ==========================================
// 1. HEALTH PACKAGE TEMPLATES (ADMIN CATALOG)
// ==========================================

// @route   POST /api/packages
// @desc    Create a new package template
// @access  Private (Admin)
router.post('/packages', auth, async (req, res) => {
  try {
    const {
      name, description, total_visits, validity_days, price,
      services, category, tags, catalog_services, family_shared, max_members
    } = req.body;

    if (!name || !total_visits || !validity_days || price === undefined) {
      return res.status(400).json({ success: false, message: 'Please provide name, total visits, validity days, and price.' });
    }

    const catalogServices = Array.isArray(catalog_services) ? catalog_services : [];
    // Derive the display list from catalog refs when explicit names are not supplied
    const serviceNames = (services && services.length > 0)
      ? services
      : catalogServices.map((s) => s.name).filter(Boolean);

    const newPackage = new HealthPackage({
      clinicId: req.user?.clinicId || 'default',
      name,
      description,
      category: category || 'General',
      tags: tags || [],
      total_visits,
      validity_days,
      price,
      services: serviceNames,
      catalog_services: catalogServices,
      family_shared: !!family_shared,
      max_members: family_shared ? Math.max(2, Number(max_members) || 2) : 1
    });

    await newPackage.save();
    res.status(201).json({ success: true, message: 'Package template created successfully', data: newPackage });
  } catch (error) {
    console.error('Error creating package template:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   GET /api/packages
// @desc    List all package templates (both active and inactive)
// @access  Private
router.get('/packages', auth, async (req, res) => {
  try {
    const packages = await HealthPackage.find();
    res.json({ success: true, data: packages });
  } catch (error) {
    console.error('Error listing package templates:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/packages/:id
// @desc    Update a package template
// @access  Private (Admin)
router.put('/packages/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name, description, total_visits, validity_days, price,
      services, is_active, category, tags, catalog_services, family_shared, max_members
    } = req.body;

    const healthPackage = await HealthPackage.findById(id);
    if (!healthPackage) {
      return res.status(404).json({ success: false, message: 'Package template not found' });
    }

    if (name !== undefined) healthPackage.name = name;
    if (description !== undefined) healthPackage.description = description;
    if (category !== undefined) healthPackage.category = category;
    if (tags !== undefined) healthPackage.tags = tags;
    if (total_visits !== undefined) healthPackage.total_visits = total_visits;
    if (validity_days !== undefined) healthPackage.validity_days = validity_days;
    if (price !== undefined) healthPackage.price = price;
    if (catalog_services !== undefined) {
      healthPackage.catalog_services = Array.isArray(catalog_services) ? catalog_services : [];
      if (!services || services.length === 0) {
        healthPackage.services = healthPackage.catalog_services.map((s) => s.name).filter(Boolean);
      }
    }
    if (services !== undefined) healthPackage.services = services;
    if (family_shared !== undefined) {
      healthPackage.family_shared = !!family_shared;
      if (!family_shared) healthPackage.max_members = 1;
    }
    if (max_members !== undefined) {
      healthPackage.max_members = healthPackage.family_shared ? Math.max(2, Number(max_members) || 2) : 1;
    }
    if (is_active !== undefined) healthPackage.is_active = is_active;

    await healthPackage.save();
    res.json({ success: true, message: 'Package template updated successfully', data: healthPackage });
  } catch (error) {
    console.error('Error updating package template:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// ==========================================
// 2. PATIENT PACKAGE SUBSCRIPTIONS
// ==========================================

// @route   POST /api/patients/:id/packages
// @desc    Assign a package to a patient
// @access  Private
router.post('/patients/:id/packages', auth, async (req, res) => {
  try {
    const { id } = req.params; // patient_id
    const { package_id, start_date, amount_paid } = req.body;

    if (!package_id) {
      return res.status(400).json({ success: false, message: 'Package ID is required.' });
    }

    const patient = await Patient.findById(id);
    if (!patient) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }

    const healthPackage = await HealthPackage.findById(package_id);
    if (!healthPackage || !healthPackage.is_active) {
      return res.status(404).json({ success: false, message: 'Active package template not found' });
    }

    const startDate = start_date ? new Date(start_date) : new Date();
    const expiryDate = new Date(startDate);
    expiryDate.setDate(expiryDate.getDate() + healthPackage.validity_days);

    const paid = 0; // Enforced 0 to ensure initial payment is processed through the billing cashier workflow
    const balance = healthPackage.price;
    const paymentStatus = 'pending';

    const patientPackage = new PatientPackage({
      clinicId: req.user?.clinicId || 'default',
      patient_id: id,
      package_id,
      purchased_date: startDate,
      expiry_date: expiryDate,
      total_visits: healthPackage.total_visits,
      visits_used: 0,
      visits_remaining: healthPackage.total_visits,
      status: 'active',
      payment_status: paymentStatus,
      amount_paid: paid,
      balance_due: balance,
      family_shared: !!healthPackage.family_shared,
      members: [
        {
          patientId: patient._id,
          name: `${patient.firstName} ${patient.lastName}`.trim(),
          mrn: patient.patientId,
          relationship: 'Primary Member',
          visits_used: 0
        }
      ]
    });

    await patientPackage.save();

    // Create MedicalInvoice for health package subscription
    try {
      const MedicalInvoice = require('../models/MedicalInvoice');
      const invoiceNumber = await MedicalInvoice.generateInvoiceNumber();
      
      const invoiceData = {
        clinicId: patient.clinicId || req.user?.clinicId || 'default',
        invoiceNumber,
        patient: patient._id,
        patientId: patient.patientId,
        patientName: `${patient.firstName} ${patient.lastName}`.trim(),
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
          lastUpdated: new Date()
        },
        createdBy: req.user._id,
        finalized: true,
        finalizedAt: new Date(),
        finalizedBy: req.user._id
      };



      const medicalInvoice = new MedicalInvoice(invoiceData);
      await medicalInvoice.save();
      console.log(`✅ [BILLING INTEGRATION] Created MedicalInvoice ${invoiceNumber} for health package subscription.`);
    } catch (billingErr) {
      console.error('❌ [BILLING INTEGRATION] Error creating invoice for package subscription:', billingErr);
    }

    res.status(201).json({ success: true, message: 'Package assigned to patient successfully', data: patientPackage });
  } catch (error) {
    console.error('Error assigning package to patient:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   GET /api/patient-packages
// @desc    Get all patient packages across the clinic
// @access  Private
router.get('/patient-packages', auth, async (req, res) => {
  try {
    const patientPackages = await PatientPackage.find()
      .populate('patient_id', 'firstName lastName patientId age gender contactNumber')
      .populate('package_id', 'name description price services')
      .sort({ createdAt: -1 });
    
    res.json({ success: true, data: patientPackages });
  } catch (error) {
    console.error('Error fetching all patient packages:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   GET /api/patients/:id/packages
// @desc    Get all packages assigned to a specific patient
// @access  Private
router.get('/patients/:id/packages', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const patientPackages = await PatientPackage.find({ patient_id: id })
      .populate('package_id', 'name description price services');
    
    res.json({ success: true, data: patientPackages });
  } catch (error) {
    console.error('Error fetching patient packages:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   GET /api/patients/:id/packages/:pkgId
// @desc    Get single patient package + visit details
// @access  Private
router.get('/patients/:id/packages/:pkgId', auth, async (req, res) => {
  try {
    const { id, pkgId } = req.params;
    
    const patientPackage = await PatientPackage.findOne({ _id: pkgId, patient_id: id })
      .populate('package_id', 'name description price services');
    
    if (!patientPackage) {
      return res.status(404).json({ success: false, message: 'Subscribed package not found for this patient' });
    }

    const visits = await PackageVisit.find({ patient_package_id: pkgId })
      .sort({ visit_date: -1 })
      .populate('attended_by', 'firstName lastName');

    res.json({
      success: true,
      data: {
        package: patientPackage,
        visits
      }
    });
  } catch (error) {
    console.error('Error fetching package details:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// ==========================================
// 3. VISIT RECORDING
// ==========================================

// @route   POST /api/patient-packages/:id/visits
// @desc    Record a new visit (consume 1 slot)
// @access  Private
router.post('/patient-packages/:id/visits', auth, async (req, res) => {
  try {
    const { id } = req.params; // patient_package_id
    const {
      visit_date,
      attended_by,
      blood_pressure_systolic,
      blood_pressure_diastolic,
      blood_sugar_fasting,
      blood_sugar_random,
      weight_kg,
      bmi,
      diagnosis_notes,
      medications_given,
      lab_results,
      next_visit_due_date,
      next_visit_notes,
      payment_collected,
      needs_consultation,
      needs_vitals,
      needs_lab,
      lab_services_ordered,
      assignedNurseId,
      assignedDoctorId,
      member_patient_id,
      member_name,
      bypassSameDayWarning
    } = req.body;

    const patientPackage = await PatientPackage.findById(id);
    if (!patientPackage) {
      return res.status(404).json({ success: false, message: 'Patient package not found' });
    }

    // Frozen packages cannot consume visits until unfrozen
    if (patientPackage.frozen || patientPackage.status === 'frozen') {
      return res.status(400).json({
        success: false,
        message: 'This package is currently frozen. Unfreeze it before recording a visit.'
      });
    }

    // Expiry check
    if (patientPackage.status === 'active' && new Date(patientPackage.expiry_date) < new Date()) {
      patientPackage.status = 'expired';
      await patientPackage.save();
    }

    if (patientPackage.status !== 'active') {
      return res.status(400).json({ 
        success: false, 
        message: `Visit cannot be recorded. Package status is ${patientPackage.status.toUpperCase()}.` 
      });
    }

    if (patientPackage.visits_remaining <= 0) {
      return res.status(400).json({ success: false, message: 'Package visits have been fully consumed.' });
    }

    // Check same-day visit rule
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const sameDayVisit = await PackageVisit.findOne({
      patient_package_id: id,
      visit_date: { $gte: todayStart, $lte: todayEnd }
    });

    if (sameDayVisit && !bypassSameDayWarning) {
      return res.status(409).json({
        success: false,
        warning: 'same_day_visit',
        message: 'A visit has already been recorded for this package today.'
      });
    }

    // Vitals skipped soft warning check
    const hasVitals = blood_pressure_systolic || blood_pressure_diastolic || blood_sugar_fasting || blood_sugar_random || weight_kg || bmi;
    const vitalsWarning = !hasVitals ? 'Vitals were skipped for this visit.' : null;

    const visitNumber = patientPackage.visits_used + 1;
    const newVisit = new PackageVisit({
      clinicId: patientPackage.clinicId || 'default',
      patient_package_id: id,
      patient_id: patientPackage.patient_id,
      member_patient_id: member_patient_id || undefined,
      member_name: member_name || undefined,
      visit_date: visit_date || new Date(),
      visit_number: visitNumber,
      attended_by: attended_by || req.user._id,
      blood_pressure_systolic,
      blood_pressure_diastolic,
      blood_sugar_fasting,
      blood_sugar_random,
      weight_kg,
      bmi,
      diagnosis_notes,
      medications_given: medications_given || [],
      lab_results: lab_results || [],
      next_visit_due_date,
      next_visit_notes,
      payment_collected: payment_collected || 0,
      needs_consultation: !!needs_consultation,
      needs_vitals: !!needs_vitals,
      needs_lab: !!needs_lab,
      lab_services_ordered: lab_services_ordered || []
    });

    await newVisit.save();

    // Increment used visits, decrement remaining
    patientPackage.visits_used += 1;
    patientPackage.visits_remaining -= 1;

    // Family packages: track per-member consumption
    if (member_patient_id && Array.isArray(patientPackage.members) && patientPackage.members.length > 0) {
      const member = patientPackage.members.find(
        (m) => m.patientId && m.patientId.toString() === member_patient_id.toString()
      );
      if (member) {
        member.visits_used = (member.visits_used || 0) + 1;
      }
    }

    // Completed check
    if (patientPackage.visits_remaining === 0) {
      patientPackage.status = 'completed';
    }

    // Apply installment payments
    if (payment_collected && payment_collected > 0) {
      patientPackage.amount_paid += parseFloat(payment_collected);
      patientPackage.balance_due = Math.max(0, patientPackage.balance_due - parseFloat(payment_collected));
      if (patientPackage.balance_due === 0) {
        patientPackage.payment_status = 'paid';
      } else {
        patientPackage.payment_status = 'partial';
      }

      // Update MedicalInvoice for the health package subscription
      try {
        const MedicalInvoice = require('../models/MedicalInvoice');
        const healthPackage = await HealthPackage.findById(patientPackage.package_id);
        if (healthPackage) {
          const descriptionStr = `Health Package Subscription: ${healthPackage.name}`;
          const invoice = await MedicalInvoice.findOne({
            patient: patientPackage.patient_id,
            'items.description': descriptionStr,
            clinicId: patientPackage.clinicId || 'default'
          });

          if (invoice) {
            if (invoice.balance > 0) {
              await invoice.addPaymentWithTracking({
                amount: parseFloat(payment_collected),
                method: 'cash',
                reference: `PKG-VISIT-${newVisit._id}-${Date.now()}`,
                notes: `Installment payment collected during package visit #${visitNumber}`,
                processedBy: req.user._id
              });
              console.log(`✅ [BILLING INTEGRATION] Updated MedicalInvoice ${invoice.invoiceNumber} with payment ${payment_collected} ETB.`);
            } else {
              console.log(`ℹ️ [BILLING INTEGRATION] MedicalInvoice ${invoice.invoiceNumber} is already fully paid.`);
            }
          } else {
            console.warn(`⚠️ [BILLING INTEGRATION] Invoice with description "${descriptionStr}" not found for patient.`);
          }
        }
      } catch (billingErr) {
        console.error('❌ [BILLING INTEGRATION] Error updating invoice for package visit payment:', billingErr);
      }
    }

    await patientPackage.save();

    // Route dynamically to Doctor / Nurse / Lab Dashboard Queues
    const patient = await Patient.findById(patientPackage.patient_id);
    if (patient) {
      if (assignedNurseId) patient.assignedNurseId = assignedNurseId;
      if (assignedDoctorId) patient.assignedDoctorId = assignedDoctorId;
      
      // Update patient status to waiting if vitals are needed, or scheduled if consultation is needed
      if (needs_vitals) {
        patient.status = 'waiting';
      } else if (needs_consultation) {
        patient.status = 'scheduled';
      }
      
      await patient.save();

      // Create NurseTask for Vitals Sign
      if (needs_vitals) {
        const nurseTask = new NurseTask({
          patientId: patient._id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          taskType: 'VITAL_SIGNS',
          description: `Vital signs check for ${patient.firstName} ${patient.lastName} (Package: Visit ${visitNumber})`,
          status: 'PENDING',
          priority: 'MEDIUM',
          assignedBy: req.user._id,
          assignedByName: `${req.user.firstName || 'Staff'} ${req.user.lastName || ''}`.trim(),
          assignedTo: assignedNurseId,
          dueDate: new Date(),
          notes: `Vitals check needed for health package visit. Please record temperature, BP, blood sugar, weight and BMI.`,
          metadata: { packageVisitId: newVisit._id }
        });
        await nurseTask.save();
      }

      // Create LabOrders
      if (needs_lab && lab_services_ordered && lab_services_ordered.length > 0) {
        for (const testName of lab_services_ordered) {
          const labOrder = new LabOrder({
            patientId: patient._id,
            orderingDoctorId: assignedDoctorId || req.user._id,
            createdBy: req.user._id,
            source: 'reception',
            testName,
            status: 'Ordered',
            paymentStatus: 'paid',
            orderDateTime: new Date(),
            notes: `Ordered under package visit #${visitNumber}`
          });
          await labOrder.save();
        }
      }
    }

    res.json({
      success: true,
      message: 'Visit consumed and recorded successfully.',
      vitalsWarning,
      data: newVisit
    });

  } catch (error) {
    console.error('Error recording package visit:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   GET /api/patient-packages/:id/visits
// @desc    List all visits for a patient package
// @access  Private
router.get('/patient-packages/:id/visits', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const visits = await PackageVisit.find({ patient_package_id: id })
      .sort({ visit_date: -1 })
      .populate('attended_by', 'firstName lastName');
    res.json({ success: true, data: visits });
  } catch (error) {
    console.error('Error fetching visits list:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/patient-packages/:id/visits/:vid
// @desc    Edit a visit record (e.g. from nurse/doctor updating vitals/notes later)
// @access  Private
router.put('/patient-packages/:id/visits/:vid', auth, async (req, res) => {
  try {
    const { id, vid } = req.params;
    const updateData = req.body;

    // Filter out fields that shouldn't be edited directly
    delete updateData.patient_package_id;
    delete updateData.patient_id;
    delete updateData.visit_number;
    delete updateData.clinicId;

    const updatedVisit = await PackageVisit.findOneAndUpdate(
      { _id: vid, patient_package_id: id },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedVisit) {
      return res.status(404).json({ success: false, message: 'Visit record not found' });
    }

    res.json({ success: true, message: 'Visit record updated successfully', data: updatedVisit });
  } catch (error) {
    console.error('Error updating visit record:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// ==========================================
// 4. REPORTS & UTILIZATION ANALYTICS
// ==========================================

// @route   GET /api/reports/packages/utilization
// @desc    Admin report: visits used vs total across packages
// @access  Private (Admin)
router.get('/reports/packages/utilization', auth, async (req, res) => {
  try {
    const clinicId = req.user?.clinicId || 'default';
    
    // Aggregate patient package data
    const utilization = await PatientPackage.aggregate([
      { $match: { clinicId } },
      {
        $group: {
          _id: '$package_id',
          totalAssigned: { $sum: 1 },
          totalVisitsAllocated: { $sum: '$total_visits' },
          totalVisitsConsumed: { $sum: '$visits_used' },
          activeCount: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
          completedCount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          expiredCount: { $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] } }
        }
      },
      {
        $lookup: {
          from: 'healthpackages',
          localField: '_id',
          foreignField: '_id',
          as: 'details'
        }
      },
      { $unwind: '$details' },
      {
        $project: {
          _id: 1,
          name: '$details.name',
          totalAssigned: 1,
          totalVisitsAllocated: 1,
          totalVisitsConsumed: 1,
          activeCount: 1,
          completedCount: 1,
          expiredCount: 1,
          utilizationRate: {
            $cond: [
              { $gt: ['$totalVisitsAllocated', 0] },
              { $multiply: [{ $divide: ['$totalVisitsConsumed', '$totalVisitsAllocated'] }, 100] },
              0
            ]
          }
        }
      }
    ]);

    res.json({ success: true, data: utilization });
  } catch (error) {
    console.error('Error generating utilization report:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   GET /api/reports/patients/:id/vitals
// @desc    Vitals trend per patient per package
// @access  Private
router.get('/reports/patients/:id/vitals', auth, async (req, res) => {
  try {
    const { id } = req.params; // patient_id
    const { patient_package_id } = req.query;

    const query = { patient_id: id };
    if (patient_package_id) {
      query.patient_package_id = patient_package_id;
    }

    const visits = await PackageVisit.find(query)
      .sort({ visit_date: 1 })
      .select('visit_date visit_number blood_pressure_systolic blood_pressure_diastolic blood_sugar_fasting blood_sugar_random weight_kg bmi');

    // Format vitals trend for line charting
    const trendData = visits.map(v => ({
      visit_number: `Visit ${v.visit_number}`,
      date: v.visit_date.toLocaleDateString(),
      systolic: v.blood_pressure_systolic || null,
      diastolic: v.blood_pressure_diastolic || null,
      sugar_fasting: v.blood_sugar_fasting || null,
      sugar_random: v.blood_sugar_random || null,
      weight: v.weight_kg || null,
      bmi: v.bmi || null
    }));

    res.json({ success: true, data: trendData });
  } catch (error) {
    console.error('Error generating vitals trend report:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// ==========================================
// 5. SUBSCRIPTION LIFECYCLE: RENEW / FREEZE / CANCEL / TRANSFER
// ==========================================

// @route   POST /api/patient-packages/:id/renew
// @desc    Renew / extend a subscription: add visits, extend validity, reactivate
// @access  Private
router.post('/patient-packages/:id/renew', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { extra_visits, extra_validity_days, renewal_fee, amount_paid, note } = req.body;

    const patientPackage = await PatientPackage.findById(id);
    if (!patientPackage) {
      return res.status(404).json({ success: false, message: 'Patient package not found' });
    }
    if (patientPackage.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Cancelled packages cannot be renewed. Please subscribe again.' });
    }

    const healthPackage = await HealthPackage.findById(patientPackage.package_id);
    const addedVisits = Math.max(0, parseInt(extra_visits) || 0);
    const addedDays = Math.max(0, parseInt(extra_validity_days) || 0);

    if (addedVisits === 0 && addedDays === 0) {
      return res.status(400).json({ success: false, message: 'Provide at least extra visits or extra validity days to renew.' });
    }

    // Extend visits
    if (addedVisits > 0) {
      patientPackage.total_visits += addedVisits;
      patientPackage.visits_remaining += addedVisits;
    }

    // Extend expiry (from latest of today or current expiry)
    if (addedDays > 0) {
      const base = new Date(patientPackage.expiry_date) > new Date() ? new Date(patientPackage.expiry_date) : new Date();
      base.setDate(base.getDate() + addedDays);
      patientPackage.expiry_date = base;
    }

    // Reactivate if it had lapsed
    if (patientPackage.status === 'expired' || patientPackage.status === 'completed') {
      patientPackage.status = 'active';
    }
    patientPackage.frozen = false;
    patientPackage.frozen_at = undefined;

    // Renewal fee adds to balance
    const fee = Math.max(0, parseFloat(renewal_fee) || 0);
    if (fee > 0) {
      patientPackage.balance_due += fee;
      if (patientPackage.payment_status === 'paid') patientPackage.payment_status = 'partial';
    }

    // Apply any payment collected toward the balance
    const paidNow = Math.max(0, parseFloat(amount_paid) || 0);
    if (paidNow > 0) {
      patientPackage.amount_paid += paidNow;
      patientPackage.balance_due = Math.max(0, patientPackage.balance_due - paidNow);
      patientPackage.payment_status = patientPackage.balance_due === 0 ? 'paid' : 'partial';
    }

    patientPackage.renewal_count = (patientPackage.renewal_count || 0) + 1;
    patientPackage.last_renewed_at = new Date();
    await patientPackage.save();

    // Create an invoice for the renewal fee, if any
    if (fee > 0) {
      try {
        const MedicalInvoice = require('../models/MedicalInvoice');
        const patient = await Patient.findById(patientPackage.patient_id);
        const invoiceNumber = await MedicalInvoice.generateInvoiceNumber();
        const renewalInvoice = new MedicalInvoice({
          clinicId: patientPackage.clinicId || 'default',
          invoiceNumber,
          patient: patientPackage.patient_id,
          patientId: patient?.patientId,
          patientName: patient ? `${patient.firstName} ${patient.lastName}`.trim() : 'Patient',
          issueDate: new Date(),
          dueDate: patientPackage.expiry_date,
          items: [{
            itemType: 'service',
            category: 'service',
            description: `Health Package Renewal: ${healthPackage?.name || 'Package'}`,
            quantity: 1,
            unitPrice: fee,
            total: fee,
            notes: `${addedVisits ? `+${addedVisits} visits ` : ''}${addedDays ? `+${addedDays} days` : ''}`.trim() || (note || 'Package renewal')
          }],
          subtotal: fee,
          total: fee,
          amountPaid: paidNow,
          balance: Math.max(0, fee - paidNow),
          status: fee - paidNow <= 0 ? 'paid' : 'pending',
          paymentStatus: { current: fee - paidNow <= 0 ? 'paid' : 'unpaid', percentage: fee > 0 ? Math.min(100, (paidNow / fee) * 100) : 0, lastUpdated: new Date() },
          createdBy: req.user._id,
          finalized: true,
          finalizedAt: new Date(),
          finalizedBy: req.user._id
        });
        await renewalInvoice.save();
        console.log(`✅ [BILLING INTEGRATION] Created renewal invoice ${invoiceNumber} for ${fee} ETB.`);
      } catch (billingErr) {
        console.error('❌ [BILLING INTEGRATION] Error creating renewal invoice:', billingErr);
      }
    }

    res.json({ success: true, message: 'Package renewed successfully.', data: patientPackage });
  } catch (error) {
    console.error('Error renewing package:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   POST /api/patient-packages/:id/freeze
// @desc    Freeze (pause) a subscription so validity does not lapse
// @access  Private
router.post('/patient-packages/:id/freeze', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const patientPackage = await PatientPackage.findById(id);
    if (!patientPackage) {
      return res.status(404).json({ success: false, message: 'Patient package not found' });
    }
    if (patientPackage.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Cancelled packages cannot be frozen.' });
    }
    if (patientPackage.frozen) {
      return res.status(400).json({ success: false, message: 'Package is already frozen.' });
    }

    patientPackage.frozen = true;
    patientPackage.frozen_at = new Date();
    // Preserve prior status so it can be restored on unfreeze
    if (patientPackage.status === 'active') patientPackage.status = 'frozen';
    await patientPackage.save();

    res.json({ success: true, message: 'Package frozen successfully.', data: patientPackage });
  } catch (error) {
    console.error('Error freezing package:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   POST /api/patient-packages/:id/unfreeze
// @desc    Unfreeze a subscription and push expiry forward by the frozen duration
// @access  Private
router.post('/patient-packages/:id/unfreeze', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const patientPackage = await PatientPackage.findById(id);
    if (!patientPackage) {
      return res.status(404).json({ success: false, message: 'Patient package not found' });
    }
    if (!patientPackage.frozen) {
      return res.status(400).json({ success: false, message: 'Package is not frozen.' });
    }

    // Compensate the frozen duration by extending expiry
    if (patientPackage.frozen_at) {
      const frozenMs = Date.now() - new Date(patientPackage.frozen_at).getTime();
      const frozenDays = Math.max(0, Math.floor(frozenMs / (1000 * 60 * 60 * 24)));
      if (frozenDays > 0) {
        const base = new Date(patientPackage.expiry_date);
        base.setDate(base.getDate() + frozenDays);
        patientPackage.expiry_date = base;
        patientPackage.frozen_days = (patientPackage.frozen_days || 0) + frozenDays;
      }
    }

    patientPackage.frozen = false;
    patientPackage.frozen_at = undefined;

    // Restore to active if unexpired and visits remain
    if (patientPackage.status === 'frozen') {
      if (new Date(patientPackage.expiry_date) < new Date()) {
        patientPackage.status = 'expired';
      } else if (patientPackage.visits_remaining <= 0) {
        patientPackage.status = 'completed';
      } else {
        patientPackage.status = 'active';
      }
    }
    await patientPackage.save();

    res.json({ success: true, message: 'Package unfrozen successfully.', data: patientPackage });
  } catch (error) {
    console.error('Error unfreezing package:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   POST /api/patient-packages/:id/cancel
// @desc    Cancel a subscription (optionally recording a refund amount)
// @access  Private
router.post('/patient-packages/:id/cancel', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, refund_amount } = req.body;

    const patientPackage = await PatientPackage.findById(id);
    if (!patientPackage) {
      return res.status(404).json({ success: false, message: 'Patient package not found' });
    }
    if (patientPackage.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Package is already cancelled.' });
    }

    patientPackage.status = 'cancelled';
    patientPackage.frozen = false;
    patientPackage.frozen_at = undefined;
    patientPackage.cancelled_at = new Date();
    patientPackage.cancellation_reason = reason || 'Not specified';
    patientPackage.refund_amount = Math.max(0, parseFloat(refund_amount) || 0);
    await patientPackage.save();

    res.json({ success: true, message: 'Package cancelled successfully.', data: patientPackage });
  } catch (error) {
    console.error('Error cancelling package:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   POST /api/patient-packages/:id/transfer
// @desc    Transfer remaining visits to another patient (original is cancelled)
// @access  Private
router.post('/patient-packages/:id/transfer', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { new_patient_id, note } = req.body;

    if (!new_patient_id) {
      return res.status(400).json({ success: false, message: 'Target patient is required.' });
    }

    const patientPackage = await PatientPackage.findById(id);
    if (!patientPackage) {
      return res.status(404).json({ success: false, message: 'Patient package not found' });
    }
    if (patientPackage.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Only active packages can be transferred.' });
    }
    if (patientPackage.visits_remaining <= 0) {
      return res.status(400).json({ success: false, message: 'No remaining visits to transfer.' });
    }
    if (patientPackage.patient_id.toString() === new_patient_id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot transfer a package to the same patient.' });
    }

    const newPatient = await Patient.findById(new_patient_id);
    if (!newPatient) {
      return res.status(404).json({ success: false, message: 'Target patient not found.' });
    }

    const transferred = new PatientPackage({
      clinicId: patientPackage.clinicId || 'default',
      patient_id: newPatient._id,
      package_id: patientPackage.package_id,
      purchased_date: new Date(),
      expiry_date: patientPackage.expiry_date,
      total_visits: patientPackage.visits_remaining,
      visits_used: 0,
      visits_remaining: patientPackage.visits_remaining,
      status: 'active',
      payment_status: 'paid',
      amount_paid: 0,
      balance_due: 0,
      family_shared: patientPackage.family_shared,
      members: [{
        patientId: newPatient._id,
        name: `${newPatient.firstName} ${newPatient.lastName}`.trim(),
        mrn: newPatient.patientId,
        relationship: 'Primary Member',
        visits_used: 0
      }]
    });
    await transferred.save();

    // Close out the original subscription
    patientPackage.status = 'cancelled';
    patientPackage.cancelled_at = new Date();
    patientPackage.cancellation_reason = note ? `Transferred: ${note}` : `Transferred to ${newPatient.firstName} ${newPatient.lastName}`;
    await patientPackage.save();

    res.json({
      success: true,
      message: `Transferred ${transferred.total_visits} remaining visit(s) to ${newPatient.firstName} ${newPatient.lastName}.`,
      data: { transferredTo: transferred, original: patientPackage }
    });
  } catch (error) {
    console.error('Error transferring package:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// ==========================================
// 6. FAMILY / SHARED PACKAGE MEMBERS
// ==========================================

// @route   POST /api/patient-packages/:id/members
// @desc    Add a covered member to a family/shared package
// @access  Private
router.post('/patient-packages/:id/members', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { patient_id, relationship } = req.body;

    if (!patient_id) {
      return res.status(400).json({ success: false, message: 'Patient is required.' });
    }

    const patientPackage = await PatientPackage.findById(id);
    if (!patientPackage) {
      return res.status(404).json({ success: false, message: 'Patient package not found' });
    }
    if (!patientPackage.family_shared) {
      return res.status(400).json({ success: false, message: 'This package is not configured as a family/shared package.' });
    }

    const healthPackage = await HealthPackage.findById(patientPackage.package_id);
    const maxMembers = healthPackage?.max_members || 1;

    const alreadyMember = patientPackage.members.some(
      (m) => m.patientId && m.patientId.toString() === patient_id.toString()
    );
    if (alreadyMember) {
      return res.status(400).json({ success: false, message: 'Patient is already a member of this package.' });
    }
    if (patientPackage.members.length >= maxMembers) {
      return res.status(400).json({ success: false, message: `This package allows a maximum of ${maxMembers} members.` });
    }

    const member = await Patient.findById(patient_id);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Patient not found.' });
    }

    patientPackage.members.push({
      patientId: member._id,
      name: `${member.firstName} ${member.lastName}`.trim(),
      mrn: member.patientId,
      relationship: relationship || 'Family Member',
      visits_used: 0
    });
    await patientPackage.save();

    res.json({ success: true, message: 'Member added to package.', data: patientPackage });
  } catch (error) {
    console.error('Error adding package member:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/patient-packages/:id/members/:memberId
// @desc    Remove a covered member from a family/shared package
// @access  Private
router.delete('/patient-packages/:id/members/:memberId', auth, async (req, res) => {
  try {
    const { id, memberId } = req.params;

    const patientPackage = await PatientPackage.findById(id);
    if (!patientPackage) {
      return res.status(404).json({ success: false, message: 'Patient package not found' });
    }

    const before = patientPackage.members.length;
    patientPackage.members = patientPackage.members.filter(
      (m) => !(m._id && m._id.toString() === memberId)
    );
    if (patientPackage.members.length === before) {
      return res.status(404).json({ success: false, message: 'Member not found on this package.' });
    }

    await patientPackage.save();
    res.json({ success: true, message: 'Member removed from package.', data: patientPackage });
  } catch (error) {
    console.error('Error removing package member:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// ==========================================
// 7. FOLLOW-UP REMINDERS & ANALYTICS
// ==========================================

// @route   GET /api/reports/packages/follow-ups
// @desc    Subscribers with an upcoming or overdue next-visit date
// @access  Private
router.get('/reports/packages/follow-ups', auth, async (req, res) => {
  try {
    const clinicId = req.user?.clinicId || 'default';

    const rows = await PackageVisit.aggregate([
      { $match: { clinicId, next_visit_due_date: { $ne: null } } },
      { $sort: { visit_date: -1 } },
      { $group: { _id: '$patient_package_id', doc: { $first: '$$ROOT' } } },
      { $replaceRoot: { newRoot: '$doc' } },
      {
        $lookup: {
          from: 'patientpackages',
          localField: 'patient_package_id',
          foreignField: '_id',
          as: 'pp'
        }
      },
      { $unwind: '$pp' },
      { $match: { 'pp.status': { $in: ['active', 'frozen'] } } },
      {
        $lookup: {
          from: 'patients',
          localField: 'patient_id',
          foreignField: '_id',
          as: 'patient'
        }
      },
      { $unwind: '$patient' },
      {
        $lookup: {
          from: 'healthpackages',
          localField: 'pp.package_id',
          foreignField: '_id',
          as: 'pkg'
        }
      },
      { $unwind: '$pkg' },
      {
        $project: {
          patient_package_id: '$pp._id',
          patient_id: '$patient._id',
          patientName: { $concat: ['$patient.firstName', ' ', '$patient.lastName'] },
          mrn: '$patient.patientId',
          contactNumber: '$patient.contactNumber',
          packageName: '$pkg.name',
          next_visit_due_date: 1,
          next_visit_notes: 1,
          visit_number: 1,
          visits_remaining: '$pp.visits_remaining',
          frozen: '$pp.frozen'
        }
      }
    ]);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const enriched = rows
      .map((r) => {
        const due = new Date(r.next_visit_due_date);
        const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
        const daysUntil = Math.round((dueDay - startOfToday) / (1000 * 60 * 60 * 24));
        return {
          ...r,
          daysUntil,
          isOverdue: daysUntil < 0,
          isDueToday: daysUntil === 0
        };
      })
      .filter((r) => r.daysUntil <= 30) // upcoming within 30 days or overdue
      .sort((a, b) => a.daysUntil - b.daysUntil);

    res.json({ success: true, data: enriched });
  } catch (error) {
    console.error('Error generating follow-up report:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

// @route   GET /api/reports/packages/analytics
// @desc    Dashboard analytics: revenue, status mix, monthly visits, expiring soon, top packages
// @access  Private
router.get('/reports/packages/analytics', auth, async (req, res) => {
  try {
    const clinicId = req.user?.clinicId || 'default';
    const now = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    const [statusMix, revenueAgg, expiringSoon, topPackages, monthlyVisits, revenueByMonth] = await Promise.all([
      PatientPackage.aggregate([
        { $match: { clinicId } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      PatientPackage.aggregate([
        { $match: { clinicId } },
        {
          $group: {
            _id: null,
            totalCollected: { $sum: '$amount_paid' },
            totalOutstanding: { $sum: '$balance_due' },
            totalSubscriptions: { $sum: 1 },
            totalVisitsAllocated: { $sum: '$total_visits' },
            totalVisitsConsumed: { $sum: '$visits_used' }
          }
        }
      ]),
      PatientPackage.countDocuments({
        clinicId,
        status: 'active',
        expiry_date: { $gte: now, $lte: thirtyDaysFromNow }
      }),
      PatientPackage.aggregate([
        { $match: { clinicId } },
        {
          $group: {
            _id: '$package_id',
            subscribers: { $sum: 1 },
            visitsConsumed: { $sum: '$visits_used' },
            collected: { $sum: '$amount_paid' }
          }
        },
        { $sort: { subscribers: -1 } },
        { $limit: 5 },
        {
          $lookup: { from: 'healthpackages', localField: '_id', foreignField: '_id', as: 'pkg' }
        },
        { $unwind: '$pkg' },
        { $project: { _id: 1, name: '$pkg.name', subscribers: 1, visitsConsumed: 1, collected: 1 } }
      ]),
      PackageVisit.aggregate([
        {
          $match: {
            clinicId,
            visit_date: { $gte: new Date(now.getFullYear(), now.getMonth() - 5, 1) }
          }
        },
        {
          $group: {
            _id: { year: { $year: '$visit_date' }, month: { $month: '$visit_date' } },
            visits: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),
      MedicalInvoice.aggregate([
        {
          $match: {
            clinicId,
            'items.description': { $regex: '^Health Package', $options: 'i' }
          }
        },
        {
          $group: {
            _id: { year: { $year: '$issueDate' }, month: { $month: '$issueDate' } },
            invoiced: { $sum: '$total' },
            collected: { $sum: '$amountPaid' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ])
    ]);

    const statusCounts = { active: 0, completed: 0, expired: 0, cancelled: 0, frozen: 0 };
    statusMix.forEach((s) => { statusCounts[s._id] = s.count; });

    const rev = revenueAgg[0] || {
      totalCollected: 0, totalOutstanding: 0, totalSubscriptions: 0,
      totalVisitsAllocated: 0, totalVisitsConsumed: 0
    };

    const monthLabel = (m) => new Date(2000, m - 1, 1).toLocaleString('en', { month: 'short' });

    res.json({
      success: true,
      data: {
        revenue: {
          totalCollected: rev.totalCollected,
          totalOutstanding: rev.totalOutstanding,
          totalSubscriptions: rev.totalSubscriptions
        },
        visits: {
          allocated: rev.totalVisitsAllocated,
          consumed: rev.totalVisitsConsumed,
          utilizationRate: rev.totalVisitsAllocated > 0
            ? Math.round((rev.totalVisitsConsumed / rev.totalVisitsAllocated) * 100)
            : 0
        },
        statusCounts,
        expiringSoon,
        topPackages,
        monthlyVisits: monthlyVisits.map((m) => ({
          label: `${monthLabel(m._id.month)} ${String(m._id.year).slice(2)}`,
          visits: m.visits
        })),
        monthlyRevenue: revenueByMonth.map((m) => ({
          label: `${monthLabel(m._id.month)} ${String(m._id.year).slice(2)}`,
          invoiced: m.invoiced,
          collected: m.collected
        }))
      }
    });
  } catch (error) {
    console.error('Error generating package analytics:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
});

module.exports = router;
