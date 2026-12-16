const mongoose = require('mongoose');

const healthPackageSchema = new mongoose.Schema({
  clinicId: {
    type: String,
    required: true,
    default: 'default',
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    enum: ['General', 'Chronic Care', 'Maternity', 'Wellness', 'Executive', 'Pediatric', 'Surgical', 'Other'],
    default: 'General',
    index: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  total_visits: {
    type: Number,
    required: true,
    min: 1
  },
  validity_days: {
    type: Number,
    required: true,
    min: 1
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  // Display list of included services/items (kept for quick rendering and visit routing)
  services: [{
    type: String,
    trim: true
  }],
  // Structured, catalog-backed references to real Services
  catalog_services: [{
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service'
    },
    name: { type: String, trim: true },
    category: { type: String, trim: true },
    type: { type: String, trim: true },
    price: { type: Number, default: 0 }
  }],
  // Family / shared package support
  family_shared: {
    type: Boolean,
    default: false
  },
  max_members: {
    type: Number,
    default: 1,
    min: 1
  },
  is_active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('HealthPackage', healthPackageSchema);
