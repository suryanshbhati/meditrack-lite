const MedicalRecord = require('../models/MedicalRecord');
const AccessLog = require('../models/AccessLog');
const User = require('../models/User');
const { encryptFile, decryptFile } = require('../utils/encryption');
const { hashKeywords, hashSearchQuery } = require('../utils/hashMetadata');

// Helper: Log every access event
const logAccess = async (accessedBy, role, recordId, ownerId, action, req, success = true) => {
  try {
    await AccessLog.create({
      accessedBy,
      accessedByRole: role,
      record: recordId,
      recordOwner: ownerId,
      action,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      success
    });
  } catch (err) {
    console.error('Failed to create access log:', err.message);
    // Don't throw — logging failure shouldn't break main flow
  }
};

// @route   POST /api/records/upload
// @access  Patient only
exports.uploadRecord = async (req, res) => {
  try {
    const { title, recordType, keywords, fileData, fileName, fileSize, mimeType } = req.body;
    
    if (!fileData) {
      return res.status(400).json({ success: false, message: 'No file data provided' });
    }
    
    // Encrypt the file
    const { encryptedData, encryptedKey } = encryptFile(fileData);
    
    // Hash keywords for searchable encryption
    const keywordArray = keywords ? keywords.split(',').map(k => k.trim()) : [];
    const hashedKws = hashKeywords(keywordArray);
    
    const record = await MedicalRecord.create({
      patient: req.user._id,
      title,
      recordType,
      encryptedFileData: encryptedData,
      encryptedKey,
      hashedKeywords: hashedKws,
      plaintextKeywords: keywordArray,
      fileSize,
      mimeType,
      originalFileName: fileName
    });
    
    // Log the upload
    await logAccess(req.user._id, 'patient', record._id, req.user._id, 'upload', req);
    
    res.status(201).json({
      success: true,
      message: 'Record uploaded and encrypted successfully',
      record: {
        id: record._id,
        title: record.title,
        recordType: record.recordType,
        createdAt: record.createdAt
      }
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/records/my-records
// @access  Patient only
exports.getMyRecords = async (req, res) => {
  try {
    const records = await MedicalRecord.find({
      patient: req.user._id,
      isDeleted: false
    })
    .populate('sharedWith.doctor', 'name email specialization')
    .select('-encryptedFileData -encryptedKey')
    .sort({ createdAt: -1 });

    res.json({ success: true, count: records.length, records });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/records/:recordId/download
// @route   GET /api/records/:recordId/download?action=view
// @access  Record owner OR shared doctor
exports.downloadRecord = async (req, res) => {
  try {
    const record = await MedicalRecord.findOne({
      _id: req.params.recordId,
      isDeleted: false
    });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Record not found'
      });
    }

    const userId   = req.user._id.toString();
    const isOwner  = record.patient.toString() === userId;

    // Check if doctor has access — compare as strings
    const isSharedDoctor = record.sharedWith.some(s => {
      const docId = s.doctor?._id
        ? s.doctor._id.toString()
        : s.doctor.toString();
      return docId === userId;
    });

    if (!isOwner && !isSharedDoctor) {
      await logAccess(
        req.user._id, req.user.role,
        record._id, record.patient,
        'view', req, false
      );
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this record'
      });
    }

    // Decrypt the file
    const decryptedData = decryptFile(
      record.encryptedFileData,
      record.encryptedKey
    );

    // ✅ Check query param to log correct action
    // ?action=view  → logs "view"   (patient opens modal, doctor clicks record)
    // no param      → logs "download" (explicit download button click)
    const action = req.query.action === 'view' ? 'view' : 'download';

    await logAccess(
      req.user._id, req.user.role,
      record._id, record.patient,
      action, req, true
    );

    res.json({
      success: true,
      record: {
        id:       record._id,
        title:    record.title,
        fileName: record.originalFileName,
        mimeType: record.mimeType,
        fileData: decryptedData
      }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   POST /api/records/:recordId/share
// @access  Patient only (owner)
exports.shareRecord = async (req, res) => {
  try {
    const { doctorId, canDownload, accessExpiry } = req.body;
    const record = req.record; // Injected by isRecordOwner middleware
    
    // Check if doctor exists and is approved
    const doctor = await User.findOne({
      _id: doctorId,
      role: 'doctor',
      isApproved: true
    });
    
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found or not approved' });
    }
    
    // Check if already shared
    const alreadyShared = record.sharedWith.some(
      s => s.doctor.toString() === doctorId
    );
    
    if (alreadyShared) {
      return res.status(400).json({ success: false, message: 'Record already shared with this doctor' });
    }
    
    record.sharedWith.push({
      doctor: doctorId,
      canDownload: canDownload || false,
      accessExpiry: accessExpiry ? new Date(accessExpiry) : undefined
    });
    
    await record.save();
    
    await logAccess(req.user._id, 'patient', record._id, req.user._id, 'share', req);
    
    res.json({
      success: true,
      message: `Record shared with Dr. ${doctor.name}`
    });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   DELETE /api/records/:recordId/revoke/:doctorId
// @access  Patient only (owner)
exports.revokeAccess = async (req, res) => {
  try {
    const record = req.record;
    const { doctorId } = req.params;
    
    record.sharedWith = record.sharedWith.filter(
      s => s.doctor.toString() !== doctorId
    );
    await record.save();
    
    await logAccess(req.user._id, 'patient', record._id, req.user._id, 'revoke', req);
    
    res.json({ success: true, message: 'Access revoked successfully' });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/records/search?q=diabetes
// @access  Patient only
exports.searchRecords = async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Search query too short' });
    }
    
    const hashedQueries = hashSearchQuery(q);
    
    // Find records where any hashed keyword matches
    const records = await MedicalRecord.find({
      patient: req.user._id,
      isDeleted: false,
      $or: [
        { hashedKeywords: { $in: hashedQueries } },    // Keyword match
        { title: { $regex: q, $options: 'i' } }         // Title match (plaintext OK for title)
      ]
    }).select('-encryptedFileData -encryptedKey');
    
    await logAccess(req.user._id, 'patient', null, req.user._id, 'search', req);
    
    res.json({ success: true, count: records.length, records });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/records/access-logs
// @access  Patient only
exports.getAccessLogs = async (req, res) => {
  try {
    const logs = await AccessLog.find({ recordOwner: req.user._id })
      .populate('accessedBy', 'name email role')
      .populate('record', 'title recordType')
      .sort({ createdAt: -1 })
      .limit(100);
    
    res.json({ success: true, count: logs.length, logs });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/records/shared-with-me
// @access  Doctor only
exports.getSharedWithMe = async (req, res) => {
  try {
    const records = await MedicalRecord.find({
      'sharedWith.doctor': req.user._id,
      isDeleted: false
    })
    .populate('patient', 'name email')
    // ✅ ADD THIS LINE — needed for myShare finding in doctor dashboard
    .populate('sharedWith.doctor', 'name email specialization')
    .select('-encryptedFileData -encryptedKey')
    .sort({ createdAt: -1 });

    res.json({ success: true, count: records.length, records });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};