const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { authorize, isRecordOwner } = require('../middleware/roleMiddleware');
const {
  uploadRecord, getMyRecords, viewRecord,
  downloadRecord, shareRecord, revokeAccess,
  searchRecords, getAccessLogs, getSharedWithMe
} = require('../controllers/recordController');

// Patient routes
router.post('/upload', protect, authorize('patient'), uploadRecord);
router.get('/my-records', protect, authorize('patient'), getMyRecords);
router.get('/search', protect, authorize('patient'), searchRecords);
router.get('/access-logs', protect, authorize('patient'), getAccessLogs);
router.post('/:recordId/share', protect, authorize('patient'), isRecordOwner, shareRecord);
router.delete('/:recordId/revoke/:doctorId', protect, authorize('patient'), isRecordOwner, revokeAccess);

// Shared (patient download + doctor view)
router.get('/:recordId/download', protect, downloadRecord);

// Doctor routes
router.get('/shared-with-me', protect, authorize('doctor'), getSharedWithMe);

router.delete('/:recordId', protect, authorize('patient'), isRecordOwner, async (req, res) => {
  try {
    req.record.isDeleted = true;
    await req.record.save();
    res.json({ success: true, message: 'Record deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;