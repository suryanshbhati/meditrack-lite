const express = require('express');
const router  = express.Router();
const { protect }   = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const User          = require('../models/User');
const {
  sendApprovalEmail,
  sendRejectionEmail
} = require('../utils/emailService');

// All admin routes require login + admin role
router.use(protect, authorize('admin'));

// GET all pending doctors
router.get('/pending-doctors', async (req, res) => {
  try {
    const doctors = await User.find({
      role:       'doctor',
      isApproved: false
    }).select('-password').sort({ createdAt: -1 });

    res.json({ success: true, count: doctors.length, doctors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET all approved doctors
router.get('/approved-doctors', async (req, res) => {
  try {
    const doctors = await User.find({
      role:       'doctor',
      isApproved: true
    }).select('-password');

    res.json({ success: true, count: doctors.length, doctors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH approve a doctor
router.patch('/approve-doctor/:id', async (req, res) => {
  try {
    const doctor = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'doctor' },
      { isApproved: true },
      { new: true }
    ).select('-password');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // ✅ Send approval email in background
    sendApprovalEmail(doctor).catch(err =>
      console.error('Approval email failed:', err.message)
    );

    res.json({
      success: true,
      message: `Dr. ${doctor.name} approved successfully`,
      doctor
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PATCH reject/suspend a doctor
router.patch('/reject-doctor/:id', async (req, res) => {
  try {
    const { reason } = req.body;

    const doctor = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'doctor' },
      { isApproved: false },
      { new: true }
    ).select('-password');

    // ✅ Send rejection email with reason in background
    sendRejectionEmail(
      doctor,
      reason || 'License verification failed'
    ).catch(err =>
      console.error('Rejection email failed:', err.message)
    );

    res.json({
      success: true,
      message: `Dr. ${doctor.name} rejected`,
      reason
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET all users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find()
      .select('-password -refreshTokens')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: users.length, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE a user
router.delete('/users/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;