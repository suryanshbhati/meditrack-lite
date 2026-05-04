const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const {
  getAllDoctors,
  getDoctorById,
  searchDoctors,
  getDoctorDashboard,
  addDiagnosis,
  getDiagnoses,
  updateDiagnosis,        // ← new
} = require('../controllers/doctorController');

// ── Public doctor search (any logged-in user) ──────────────
router.get('/', protect, getAllDoctors);
router.get('/search', protect, searchDoctors);
router.get('/:id', protect, getDoctorById);

// ── Doctor-only routes ─────────────────────────────────────
router.get(
  '/dashboard/stats',
  protect, authorize('doctor'),
  getDoctorDashboard
);

// Add diagnosis to a record
router.post(
  '/records/:recordId/diagnosis',
  protect, authorize('doctor'),
  addDiagnosis
);

// ✅ NEW: Update an existing diagnosis
router.put(
  '/diagnoses/:diagnosisId',
  protect, authorize('doctor'),
  updateDiagnosis
);

// Get all diagnoses for a record
// Both patient and doctor can view diagnoses
router.get(
  '/records/:recordId/diagnoses',
  protect,
  getDiagnoses
);

module.exports = router;