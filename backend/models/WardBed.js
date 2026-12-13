const mongoose = require('mongoose');

/**
 * Ward Bed configuration.
 * Defines the physical beds available in a ward so the IPD bed board can show
 * occupancy, bed type/class and the daily tariff used for automated billing.
 * Occupancy itself is derived from active IPDAdmission records, not stored here.
 */
const wardBedSchema = new mongoose.Schema({
  clinicId: {
    type: String,
    required: true,
    default: 'default',
    index: true,
    trim: true
  },
  wardName: {
    type: String,
    required: true,
    trim: true,
    default: 'General Ward'
  },
  roomNumber: {
    type: String,
    required: true,
    trim: true
  },
  bedNumber: {
    type: String,
    required: true,
    trim: true
  },
  bedType: {
    type: String,
    enum: ['general', 'semi_private', 'private', 'icu', 'isolation', 'pediatric', 'maternity'],
    default: 'general'
  },
  dailyRate: {
    type: Number,
    default: 0,
    min: 0
  },
  // Availability of a physical bed. Occupancy is driven by active admissions;
  // this field only captures non-occupancy states (cleaning, maintenance).
  status: {
    type: String,
    enum: ['available', 'cleaning', 'maintenance'],
    default: 'available'
  },
  notes: {
    type: String,
    trim: true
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

// A physical bed is unique per clinic + ward + room + bed.
wardBedSchema.index(
  { clinicId: 1, wardName: 1, roomNumber: 1, bedNumber: 1 },
  { unique: true }
);
wardBedSchema.index({ clinicId: 1, wardName: 1 });

const WardBed = mongoose.model('WardBed', wardBedSchema);
module.exports = WardBed;
