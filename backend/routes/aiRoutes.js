const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { recommendDoctor } = require('../controllers/aiController');

// Only logged-in patients can use AI recommendation
router.post('/recommend-doctor', protect, authorize('patient'), recommendDoctor);

module.exports = router;