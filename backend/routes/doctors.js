const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const doctorController = require('../controllers/doctorController');
const User = require('../models/User');
const asyncHandler = require('../middleware/async');
const { getDoctorDayAvailability } = require('../utils/appointmentValidation');

// Get all doctors (public endpoint for frontend compatibility)
router.get('/all', asyncHandler(async (req, res) => {
  try {
    const doctors = await User.find({ 
      role: 'doctor', 
      isActive: true 
    }).select('firstName lastName email username role specialization');
    
    const formattedDoctors = doctors.map(doctor => ({
      id: doctor._id,
      firstName: doctor.firstName || '',
      lastName: doctor.lastName || '',
      role: doctor.role,
      specialization: doctor.specialization || '',
      email: doctor.email,
      username: doctor.username,
      name: `${doctor.firstName || ''} ${doctor.lastName || ''}`.trim()
    }));
    
    console.log(`[/api/doctor/all] Found ${formattedDoctors.length} doctors`);
    
    res.json(formattedDoctors);
  } catch (error) {
    console.error('[/api/doctor/all] Error fetching doctors:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch doctors', 
      error: error.message 
    });
  }
}));

// Get day availability for all active staff (public — used by patient booking & reception)
// Must be declared before '/:id' so it is not captured as an id param.
router.get('/availability', asyncHandler(async (req, res) => {
  try {
    const date = String(req.query.date || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ success: false, message: 'A valid ?date=YYYY-MM-DD query parameter is required.' });
    }

    const staff = await User.find({
      role: { $in: ['doctor', 'nurse', 'lab', 'imaging'] },
      isActive: true
    })
      .select('firstName lastName role specialization workingHours')
      .sort({ firstName: 1 })
      .lean();

    const doctors = staff.map((member) => ({
      id: String(member._id),
      firstName: member.firstName || '',
      lastName: member.lastName || '',
      role: member.role || 'doctor',
      specialization: member.specialization || '',
      name: `${member.firstName || ''} ${member.lastName || ''}`.trim(),
      ...getDoctorDayAvailability(member, date)
    }));

    res.json({ success: true, date, count: doctors.length, doctors });
  } catch (error) {
    console.error('[/api/doctor/availability] Error:', error);
    res.status(500).json({ success: false, message: 'Failed to compute availability', error: error.message });
  }
}));

// Get all doctors
router.get('/', auth, doctorController.getDoctors);
// Get doctor by ID
router.get('/:id', auth, doctorController.getDoctorById);

module.exports = router; 
