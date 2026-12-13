const mongoose = require('mongoose');

/**
 * IPD (In Patient Department) Admission
 * Tracks when a patient is admitted to the ward (bed/room), who admitted them,
 * and supports billing for bed, medications, and procedures during the stay.
 */
const ipdAdmissionSchema = new mongoose.Schema({
  clinicId: {
    type: String,
    required: true,
    default: 'default',
    index: true,
    trim: true
  },
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true
  },
  patientName: {
    type: String,
    required: true,
    trim: true
  },
  wardName: {
    type: String,
    trim: true,
    default: 'General Ward'
  },
  wardType: {
    type: String,
    trim: true,
    default: 'General'
  },
  roomNumber: {
    type: String,
    trim: true,
    required: true
  },
  bedNumber: {
    type: String,
    trim: true,
    required: true
  },
  bedType: {
    type: String,
    enum: ['general', 'semi_private', 'private', 'icu', 'isolation', 'pediatric', 'maternity'],
    default: 'general'
  },
  dailyBedRate: {
    type: Number,
    default: 0,
    min: 0
  },
  admitDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  dischargeDate: {
    type: Date
  },
  admittingDoctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  admittingDoctorName: {
    type: String,
    trim: true
  },
  attendingNurseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  attendingNurseName: {
    type: String,
    trim: true
  },
  provisionalDiagnosis: {
    type: String,
    trim: true
  },
  finalDiagnosis: {
    type: String,
    trim: true
  },
  // Acuity reflects the latest NEWS2-based early-warning assessment.
  acuity: {
    type: String,
    enum: ['stable', 'watch', 'critical'],
    default: 'stable',
    index: true
  },
  status: {
    type: String,
    enum: ['active', 'discharged'],
    default: 'active',
    index: true
  },
  admissionNotes: {
    type: String,
    trim: true
  },
  dischargeNotes: {
    type: String,
    trim: true
  },
  dischargeType: {
    type: String,
    enum: ['routine', 'transfer', 'referral', 'ama', 'expired'],
    default: 'routine'
  },
  // Structured nursing notes (DAR: Data - Action - Response) per shift.
  nursingNotes: [{
    shift: { type: String, enum: ['morning', 'evening', 'night'], default: 'morning' },
    data: { type: String, trim: true },
    action: { type: String, trim: true },
    response: { type: String, trim: true },
    recordedById: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    recordedByName: { type: String, trim: true },
    recordedAt: { type: Date, default: Date.now }
  }],
  // Doctor daily progress notes (SOAP).
  doctorNotes: [{
    subjective: { type: String, trim: true },
    objective: { type: String, trim: true },
    assessment: { type: String, trim: true },
    plan: { type: String, trim: true },
    recordedById: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    recordedByName: { type: String, trim: true },
    recordedAt: { type: Date, default: Date.now }
  }],
  // Ward / bed transfers during the stay (ADT).
  transferHistory: [{
    fromWard: { type: String, trim: true },
    fromRoom: { type: String, trim: true },
    fromBed: { type: String, trim: true },
    toWard: { type: String, trim: true },
    toRoom: { type: String, trim: true },
    toBed: { type: String, trim: true },
    reason: { type: String, trim: true },
    transferredById: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    transferredByName: { type: String, trim: true },
    transferredAt: { type: Date, default: Date.now }
  }],
  // Digital discharge summary.
  dischargeSummary: {
    diagnosis: { type: String, trim: true },
    hospitalCourse: { type: String, trim: true },
    conditionOnDischarge: { type: String, trim: true },
    medications: { type: String, trim: true },
    followUp: { type: String, trim: true },
    diet: { type: String, trim: true },
    activity: { type: String, trim: true },
    generatedById: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    generatedByName: { type: String, trim: true },
    generatedAt: { type: Date }
  },
  // Link to invoice for this admission (bed charges, IPD meds can be added here)
  invoiceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MedicalInvoice'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

ipdAdmissionSchema.index({ patientId: 1, status: 1 });
ipdAdmissionSchema.index({ status: 1, admitDate: -1 });
ipdAdmissionSchema.index({ status: 1, wardName: 1, roomNumber: 1, bedNumber: 1 });

const IPDAdmission = mongoose.model('IPDAdmission', ipdAdmissionSchema);
module.exports = IPDAdmission;
