const mongoose = require('mongoose');

const patientPackageSchema = new mongoose.Schema({
  clinicId: {
    type: String,
    required: true,
    default: 'default',
    index: true
  },
  patient_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true,
    index: true
  },
  package_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'HealthPackage',
    required: true,
    index: true
  },
  purchased_date: {
    type: Date,
    default: Date.now,
    required: true
  },
  expiry_date: {
    type: Date,
    required: true,
    index: true
  },
  total_visits: {
    type: Number,
    required: true
  },
  visits_used: {
    type: Number,
    default: 0,
    required: true
  },
  visits_remaining: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'expired', 'cancelled', 'frozen'],
    default: 'active',
    index: true,
    required: true
  },
  payment_status: {
    type: String,
    enum: ['paid', 'partial', 'pending'],
    default: 'pending',
    required: true
  },
  amount_paid: {
    type: Number,
    default: 0,
    required: true
  },
  balance_due: {
    type: Number,
    required: true
  },
  // Family / shared package: additional covered members
  family_shared: {
    type: Boolean,
    default: false
  },
  members: [{
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient'
    },
    name: { type: String, trim: true },
    mrn: { type: String, trim: true },
    relationship: { type: String, trim: true },
    visits_used: { type: Number, default: 0 }
  }],
  // Freeze / hold
  frozen: {
    type: Boolean,
    default: false
  },
  frozen_at: Date,
  frozen_days: {
    type: Number,
    default: 0
  },
  // Renewal / extension history
  renewal_count: {
    type: Number,
    default: 0
  },
  last_renewed_at: Date,
  // Cancellation / refund
  cancelled_at: Date,
  cancellation_reason: String,
  refund_amount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('PatientPackage', patientPackageSchema);
