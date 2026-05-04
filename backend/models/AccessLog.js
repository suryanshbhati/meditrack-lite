const mongoose = require('mongoose');

const accessLogSchema = new mongoose.Schema({
  // Who accessed the record
  accessedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  accessedByRole: {
    type: String,
    enum: ['patient', 'doctor', 'admin'],
    required: true
  },
  
  // Which record was accessed
  record: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MedicalRecord',
    required: function () {
    return this.action !== 'search';
    }
  },
  
  // Which patient owns the record
  recordOwner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // What action was performed
  action: {
    type: String,
    enum: ['view', 'download', 'share', 'revoke', 'upload', 'delete', 'search'],
    required: true
  },
  
  // Technical details
  ipAddress: String,
  userAgent: String,
  
  // Was it successful?
  success: {
    type: Boolean,
    default: true
  },
  
  notes: String   // Any additional context
}, {
  timestamps: true  // createdAt = timestamp of the access
});

// Logs should never be deleted — this is a legal requirement in healthcare
// Index for fast patient dashboard queries
accessLogSchema.index({ recordOwner: 1, createdAt: -1 });

module.exports = mongoose.model('AccessLog', accessLogSchema);