/**
 * TEACHING POINT: Authorization vs Authentication
 * 
 * Authentication = "Who are you?" (JWT middleware handles this)
 * Authorization  = "What are you allowed to do?" (this middleware)
 * 
 * RBAC = Role-Based Access Control
 * - Patient: can upload, view own records, share with doctors
 * - Doctor: can view records shared with them, add diagnoses
 * - Admin: can approve doctors, view all logs
 */

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized for this action`
      });
    }
    next();
  };
};

// Special middleware: only the record owner can perform this action
const isRecordOwner = async (req, res, next) => {
  const MedicalRecord = require('../models/MedicalRecord');
  const record = await MedicalRecord.findById(req.params.recordId);
  
  if (!record) {
    return res.status(404).json({ success: false, message: 'Record not found' });
  }
  
  if (record.patient.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Only the record owner can perform this action'
    });
  }
  
  req.record = record; // Attach record to request
  next();
};

module.exports = { authorize, isRecordOwner };