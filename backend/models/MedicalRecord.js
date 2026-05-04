const mongoose = require('mongoose');

const medicalRecordSchema = new mongoose.Schema({
  // Who owns this record
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true          // Index for fast queries
  },
  
  // Record metadata (public, non-sensitive)
  title: {
    type: String,
    required: [true, 'Record title is required'],
    trim: true
  },
  recordType: {
    type: String,
    enum: ['prescription', 'lab_report', 'imaging', 'discharge_summary', 'consultation', 'vaccination', 'other'],
    required: true
  },
  
  // The actual encrypted file data
  encryptedFileData: {
    type: String,    // Base64 encoded encrypted content
    required: true
  },
  encryptedKey: {
    type: String,    // The AES key itself, encrypted with master key
    required: true
  },
  
  // Hashed keywords for searchable encryption
  // Patient can search by these without decrypting the file
  hashedKeywords: [{
    type: String,    // SHA-256 hash of each keyword
    index: true
  }],
  
  // Original (unhashed) keywords stored only for the patient's own view
  plaintextKeywords: [String],
  
  // File metadata
  fileSize: Number,
  mimeType: String,
  originalFileName: String,
  
  // Access control — which doctors can view this
  sharedWith: [{
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    sharedAt: {
      type: Date,
      default: Date.now
    },
    accessExpiry: Date,    // Optional: revoke access after date
    canDownload: {
      type: Boolean,
      default: false
    }
  }],
  
  isDeleted: {
    type: Boolean,
    default: false         // Soft delete — never actually delete medical records
  }
}, {
  timestamps: true
});

// Index for text search on title
medicalRecordSchema.index({ title: 'text' });

module.exports = mongoose.model('MedicalRecord', medicalRecordSchema);