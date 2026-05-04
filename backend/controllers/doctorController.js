const User = require('../models/User');
const MedicalRecord = require('../models/MedicalRecord');
const AccessLog = require('../models/AccessLog');

// @route   GET /api/doctors
// @desc    Get all approved doctors (for patient to share records with)
exports.getAllDoctors = async (req, res) => {
  try {
    const doctors = await User.find({
      role: 'doctor',
      isApproved: true
    }).select('name email specialization');

    res.json({
      success: true,
      count: doctors.length,
      doctors
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/doctors/search?name=arjun&specialization=cardiologist
// @desc    Search doctors by name or specialization
exports.searchDoctors = async (req, res) => {
  try {
    const { name, specialization } = req.query;

    const query = { role: 'doctor', isApproved: true };

    if (name) {
      query.name = { $regex: name, $options: 'i' }; // case-insensitive search
    }

    if (specialization) {
      query.specialization = { $regex: specialization, $options: 'i' };
    }

    const doctors = await User.find(query)
      .select('name email specialization licenseNumber');

    res.json({
      success: true,
      count: doctors.length,
      doctors
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/doctors/:id
// @desc    Get single doctor profile
exports.getDoctorById = async (req, res) => {
  try {
    const doctor = await User.findOne({
      _id: req.params.id,
      role: 'doctor',
      isApproved: true
    }).select('name email specialization licenseNumber');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found or not approved'
      });
    }

    res.json({ success: true, doctor });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/doctors/dashboard/stats
// @desc    Doctor dashboard statistics
exports.getDoctorDashboard = async (req, res) => {
  try {
    const doctorId = req.user._id;

    // Count patients sharing with this doctor
    const sharedRecords = await MedicalRecord.find({
      'sharedWith.doctor': doctorId,
      isDeleted: false
    }).populate('patient', 'name email');

    // Get unique patients
    const uniquePatients = [
      ...new Map(
        sharedRecords.map(r => [r.patient._id.toString(), r.patient])
      ).values()
    ];

    // Count records with download permission
    const downloadableCount = sharedRecords.filter(r =>
      r.sharedWith.find(
        s => s.doctor.toString() === doctorId.toString() && s.canDownload
      )
    ).length;

    // Count diagnoses added by this doctor
    const Diagnosis = require('../models/Diagnosis');
    const diagnosisCount = await Diagnosis.countDocuments({
      addedBy: doctorId
    });

    res.json({
      success: true,
      stats: {
        totalPatientsSharing: uniquePatients.length,
        totalSharedRecords: sharedRecords.length,
        downloadableRecords: downloadableCount,
        diagnosesAdded: diagnosisCount,
        patients: uniquePatients
      }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   POST /api/doctors/records/:recordId/diagnosis
// @desc    Doctor adds a diagnosis note to a record
exports.addDiagnosis = async (req, res) => {
  try {
    const { notes } = req.body;
    const { recordId } = req.params;
    const doctorId = req.user._id;

    if (!notes || notes.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Diagnosis notes must be at least 5 characters'
      });
    }

    // Check doctor has access to this record
    const record = await MedicalRecord.findOne({
      _id: recordId,
      'sharedWith.doctor': doctorId,
      isDeleted: false
    });

    if (!record) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this record'
      });
    }

    const Diagnosis = require('../models/Diagnosis');
    const diagnosis = await Diagnosis.create({
      record: recordId,
      addedBy: doctorId,
      patient: record.patient,
      notes: notes.trim()
    });

    // Log this action
    await AccessLog.create({
      accessedBy: doctorId,
      accessedByRole: 'doctor',
      record: recordId,
      recordOwner: record.patient,
      action: 'view',
      notes: 'Added diagnosis',
      success: true
    });

    res.status(201).json({
      success: true,
      message: 'Diagnosis added successfully',
      diagnosis
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   GET /api/doctors/records/:recordId/diagnoses
// @desc    Get all diagnoses for a record (both patient and doctor can call this)
exports.getDiagnoses = async (req, res) => {
  try {
    const Diagnosis = require('../models/Diagnosis');

    const diagnoses = await Diagnosis.find({
      record: req.params.recordId
    })
    .populate('addedBy', 'name specialization email')
    .sort({ createdAt: -1 }); // newest first

    res.json({
      success: true,
      count:   diagnoses.length,
      diagnoses
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @route   PUT /api/doctors/diagnoses/:diagnosisId
// @desc    Doctor updates their own diagnosis note
exports.updateDiagnosis = async (req, res) => {
  try {
    const { notes } = req.body;
    const { diagnosisId } = req.params;

    if (!notes || notes.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Diagnosis notes must be at least 5 characters'
      });
    }

    const Diagnosis = require('../models/Diagnosis');

    // Find diagnosis and make sure this doctor owns it
    const diagnosis = await Diagnosis.findOne({
      _id:     diagnosisId,
      addedBy: req.user._id   // can only edit their own
    });

    if (!diagnosis) {
      return res.status(404).json({
        success: false,
        message: 'Diagnosis not found or you are not the author'
      });
    }

    diagnosis.notes     = notes.trim();
    diagnosis.updatedAt = new Date();
    await diagnosis.save();

    // Return populated diagnosis so frontend can display immediately
    const populated = await Diagnosis.findById(diagnosis._id)
      .populate('addedBy', 'name specialization');

    res.json({
      success:   true,
      message:   'Diagnosis updated successfully',
      diagnosis: populated
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};